#!/usr/bin/env node

/**
 * TickIT Commands MCP Server
 * Exposes command execution, detection, and problem mapping as MCP tools
 */

import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from "@modelcontextprotocol/sdk/types.js";
import { fileURLToPath } from "url";
import { dirname, join, resolve } from "path";

// Resolve path aliases for standalone Node.js execution
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const projectRoot = resolve(__dirname, "..", "..");

// Use dynamic imports with proper file:// URLs
// We'll import services dynamically to handle path aliases
let commandDetector, commandExecutor, problemCommandMapper;

async function loadServices() {
  if (!commandDetector) {
    try {
      // Use file:// URLs for proper path resolution
      const servicesPath = join(projectRoot, "src", "services");

      // Import services using file:// URLs
      const commandDetectorPath = `file://${join(
        servicesPath,
        "command-detector.service.js"
      )}`;
      const commandExecutorPath = `file://${join(
        servicesPath,
        "command-executor.service.js"
      )}`;
      const problemCommandMapperPath = `file://${join(
        servicesPath,
        "problem-command-mapper.service.js"
      )}`;

      const commandDetectorModule = await import(commandDetectorPath);
      const commandExecutorModule = await import(commandExecutorPath);
      const problemCommandMapperModule = await import(problemCommandMapperPath);

      commandDetector = commandDetectorModule.commandDetector;
      commandExecutor = commandExecutorModule.commandExecutor;
      problemCommandMapper = problemCommandMapperModule.problemCommandMapper;
    } catch (error) {
      console.error("Error loading services:", error);
      console.error("Project root:", projectRoot);
      throw error;
    }
  }
}

const server = new Server(
  {
    name: "tickit-commands",
    version: "1.0.0",
  },
  {
    capabilities: {
      tools: {},
    },
  }
);

// List available tools
server.setRequestHandler(ListToolsRequestSchema, async () => {
  try {
    console.error("ListTools request received");
    const tools = [
      {
        name: "detect_command",
        description:
          "Detect if a user query can be solved with a command. Returns command details if detected.",
        inputSchema: {
          type: "object",
          properties: {
            userMessage: {
              type: "string",
              description: "The user's query or message",
            },
          },
          required: ["userMessage"],
        },
      },
      {
        name: "detect_problem_command",
        description:
          "Detect if a user's problem can be automatically solved with a command. Analyzes problems/issues and suggests appropriate commands.",
        inputSchema: {
          type: "object",
          properties: {
            userMessage: {
              type: "string",
              description: "The user's problem description or issue",
            },
          },
          required: ["userMessage"],
        },
      },
      {
        name: "execute_command",
        description:
          "Execute a command/script. Available commands: system-info, flush-dns, network-diagnostics, clear-outlook-cache, restart-vpn. Returns execution results.",
        inputSchema: {
          type: "object",
          properties: {
            command: {
              type: "string",
              description:
                "Command identifier: system-info, flush-dns, network-diagnostics, clear-outlook-cache, or restart-vpn",
              enum: [
                "system-info",
                "flush-dns",
                "network-diagnostics",
                "clear-outlook-cache",
                "restart-vpn",
              ],
            },
          },
          required: ["command"],
        },
      },
      {
        name: "list_available_commands",
        description:
          "List all available commands with their descriptions and use cases.",
        inputSchema: {
          type: "object",
          properties: {},
        },
      },
    ];
    console.error(`Returning ${tools.length} tools`);
    return { tools };
  } catch (error) {
    console.error("Error in ListTools handler:", error);
    throw error;
  }
});

// Handle tool calls
server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;

  // Load services if not already loaded
  await loadServices();

  try {
    switch (name) {
      case "detect_command": {
        const { userMessage } = args;
        const result = await commandDetector.detectCommand(userMessage);

        return {
          content: [
            {
              type: "text",
              text: JSON.stringify(
                {
                  canExecute: result.canExecute,
                  command: result.command || null,
                  commandDescription: result.description || null,
                  confidence: result.confidence || null,
                  reason: result.reason || null,
                },
                null,
                2
              ),
            },
          ],
        };
      }

      case "detect_problem_command": {
        const { userMessage } = args;
        const result = await problemCommandMapper.detectProblemCommand(
          userMessage
        );

        return {
          content: [
            {
              type: "text",
              text: JSON.stringify(
                {
                  canSolve: result.canSolve,
                  command: result.command || null,
                  commandDescription: result.description || null,
                  explanation: result.explanation || null,
                  confidence: result.confidence || null,
                  reason: result.reason || null,
                },
                null,
                2
              ),
            },
          ],
        };
      }

      case "execute_command": {
        const { command } = args;
        const result = await commandExecutor.executeCommand(command);

        // Format the response
        const formattedResponse = commandExecutor.formatCommandResponse(
          result,
          command,
          command
        );

        return {
          content: [
            {
              type: "text",
              text: JSON.stringify(
                {
                  success: result.success,
                  output: result.output || "",
                  error: result.error || null,
                  formattedResponse: formattedResponse,
                  requiresLocalExecution:
                    result.requiresLocalExecution || false,
                  noVpnConfigured: result.noVpnConfigured || false,
                },
                null,
                2
              ),
            },
          ],
        };
      }

      case "list_available_commands": {
        const commands = [
          {
            command: "system-info",
            description: "Get system information",
            useCases: [
              "Check computer specs",
              "View system resources",
              "Check disk space",
              "View installed software",
            ],
          },
          {
            command: "flush-dns",
            description: "Flush DNS cache",
            useCases: [
              "Fix website access issues",
              "Resolve DNS errors",
              "Clear DNS cache",
            ],
          },
          {
            command: "network-diagnostics",
            description: "Run network diagnostics",
            useCases: [
              "Check network connectivity",
              "Test internet connection",
              "Diagnose network issues",
            ],
          },
          {
            command: "clear-outlook-cache",
            description: "Clear Outlook cache",
            useCases: [
              "Fix Outlook performance issues",
              "Resolve Outlook sync problems",
              "Clear corrupted cache",
            ],
          },
          {
            command: "restart-vpn",
            description: "Restart VPN connection",
            useCases: [
              "Fix VPN connection issues",
              "Restart VPN adapter",
              "Resolve VPN connectivity problems",
            ],
            note: "Requires VPN to be configured on the local machine",
          },
        ];

        return {
          content: [
            {
              type: "text",
              text: JSON.stringify(commands, null, 2),
            },
          ],
        };
      }

      default:
        throw new Error(`Unknown tool: ${name}`);
    }
  } catch (error) {
    return {
      content: [
        {
          type: "text",
          text: JSON.stringify(
            {
              error: error.message,
              stack: error.stack,
            },
            null,
            2
          ),
        },
      ],
      isError: true,
    };
  }
});

// Start the server
async function main() {
  try {
    console.error("Starting TickIT Commands MCP server...");
    console.error("Project root:", projectRoot);
    const transport = new StdioServerTransport();
    await server.connect(transport);
    console.error("TickIT Commands MCP server running on stdio");
  } catch (error) {
    console.error("Error starting MCP server:", error);
    console.error("Stack:", error.stack);
    process.exit(1);
  }
}

// Handle uncaught errors
process.on("uncaughtException", (error) => {
  console.error("Uncaught exception:", error);
  console.error("Stack:", error.stack);
  process.exit(1);
});

process.on("unhandledRejection", (reason, promise) => {
  console.error("Unhandled rejection at:", promise);
  console.error("Reason:", reason);
  process.exit(1);
});

main().catch((error) => {
  console.error("Fatal error in main():", error);
  console.error("Stack:", error.stack);
  process.exit(1);
});
