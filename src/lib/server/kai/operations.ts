import { requireEditor } from '../auth/editor'
import { relationshipTools } from './relationshipTools'
import { reviewTools } from './reviewTools'
import {
  approved,
  receipt,
  executeInvitation,
  type Delivery,
  type Approval,
} from '../supporters/approvedInvitation'
import { Client } from '@modelcontextprotocol/sdk/client/index.js'
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js'
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import { z } from 'zod'
import { previewInput, previewResult, searchInput, searchResult } from '../../kai/operations'
import { previewSponsors, searchCats } from '../supporters/audience'

// Request-scoped transport. No credentials in tool arguments or model context.
async function connect<T>(
  locals: App.Locals,
  run: (client: Client) => Promise<T>,
  delivery?: Delivery,
  configure?: (server: McpServer) => void,
) {
  const identity = { name: 'katzenherz-editor', version: '1.0.0' }
  const server = new McpServer(identity)
  for (const tool of [...reviewTools, ...relationshipTools]) tool.register(server, locals)
  configure?.(server)
  const client = new Client(identity)
  const [a, b] = InMemoryTransport.createLinkedPair()
  server.registerTool(
    'search_cats',
    {
      description: 'Listed cats by region and active sponsor count',
      inputSchema: searchInput,
      outputSchema: searchResult,
    },
    async (args) => ({
      content: [],
      structuredContent: await searchCats(locals, args),
    }),
  )
  server.registerTool(
    'preview_affected_sponsors',
    {
      description: 'Draft a thank-you with counts for current and former sponsors. No delivery.',
      inputSchema: previewInput,
      outputSchema: previewResult,
    },
    async (args) => ({ content: [], structuredContent: await previewSponsors(locals, args) }),
  )
  if (delivery)
    server.registerTool(
      'send_reviewed_invitation',
      {
        description: 'Submit one explicitly approved donor invitation',
        inputSchema: approved,
        outputSchema: receipt,
      },
      async (args) => {
        const result = await executeInvitation(locals, args, delivery)
        if (!result) return { isError: true, content: [{ type: 'text', text: 'Review expired' }] }
        return { content: [], structuredContent: result }
      },
    )
  try {
    await server.connect(a)
    await client.connect(b)
    return await run(client)
  } finally {
    await Promise.allSettled([client.close(), server.close()])
  }
}
export async function kaiSearch(locals: App.Locals, input: z.infer<typeof searchInput>) {
  return withKai(locals, async (client) => {
    const result = await client.callTool({
      name: 'search_cats',
      arguments: searchInput.parse(input),
    })
    return searchResult.parse(result.structuredContent)
  })
}

export async function kaiPreview(locals: App.Locals, input: z.infer<typeof previewInput>) {
  return withKai(locals, async (client) => {
    const result = await client.callTool({
      name: 'preview_affected_sponsors',
      arguments: previewInput.parse(input),
    })
    return previewResult.parse(result.structuredContent)
  })
}

export function withKai<T>(locals: App.Locals, run: (client: Client) => Promise<T>) {
  return connect(locals, run)
}
// Only the confirmed form action supplies the delivery capability.
export function kaiInvite(locals: App.Locals, input: Approval, deliver: Delivery) {
  return connect(
    locals,
    async (client) => {
      const result = await client.callTool({
        name: 'send_reviewed_invitation',
        arguments: approved.parse(input),
      })
      if (result.isError) return
      return receipt.parse(result.structuredContent)
    },
    deliver,
  )
}

// A form submission grants one operation for one connection. Keep uploaded
// files, database credentials and service exceptions outside the protocol.
export async function scopedOperation<I extends z.ZodObject, O extends z.ZodObject>(
  locals: App.Locals,
  tool: {
    name: string
    description: string
    input: I
    output: O
    execute: (value: z.output<I>) => Promise<z.input<O>>
  },
  params: z.input<I>,
): Promise<z.output<O>> {
  let failure: unknown
  const value = tool.input.parse(params)
  return connect(
    locals,
    async (client) => {
      const result = await client.callTool({ name: tool.name, arguments: value }, undefined, {
        timeout: 150000,
      })
      if (result.isError) throw failure ?? Error('Operation failed')
      return tool.output.parse(result.structuredContent)
    },
    undefined,
    (server) => {
      const inputSchema: z.ZodObject = tool.input
      server.registerTool(
        tool.name,
        { description: tool.description, inputSchema, outputSchema: tool.output },
        async (raw: unknown) => {
          try {
            await locals.db.$client.begin((tx) => requireEditor(tx, locals))
            const result = await tool.execute(tool.input.parse(raw))
            return { content: [], structuredContent: tool.output.parse(result) }
          } catch (error) {
            failure = error
            return { isError: true, content: [{ type: 'text' as const, text: 'Operation failed' }] }
          }
        },
      )
    },
  )
}
