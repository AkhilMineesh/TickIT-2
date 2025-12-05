# TickIT Commands MCP Server

This MCP (Model Context Protocol) server exposes TickIT command execution capabilities as tools that can be used by AI assistants and other applications.

## Available Tools

### 1. `detect_command`

Detects if a user query can be solved with a command.

**Input:**

- `userMessage` (string): The user's query or message

**Output:**

- `canExecute` (boolean): Whether a command can be executed
- `command` (string): Command identifier if detected
- `commandDescription` (string): Human-readable description
- `confidence` (string): Detection confidence level
- `reason` (string): Why the command was detected

### 2. `detect_problem_command`

Detects if a user's problem can be automatically solved with a command.

**Input:**

- `userMessage` (string): The user's problem description

**Output:**

- `canSolve` (boolean): Whether the problem can be solved
- `command` (string): Command identifier if detected
- `commandDescription` (string): Human-readable description
- `explanation` (string): How the command will help
- `confidence` (string): Detection confidence level
- `reason` (string): Why this command was suggested

### 3. `execute_command`

Executes a command/script.

**Input:**

- `command` (string): One of: `system-info`, `flush-dns`, `network-diagnostics`, `clear-outlook-cache`, `restart-vpn`

**Output:**

- `success` (boolean): Whether execution succeeded
- `output` (string): Command output
- `error` (string): Error message if failed
- `formattedResponse` (string): Formatted markdown response
- `requiresLocalExecution` (boolean): Whether command needs to run locally
- `noVpnConfigured` (boolean): Whether VPN is not configured (for VPN commands)

### 4. `list_available_commands`

Lists all available commands with descriptions and use cases.

**Output:**

- Array of command objects with:
  - `command` (string): Command identifier
  - `description` (string): What the command does
  - `useCases` (array): When to use this command

## Setup

The MCP server is already configured in `.cursor/mcp.json`. To use it:

1. Install dependencies:

   ```bash
   npm install
   ```

2. The server will automatically start when Cursor connects to it.

3. You can also run it manually:
   ```bash
   npm run mcp:commands
   ```

## Usage Examples

### Example 1: Detect Command

```json
{
  "tool": "detect_command",
  "arguments": {
    "userMessage": "show me my system info"
  }
}
```

### Example 2: Detect Problem Command

```json
{
  "tool": "detect_problem_command",
  "arguments": {
    "userMessage": "I can't access any websites"
  }
}
```

### Example 3: Execute Command

```json
{
  "tool": "execute_command",
  "arguments": {
    "command": "system-info"
  }
}
```

## Integration

This MCP server can be used by:

- Cursor AI assistant
- Other MCP-compatible applications
- Custom AI agents
- Automation scripts

The tools are designed to be safe and require user confirmation before executing commands that modify system state.
