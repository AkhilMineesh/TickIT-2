# Command Execution Feature - Complete Guide

## Overview

The TickIT chat interface now supports automatic command execution for simple IT tasks. When users ask queries or report problems that can be solved with commands, the AI detects them and offers to execute the commands automatically (with user confirmation).

## Features

### 1. **Auto-Command Detection**

- Detects when user queries can be solved with commands
- Supports both explicit command requests and problem-based detection
- Uses pattern matching and AI-powered detection

### 2. **User Confirmation**

- All commands require user confirmation before execution
- Shows command details and security notice
- User can cancel at any time

### 3. **Available Commands**

| Command               | Description            | Use Cases                                           |
| --------------------- | ---------------------- | --------------------------------------------------- |
| `system-info`         | Get system information | Check specs, disk space, memory, installed software |
| `flush-dns`           | Flush DNS cache        | Fix website access issues, DNS errors               |
| `network-diagnostics` | Run network tests      | Check connectivity, diagnose network issues         |
| `clear-outlook-cache` | Clear Outlook cache    | Fix Outlook performance, sync issues                |
| `restart-vpn`         | Restart VPN connection | Fix VPN connectivity problems                       |

### 4. **Problem-to-Command Mapping**

The AI automatically detects problems and suggests commands:

- "I can't access websites" → Suggests DNS flush
- "My Outlook is slow" → Suggests clear Outlook cache
- "No internet connection" → Suggests network diagnostics
- "VPN not working" → Suggests restart VPN
- "Computer running slow" → Suggests system info

### 5. **MCP Tools Integration**

All commands are exposed as MCP (Model Context Protocol) tools for use by:

- Cursor AI assistant
- Other MCP-compatible applications
- Custom automation scripts

## How It Works

### User Flow

1. **User asks a query or reports a problem** in the chat interface

   - Example: "I can't access any websites"

2. **System detects** if it can be solved with a command

   - Pattern matching for quick detection
   - AI-powered detection for nuanced queries

3. **Confirmation modal appears** with:

   - Command description
   - Security notice
   - What will happen

4. **User confirms** → Command executes

   - Results displayed in chat
   - Error handling with helpful messages

5. **If cancelled** → Nothing happens, user can continue chatting

### Technical Flow

```
User Query
    ↓
Command Detection (command-detector.service.js)
    ↓
Problem Detection (problem-command-mapper.service.js)
    ↓
Confirmation Request (pipeline.service.js)
    ↓
User Confirms
    ↓
Command Execution (command-executor.service.js)
    ↓
Results Displayed
```

## Testing

### Test Commands

Try these in the chat interface:

**Explicit Commands:**

- "Show me my system information"
- "Flush DNS cache"
- "Run network diagnostics"
- "Clear Outlook cache"
- "Restart VPN"

**Problem-Based:**

- "I can't access any websites"
- "My Outlook is freezing"
- "I have no internet connection"
- "My VPN keeps disconnecting"
- "My computer is running very slow"

### Expected Behavior

1. ✅ AI detects the command/problem
2. ✅ Confirmation modal appears
3. ✅ User can confirm or cancel
4. ✅ Command executes (or shows instructions for local execution)
5. ✅ Results displayed in chat

## MCP Server

### Setup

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

### Available MCP Tools

1. `detect_command` - Detect if query can be solved with command
2. `detect_problem_command` - Detect if problem can be solved with command
3. `execute_command` - Execute a command
4. `list_available_commands` - List all available commands

### Testing MCP Server

```bash
cd TickIT
npm run mcp:commands
```

## Important Notes

### Security

- ✅ All commands require user confirmation
- ✅ Only safe, read-only commands are auto-executable
- ✅ Commands run on server (if Windows), not user's machine
- ✅ VPN commands detect if VPN is configured

### Limitations

- Commands run on the server, not user's local machine
- VPN commands require VPN to be configured locally
- Some commands may need local execution (system provides instructions)

### Error Handling

- Clear error messages
- Detects "no VPN configured" and provides setup instructions
- Timeout handling (90 seconds)
- Graceful fallback to normal chat flow

## Files Created/Modified

### New Files

- `src/services/command-detector.service.js` - Command detection
- `src/services/command-executor.service.js` - Command execution
- `src/services/problem-command-mapper.service.js` - Problem-to-command mapping
- `src/components/CommandConfirmationModal.jsx` - Confirmation UI
- `src/app/api/command/execute/route.js` - Command execution API
- `src/mcp/tickit-commands-server.js` - MCP server
- `src/mcp/README.md` - MCP documentation

### Modified Files

- `src/services/pipeline.service.js` - Added command detection
- `src/components/ChatInterface.jsx` - Added confirmation modal handling
- `.cursor/mcp.json` - Added MCP server configuration
- `package.json` - Added MCP script

## Next Steps (Optional Enhancements)

1. **Add More Commands**

   - Disk cleanup
   - Service restart
   - Registry cleanup
   - Windows updates check

2. **Local Execution Support**

   - Integrate with agent system for local execution
   - Remote command execution on user machines

3. **Command History**

   - Track executed commands
   - Show command history to users

4. **Scheduled Commands**

   - Allow scheduling commands
   - Recurring maintenance tasks

5. **Command Templates**
   - Pre-defined command combinations
   - Custom command scripts

## Support

For issues or questions:

- Check error messages in chat
- Review server logs
- Contact IT helpdesk: helpdesk@powergrid.com or x5555
