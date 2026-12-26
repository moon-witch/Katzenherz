import { z } from 'zod'
import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import type { Client } from '@modelcontextprotocol/sdk/client/index.js'
import type { TransactionSql } from 'postgres'
import { requireEditor } from '../auth/editor'

// Only the validated projection crosses the transport. Keep service exceptions and SQL local.
export function readTool<I extends z.ZodObject, O extends z.ZodObject>(
  name: string,
  description: string,
  input: I,
  output: O,
  read: (
    tx: TransactionSql,
    params: z.output<I>,
    actor: string,
    origin: string,
  ) => Promise<unknown>,
) {
  return {
    name,
    register(server: McpServer, locals: App.Locals) {
      const schema: z.ZodObject = input
      server.registerTool(
        name,
        {
          description,
          inputSchema: schema,
          outputSchema: output,
          annotations: { readOnlyHint: true },
        },
        async (raw: unknown) => {
          try {
            const data = input.parse(raw)
            const result = await locals.db.$client.begin(async (tx) => {
              const actor = await requireEditor(tx, locals)
              const value = output.parse(await read(tx, data, actor, locals.origin))
              const target =
                data.relationship ??
                data.animal ??
                data.order ??
                data.donor ??
                data.version ??
                data.year ??
                name
              await tx`insert into audit(actor,action,target,request)values(${actor},${name},${String(target ?? name)},${locals.requestId})`
              return value
            })
            return { content: [], structuredContent: output.parse(result) }
          } catch {
            return {
              isError: true,
              content: [{ type: 'text' as const, text: 'Operation unavailable' }],
            }
          }
        },
      )
    },
    async call(client: Client, params: z.input<I>): Promise<z.output<O>> {
      const result = await client.callTool({ name, arguments: input.parse(params) })
      if (result.isError) throw Error('Operation unavailable')
      return output.parse(result.structuredContent)
    },
  }
}
