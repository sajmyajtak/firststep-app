import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { TOOLS, ToolError } from "./tools";

export async function serveMcp(version: string) {
  const server = new McpServer(
    { name: "firststep", version },
    {
      instructions:
        "FirstStep: aplikace, kde uživatelé sbírají odměny za splnění nabídek partnerů (založení účtu, změna tarifu…). " +
        "Nástroje pokrývají nabídky, partnery, výzvy uživatelů (schvalování), výběry z peněženky a uživatele. " +
        "Částky jsou v Kč (pole *_czk). Začni nástrojem stats_show; výzvy ke schválení vypíše claims_list se status=submitted.",
    },
  );
  for (const tool of TOOLS) {
    server.registerTool(
      tool.name,
      {
        title: tool.title,
        description: tool.description,
        inputSchema: tool.input,
        annotations: {
          title: tool.title,
          readOnlyHint: !!tool.readOnly,
          destructiveHint: !!tool.destructive,
          openWorldHint: false,
        },
      },
      async (args: Record<string, unknown>) => {
        try {
          const result = await tool.run(args ?? {});
          return { content: [{ type: "text" as const, text: JSON.stringify(result, null, 2) }] };
        } catch (e) {
          const msg = e instanceof ToolError ? e.message : `Chyba: ${(e as Error).message}`;
          return { content: [{ type: "text" as const, text: msg }], isError: true };
        }
      },
    );
  }
  await server.connect(new StdioServerTransport());
}
