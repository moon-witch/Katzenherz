import { Client } from '@modelcontextprotocol/sdk/client/index.js'
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js'
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import { z } from 'zod'
import { previewInput, previewResult, searchInput, searchResult } from '../../kai/operations'
import { previewSponsors, searchCats } from '../supporters/audience'

// Request-scoped transport. No credentials in tool arguments or model context.
export async function withKai<T>(locals: App.Locals, run: (client: Client) => Promise<T>) {
  const identity = { name: 'katzenherz-editor', version: '1.0.0' }
  const server = new McpServer(identity)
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
