/**
 * MCP Client Service
 * Wrapper that uses MCP tools by calling the underlying services directly
 * This provides the same interface as MCP tools but uses direct service calls
 * for better performance (no process spawning needed)
 */

import { commandDetector } from "./command-detector.service.js";
import { commandExecutor } from "./command-executor.service.js";
import { problemCommandMapper } from "./problem-command-mapper.service.js";

/**
 * MCP Client Service
 * Provides MCP tool interface using direct service calls
 * This allows the chat interface to use MCP tools without spawning processes
 */
class MCPClientService {
  /**
   * Detect if a query can be solved with a command (using MCP tool interface)
   * @param {string} userMessage - User's query
   * @returns {Promise<Object>} Detection result in MCP format
   */
  async detectCommand(userMessage) {
    const result = await commandDetector.detectCommand(userMessage);

    // Convert to MCP tool response format
    // Map both 'description' and 'commandDescription' for compatibility
    return {
      canExecute: result.canExecute,
      command: result.command || null,
      description: result.description || null, // For pipeline compatibility
      commandDescription: result.description || null, // For MCP format
      commandKey: result.commandKey || null,
      confidence: result.confidence || null,
      reason: result.reason || null,
    };
  }

  /**
   * Detect if a problem can be solved with a command (using MCP tool interface)
   * @param {string} userMessage - User's problem description
   * @returns {Promise<Object>} Detection result in MCP format
   */
  async detectProblemCommand(userMessage) {
    const result = await problemCommandMapper.detectProblemCommand(userMessage);

    // Convert to MCP tool response format
    // Map both 'description' and 'commandDescription' for compatibility
    return {
      canSolve: result.canSolve,
      command: result.command || null,
      description: result.description || null, // For pipeline compatibility
      commandDescription: result.description || null, // For MCP format
      commandKey: result.commandKey || null,
      explanation: result.explanation || null,
      confidence: result.confidence || null,
      reason: result.reason || null,
    };
  }

  /**
   * Execute a command (using MCP tool interface)
   * @param {string} command - Command identifier
   * @param {string} userQuery - User's original query (optional, for output analysis)
   * @returns {Promise<Object>} Execution result in MCP format
   */
  async executeCommand(command, userQuery = null) {
    console.log(`🔧 MCP Client: Executing command "${command}"`);
    if (userQuery) {
      console.log(`📝 MCP Client: User query provided: "${userQuery}"`);
    } else {
      console.warn("⚠️ MCP Client: No userQuery provided");
    }

    const result = await commandExecutor.executeCommand(command);
    const formattedResponse = await commandExecutor.formatCommandResponse(
      result,
      command,
      command,
      userQuery
    );

    // Convert to MCP tool response format
    return {
      success: result.success,
      output: result.output || "",
      error: result.error || null,
      formattedResponse: formattedResponse,
      requiresLocalExecution: result.requiresLocalExecution || false,
      noVpnConfigured: result.noVpnConfigured || false,
    };
  }

  /**
   * List all available commands (using MCP tool interface)
   * @returns {Promise<Array>} List of commands in MCP format
   */
  async listAvailableCommands() {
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

    return commands;
  }
}

// Export singleton instance
export const mcpClient = new MCPClientService();
