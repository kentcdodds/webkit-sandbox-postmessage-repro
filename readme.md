# webkit-sandbox-postmessage-repro

This repository is an extremely small MCP app reproduction for a Safari/WebKit-specific `postMessage` transport bug in web hosts that render MCP apps through the standard sandbox proxy architecture.

This repro is intentionally **not** a generated UI repro.

It does **not** use:

- Kody generated UI runtime
- custom render envelopes
- tool-result rendering logic
- extra frontend frameworks

It is just:

- a tiny MCP server exposed over `stdio`
- one MCP tool that opens an MCP app
- one raw HTML MCP app resource

The app manually sends a `ui/initialize` JSON-RPC message to its parent and waits for a response. If the host-side sandbox relay works, the app shows a success state. If the host-side relay drops the message, the app times out and shows a failure state.

## Why this exists

The issue being isolated here is not app rendering logic. It is a host-side transport problem in nested iframe/sandbox setups.

In Chromium-based browsers, the sandbox relay appears to receive the inner iframe message as expected and forwards it correctly.

In Safari/WebKit, the same inner iframe message can be surfaced differently to the outer sandbox. A host implementation that assumes:

```js
event.source === inner.contentWindow
```

for every valid inner iframe message may drop a legitimate `ui/initialize` message instead of forwarding it.

When that happens:

- the MCP app sends `ui/initialize`
- the host never returns the JSON-RPC init response
- the app remains blank or partially initialized

This repo is meant to isolate that behavior as a minimal MCP app that runs in MCP Inspector.

## Repository layout

- `server.ts`
  - minimal `stdio` MCP server
  - registers one MCP app tool and one UI resource
- `mcp-app.html`
  - raw HTML/JS MCP app
  - manually posts `ui/initialize`
  - waits for the JSON-RPC response
  - shows success or timeout in the DOM

## Requirements

- Node 24+
- npm
- MCP Inspector

This repo assumes Node 24's native TypeScript support, so it uses `node server.ts` directly and does not use `tsx`.

## Install

```bash
npm install
```

## Run the MCP server

```bash
npm run dev
```

You should see:

```text
webkit-sandbox-postmessage-repro server running on stdio
```

You can also run it directly:

```bash
node server.ts
```

## Reproduce in MCP Inspector

1. Start MCP Inspector.
2. Configure a new connection using `stdio`.
3. Use:
   - Command: `node`
   - Arguments: `server.ts`
   - Working directory: this repository root
4. Connect.
5. Open the Apps panel.
6. Run the tool:
   - `open-webkit-postmessage-repro`

## Expected result in Chromium-based browsers

In Chrome or Brave, the app should:

- send `ui/initialize`
- receive a JSON-RPC response
- update the visible status to:
  - `Received ui/initialize response. The handshake completed.`

The log panel in the app should show both:

- the outgoing `ui/initialize`
- the incoming JSON-RPC response

## Expected result in Safari / WebKit if the host is affected

In Safari or another affected WebKit-based host surface, the app may:

- send `ui/initialize`
- never receive a JSON-RPC response
- update the visible status to:
  - `Timed out waiting for ui/initialize response. This is the failure signal.`

The log panel should show:

- the outgoing `ui/initialize`
- no matching response

## Why this is a useful repro

This is intentionally much smaller than a generated UI repro.

It removes almost everything except the handshake:

- no custom app framework
- no generated UI shell logic
- no render-data normalization
- no server-side complexity beyond registering a tool and a UI resource

If this app succeeds in Chromium and fails in Safari/WebKit, then the bug is very likely in the host-side MCP app transport / sandbox relay layer rather than in application rendering logic.

## What the app actually does

When the app loads, it immediately posts:

```json
{
  "jsonrpc": "2.0",
  "id": "initialize-1",
  "method": "ui/initialize",
  "params": {
    "protocolVersion": "2026-01-26",
    "appInfo": {
      "name": "webkit-sandbox-postmessage-repro",
      "version": "1.0.0"
    },
    "appCapabilities": {}
  }
}
```

Then it waits 2.5 seconds for a response with the same `id`.

If a result arrives, the handshake is considered successful.

If no result arrives, the app shows the timeout message.

## What this does not prove by itself

This repo is focused on reproducing the MCP app failure inside Inspector as a host.

By itself, it does not prove exactly which line of Inspector code is wrong. It proves the symptom in the smallest possible MCP-app-shaped repro:

- the app sends `ui/initialize`
- the host does not complete the handshake in Safari/WebKit

That is enough to let maintainers instrument or patch the host-side relay implementation without needing a full generated UI stack.

## Suggested maintainer workflow

1. Reproduce in Chromium and Safari/WebKit using the same repo and same tool.
2. If Chromium succeeds and Safari times out, instrument the host-side sandbox proxy / iframe relay.
3. Log:
   - `event.origin`
   - whether `event.source === window.parent`
   - whether `event.source === inner.contentWindow`
   - whether `event.source === window`
4. Confirm whether Safari/WebKit is surfacing the inner iframe message differently.

## Notes

- This repro is intentionally minimal and may be extended later with screenshots or additional host-specific notes.
- The app includes a "Send ui/initialize again" button to make repeated attempts visible without rerunning the tool.
