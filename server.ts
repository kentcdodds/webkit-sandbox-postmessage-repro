import { readFile } from 'node:fs/promises'
import {
	RESOURCE_MIME_TYPE,
	registerAppResource,
	registerAppTool,
} from '@modelcontextprotocol/ext-apps/server'
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js'

const resourceUri = 'ui://webkit-sandbox-postmessage-repro/mcp-app.html'

const server = new McpServer({
	name: 'webkit-sandbox-postmessage-repro',
	version: '1.0.0',
})

registerAppTool(
	server,
	'open-webkit-postmessage-repro',
	{
		title: 'Open WebKit postMessage repro',
		description:
			'Opens a minimal MCP app that manually sends ui/initialize and reports whether the host responds.',
		inputSchema: {},
		_meta: {
			ui: {
				resourceUri,
			},
		},
	},
	async () => ({
		content: [
			{
				type: 'text',
				text:
					'Opened the minimal WebKit postMessage repro app. The app will report whether ui/initialize receives a JSON-RPC response.',
			},
		],
		structuredContent: {
			ok: true,
			repro: 'webkit-sandbox-postmessage',
		},
	}),
)

registerAppResource(
	server,
	'WebKit sandbox postMessage repro app',
	resourceUri,
	{
		description:
			'Minimal MCP app that manually posts ui/initialize and shows whether the host handshake completes.',
	},
	async () => ({
		contents: [
			{
				uri: resourceUri,
				mimeType: RESOURCE_MIME_TYPE,
				text: await readFile(new URL('./mcp-app.html', import.meta.url), 'utf8'),
			},
		],
	}),
)

const transport = new StdioServerTransport()
await server.connect(transport)

console.error('webkit-sandbox-postmessage-repro server running on stdio')
