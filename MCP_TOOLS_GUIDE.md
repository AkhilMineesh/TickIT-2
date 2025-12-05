# MCP Tools Guide - How to List and Use MCP Tools

## Available MCP Tools

The TickIT Commands MCP server exposes **4 tools**:

### 1. `detect_command`

**Purpose:** Detect if a user query can be solved with a command

**Input:**

```json
{
  "userMessage": "show me my system info"
}
```

**Output:**

```json
{
  "canExecute": true,
  "command": "system-info",
  "commandDescription": "Get system information",
  "confidence": "high",
  "reason": "Detected pattern match: 'system info'"
}
```

---

### 2. `detect_problem_command`

**Purpose:** Detect if a user's problem can be automatically solved with a command

**Input:**

```json
{
  "userMessage": "I can't access any websites"
}
```

**Output:**

```json
{
  "canSolve": true,
  "command": "flush-dns",
  "commandDescription": "Flush DNS cache",
  "explanation": "This might be a DNS cache issue. I can flush your DNS cache to resolve website access problems.",
  "confidence": "high",
  "reason": "Detected problem pattern: 'can't access websites'"
}
```

---

### 3. `execute_command`

**Purpose:** Execute a command/script

**Input:**

```json
{
  "command": "system-info"
}
```

**Available Commands:**

- `system-info` - Get system information
- `flush-dns` - Flush DNS cache
- `network-diagnostics` - Run network diagnostics
- `clear-outlook-cache` - Clear Outlook cache
- `restart-vpn` - Restart VPN connection

**Output:**

```json
{
  "success": true,
  "output": "Command output here...",
  "error": null,
  "formattedResponse": "## ✅ Command Executed Successfully\n\n...",
  "requiresLocalExecution": false,
  "noVpnConfigured": false
}
```

---

### 4. `list_available_commands`

**Purpose:** List all available commands with descriptions and use cases

**Input:**

```json
{}
```

**Output:**

```json
[
  {
    "command": "system-info",
    "description": "Get system information",
    "useCases": [
      "Check computer specs",
      "View system resources",
      "Check disk space",
      "View installed software"
    ]
  },
  ...
]
```

---

## How to List MCP Tools in Cursor

### Method 1: Using Cursor's MCP Interface

1. **Open Cursor Settings**

   - Go to Settings → Features → Model Context Protocol

2. **Check MCP Servers**

   - You should see `tickit-commands` listed
   - Status should show as "Connected" or "Running"

3. **View Tools**
   - Click on the `tickit-commands` server
   - You'll see all 4 tools listed with their descriptions

### Method 2: Ask Cursor AI

Simply ask Cursor AI:

- **"List all available MCP tools from tickit-commands"**
- **"What MCP tools are available?"**
- **"Show me the tickit-commands MCP tools"**

The AI will list all available tools.

### Method 3: Use the Test Script

Run the test script to see all tools:

```bash
cd TickIT
node src/mcp/test-mcp-tools.js
```

This will display:

- All available commands
- All MCP tools with descriptions
- Input/output examples
- Usage instructions

### Method 4: Use the `list_available_commands` Tool

Ask Cursor AI to use the tool:

- **"Use the list_available_commands tool from tickit-commands"**
- **"Call the list_available_commands MCP tool"**

---

## How to Use MCP Tools in Cursor

### Example 1: Detect a Command

**Ask Cursor:**

```
"Use the detect_command tool to check if 'show me my system info' can be solved with a command"
```

**Cursor will:**

1. Call the `detect_command` tool
2. Show you the result
3. Tell you if a command was detected

### Example 2: Detect a Problem

**Ask Cursor:**

```
"Use detect_problem_command to check if 'I can't access websites' can be solved"
```

**Cursor will:**

1. Call the `detect_problem_command` tool
2. Show you if a command can solve the problem
3. Provide the suggested command

### Example 3: Execute a Command

**Ask Cursor:**

```
"Use execute_command to run system-info"
```

**Cursor will:**

1. Call the `execute_command` tool
2. Execute the command
3. Show you the results

### Example 4: List All Commands

**Ask Cursor:**

```
"List all available commands using the list_available_commands tool"
```

**Cursor will:**

1. Call the `list_available_commands` tool
2. Display all commands with descriptions

---

## Verifying MCP Server is Running

### Check MCP Configuration

The MCP server is configured in `.cursor/mcp.json`:

```json
{
  "mcpServers": {
    "tickit-commands": {
      "command": "node",
      "args": ["src/mcp/tickit-commands-server.js"],
      "cwd": "TickIT"
    }
  }
}
```

### Test MCP Server Manually

```bash
cd TickIT
npm run mcp:commands
```

The server should start and wait for MCP protocol messages.

### Check Cursor Logs

1. Open Cursor
2. Check the Output panel
3. Look for MCP-related messages
4. Should see "tickit-commands" server status

---

## Troubleshooting

### MCP Tools Not Showing

1. **Restart Cursor** - MCP servers load on startup
2. **Check Configuration** - Verify `.cursor/mcp.json` is correct
3. **Check Paths** - Ensure paths in config are correct
4. **Check Dependencies** - Run `npm install` to ensure all packages are installed

### MCP Server Not Starting

1. **Check Node.js Version** - Requires Node.js 18+
2. **Check Dependencies** - Ensure `@modelcontextprotocol/sdk` is installed
3. **Check File Paths** - Verify the server file exists at the specified path
4. **Check Permissions** - Ensure Node.js can execute the script

### Tools Not Working

1. **Check Service Imports** - Ensure all service files exist
2. **Check Environment Variables** - Some services may need env vars (e.g., OPENAI_API_KEY)
3. **Check Logs** - Look for error messages in Cursor's output

---

## Quick Reference

| Tool Name                 | Purpose                     | Input         | Output            |
| ------------------------- | --------------------------- | ------------- | ----------------- |
| `detect_command`          | Detect command from query   | `userMessage` | Command details   |
| `detect_problem_command`  | Detect command from problem | `userMessage` | Problem solution  |
| `execute_command`         | Execute a command           | `command`     | Execution results |
| `list_available_commands` | List all commands           | None          | Command list      |

---

## Next Steps

1. **Test the tools** - Try using each tool in Cursor
2. **Integrate with workflows** - Use tools in your automation
3. **Extend functionality** - Add more commands as needed

For more information, see `COMMAND_EXECUTION_FEATURE.md`
