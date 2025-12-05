import { NextResponse } from "next/server";
import { mcpClient } from "@/services/mcp-client.service";

/**
 * POST /api/command/execute
 * Execute a confirmed command using MCP tools
 */
export async function POST(request) {
  try {
    const body = await request.json();
    console.log("📥 Received request body:", JSON.stringify(body, null, 2));

    const { command, commandDescription, userQuery } = body;

    if (!command) {
      return NextResponse.json(
        { error: "Command is required" },
        { status: 400 }
      );
    }

    console.log(`🔧 Executing confirmed command via MCP: ${command}`);
    console.log(`📝 Command description: ${commandDescription || "N/A"}`);
    console.log(`📝 userQuery from body:`, userQuery);
    console.log(`📝 userQuery type:`, typeof userQuery);
    console.log(`📝 userQuery truthy:`, !!userQuery);
    console.log(`📝 Full request body keys:`, Object.keys(body));
    console.log(`📝 Full request body:`, JSON.stringify(body, null, 2));

    // Normalize userQuery - handle empty strings, null, undefined
    let finalUserQuery = null;
    if (userQuery) {
      const trimmed = String(userQuery).trim();
      if (trimmed && trimmed.length > 0) {
        finalUserQuery = trimmed;
        console.log(`✅ User's original query: "${finalUserQuery}"`);
      } else {
        console.warn("⚠️ userQuery is empty string or whitespace only");
      }
    } else {
      console.warn("⚠️ No userQuery provided in request body");
      console.warn(
        "⚠️ This means the frontend didn't send it - check browser console logs"
      );
    }

    // Execute the command using MCP client (which uses MCP tools)
    // Pass userQuery for intelligent output analysis (null if not provided)
    const mcpResult = await mcpClient.executeCommand(command, finalUserQuery);

    return NextResponse.json({
      success: mcpResult.success,
      action: "command_execution",
      command: command,
      commandDescription: commandDescription || command,
      executionResult: {
        success: mcpResult.success,
        output: mcpResult.output,
        error: mcpResult.error,
        requiresLocalExecution: mcpResult.requiresLocalExecution,
        noVpnConfigured: mcpResult.noVpnConfigured,
      },
      message: mcpResult.formattedResponse || mcpResult.output,
    });
  } catch (error) {
    console.error("Command execution error:", error);
    return NextResponse.json(
      {
        error: "Command execution failed",
        details: error.message,
      },
      { status: 500 }
    );
  }
}
