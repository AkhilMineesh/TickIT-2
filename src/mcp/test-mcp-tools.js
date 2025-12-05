#!/usr/bin/env node

/**
 * Test script to list and test MCP tools
 * Run with: node src/mcp/test-mcp-tools.js
 */

import { fileURLToPath } from "url";
import { dirname, join } from "path";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Import services directly
const commandDetectorModule = await import(
  `file://${join(__dirname, "..", "services", "command-detector.service.js")}`
);
const commandExecutorModule = await import(
  `file://${join(__dirname, "..", "services", "command-executor.service.js")}`
);
const problemCommandMapperModule = await import(
  `file://${join(
    __dirname,
    "..",
    "services",
    "problem-command-mapper.service.js"
  )}`
);

const commandDetector = commandDetectorModule.commandDetector;
const commandExecutor = commandExecutorModule.commandExecutor;
const problemCommandMapper = problemCommandMapperModule.problemCommandMapper;

console.log("=".repeat(60));
console.log("TickIT Commands MCP Tools - Available Tools");
console.log("=".repeat(60));
console.log();

// List available commands
console.log("📋 Available Commands:");
console.log("-".repeat(60));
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

commands.forEach((cmd, index) => {
  console.log(`${index + 1}. ${cmd.command}`);
  console.log(`   Description: ${cmd.description}`);
  console.log(`   Use Cases: ${cmd.useCases.join(", ")}`);
  if (cmd.note) {
    console.log(`   Note: ${cmd.note}`);
  }
  console.log();
});

console.log("=".repeat(60));
console.log("MCP Tools Available:");
console.log("=".repeat(60));
console.log();

const mcpTools = [
  {
    name: "detect_command",
    description: "Detect if a user query can be solved with a command",
    input: {
      userMessage: "string - The user's query or message",
    },
    example: {
      userMessage: "show me my system info",
    },
  },
  {
    name: "detect_problem_command",
    description:
      "Detect if a user's problem can be automatically solved with a command",
    input: {
      userMessage: "string - The user's problem description",
    },
    example: {
      userMessage: "I can't access any websites",
    },
  },
  {
    name: "execute_command",
    description: "Execute a command/script",
    input: {
      command:
        "string - One of: system-info, flush-dns, network-diagnostics, clear-outlook-cache, restart-vpn",
    },
    example: {
      command: "system-info",
    },
  },
  {
    name: "list_available_commands",
    description: "List all available commands with descriptions and use cases",
    input: {},
    example: {},
  },
];

mcpTools.forEach((tool, index) => {
  console.log(`${index + 1}. ${tool.name}`);
  console.log(`   Description: ${tool.description}`);
  console.log(`   Input Parameters:`);
  Object.entries(tool.input).forEach(([key, value]) => {
    console.log(`     - ${key}: ${value}`);
  });
  if (Object.keys(tool.example).length > 0) {
    console.log(`   Example:`);
    console.log(`     ${JSON.stringify(tool.example, null, 2)}`);
  }
  console.log();
});

console.log("=".repeat(60));
console.log("How to Use in Cursor:");
console.log("=".repeat(60));
console.log();
console.log("1. The MCP server is configured in .cursor/mcp.json");
console.log("2. Restart Cursor to load the MCP server");
console.log("3. The tools will be available to the AI assistant");
console.log("4. You can ask the AI to use these tools directly");
console.log();
console.log("Example prompts in Cursor:");
console.log(
  "  - \"Use the detect_command tool to check if 'show system info' can be solved\""
);
console.log('  - "List all available commands using the MCP tools"');
console.log(
  '  - "Execute the system-info command using the execute_command tool"'
);
console.log();
console.log("=".repeat(60));
