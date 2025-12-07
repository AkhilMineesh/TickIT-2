import { exec } from "child_process";
import { promisify } from "util";
import path from "path";
import { fileURLToPath } from "url";

// Support both Next.js path aliases and relative imports
// Lazy load OpenAI to avoid top-level await issues
let openaiInstance = null;

async function getOpenAI() {
  if (!openaiInstance) {
    try {
      // Try Next.js path alias first
      const openaiModule = await import("@/lib/openai");
      openaiInstance = openaiModule.openai;
    } catch {
      try {
        // Fallback to relative import for standalone execution
        const openaiModule = await import("../lib/openai.js");
        openaiInstance = openaiModule.openai;
      } catch (error) {
        console.error("Failed to load OpenAI:", error);
        throw new Error("OpenAI module not available");
      }
    }
  }
  return openaiInstance;
}

const execAsync = promisify(exec);
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/**
 * Command Executor Service
 * Executes safe commands/scripts for chat interface
 * NOTE: This runs on the server, not on user machines
 */
class CommandExecutorService {
  constructor() {
    // Path to scripts directory
    // Try multiple path resolution strategies
    const cwd = process.cwd();
    let scriptsPath;

    // Strategy 1: If cwd ends with TickIT, use it directly
    if (
      cwd.endsWith("TickIT") ||
      cwd.endsWith("TickIT\\") ||
      cwd.endsWith("TickIT/")
    ) {
      scriptsPath = path.join(cwd, "agent", "scripts");
    }
    // Strategy 2: If cwd is HackOps, go into TickIT
    else if (
      cwd.endsWith("HackOps") ||
      cwd.endsWith("HackOps\\") ||
      cwd.endsWith("HackOps/")
    ) {
      scriptsPath = path.join(cwd, "TickIT", "agent", "scripts");
    }
    // Strategy 3: Try relative to service file location (go up from src/services)
    else {
      // From src/services/command-executor.service.js, go up to TickIT root
      const serviceDir = __dirname; // src/services
      const srcDir = path.dirname(serviceDir); // src
      const tickitRoot = path.dirname(srcDir); // TickIT
      scriptsPath = path.join(tickitRoot, "agent", "scripts");
    }

    // Normalize the path
    this.scriptsPath = path.normalize(scriptsPath);
    console.log(`📁 Scripts path resolved to: ${this.scriptsPath}`);
    console.log(`📁 Current working directory: ${cwd}`);
  }

  /**
   * Execute a command/script
   * @param {string} command - Command identifier (e.g., "system-info", "flush-dns")
   * @returns {Promise<Object>} Execution result
   */
  async executeCommand(command) {
    console.log(`🔧 Executing command: ${command}`);

    try {
      let result;

      switch (command) {
        case "system-info":
          result = await this.executeSystemInfo();
          break;
        case "flush-dns":
          result = await this.executeFlushDNS();
          break;
        case "network-diagnostics":
          result = await this.executeNetworkDiagnostics();
          break;
        case "clear-outlook-cache":
          result = await this.executeClearOutlookCache();
          break;
        case "restart-vpn":
          result = await this.executeRestartVPN();
          break;
        default:
          return {
            success: false,
            error: `Unknown command: ${command}`,
            output: "",
          };
      }

      return result;
    } catch (error) {
      console.error(`Error executing command ${command}:`, error);
      return {
        success: false,
        error: error.message || "Command execution failed",
        output: "",
      };
    }
  }

  /**
   * Execute system info script
   */
  async executeSystemInfo() {
    const scriptPath = path.join(this.scriptsPath, "system-info.ps1");
    return await this.executePowerShellScript(scriptPath);
  }

  /**
   * Execute flush DNS script
   */
  async executeFlushDNS() {
    const scriptPath = path.join(this.scriptsPath, "flush-dns.ps1");
    return await this.executePowerShellScript(scriptPath);
  }

  /**
   * Execute network diagnostics script
   */
  async executeNetworkDiagnostics() {
    const scriptPath = path.join(this.scriptsPath, "network-diagnostics.ps1");
    return await this.executePowerShellScript(scriptPath);
  }

  /**
   * Execute clear Outlook cache script
   */
  async executeClearOutlookCache() {
    const scriptPath = path.join(this.scriptsPath, "clear-outlook-cache.ps1");
    return await this.executePowerShellScript(scriptPath);
  }

  /**
   * Execute restart VPN script
   * NOTE: VPN commands MUST run on user's local machine, not the server
   */
  async executeRestartVPN() {
    // Try to execute on server first to check if VPN exists
    // If it fails because no VPN adapter found, we'll detect that
    const scriptPath = path.join(this.scriptsPath, "restart-vpn.ps1");
    const result = await this.executePowerShellScript(scriptPath);

    // Check if the error indicates no VPN adapter was found
    if (!result.success) {
      const output = (result.output || "").toLowerCase();
      const stderr = (result.stderr || "").toLowerCase();
      const error = (result.error || "").toLowerCase();

      // Check for "VPN adapter not found" message
      if (
        output.includes("vpn adapter not found") ||
        output.includes("no vpn") ||
        stderr.includes("vpn adapter not found") ||
        error.includes("vpn adapter not found")
      ) {
        // No VPN is configured on the computer
        return {
          success: false,
          error: "No VPN configured",
          output: result.output || "",
          stderr: result.stderr || "",
          noVpnConfigured: true,
          note: "There's no VPN set up on your computer. You need to configure a VPN connection first.",
        };
      }

      // Other errors - VPN might exist but command failed for another reason
      // Return with local execution flag
      return {
        ...result,
        requiresLocalExecution: true,
        note: "This command needs to run on your Windows computer where your VPN is configured. The server cannot access your VPN connection.",
        instructions: {
          title: "How to Restart VPN on Your Computer",
          steps: [
            "1. Open PowerShell as Administrator (Right-click Start → Windows PowerShell (Admin))",
            "2. Run this command to see your network adapters:",
            "   `Get-NetAdapter | Select-Object Name, Status`",
            "3. Find your VPN adapter name (it might be named 'VPN', 'Cisco AnyConnect', 'OpenVPN', etc.)",
            "4. Run these commands (replace 'VPN-Adapter-Name' with your actual adapter name):",
            "   `Disable-NetAdapter -Name 'VPN-Adapter-Name' -Confirm:$false`",
            "   `Start-Sleep -Seconds 3`",
            "   `Enable-NetAdapter -Name 'VPN-Adapter-Name' -Confirm:$false`",
            "",
            "**Alternative:** You can also restart VPN through Windows Settings:",
            "- Go to Settings → Network & Internet → VPN",
            "- Disconnect and reconnect your VPN connection",
          ],
        },
      };
    }

    // Success - VPN was restarted (unlikely on server, but handle it)
    return result;
  }

  /**
   * Execute a PowerShell script
   * NOTE: These scripts are designed to run on user machines, not the server.
   * For chat interface, we provide instructions or execute if server is Windows.
   * @param {string} scriptPath - Path to PowerShell script
   * @returns {Promise<Object>} Execution result
   */
  async executePowerShellScript(scriptPath) {
    try {
      // Check if running on Windows (PowerShell is Windows-specific)
      if (process.platform !== "win32") {
        // If not Windows, provide instructions for user to run locally
        return {
          success: false,
          error: "This command needs to run on your Windows computer",
          output: "",
          note:
            "Please run this command on your local Windows machine. The script is located at: " +
            scriptPath,
          requiresLocalExecution: true,
        };
      }

      // Verify script file exists before executing
      const fs = await import("fs");
      const normalizedPath = path.normalize(scriptPath);

      if (!fs.existsSync(normalizedPath)) {
        console.error(`Script file not found: ${normalizedPath}`);
        console.error(`Current working directory: ${process.cwd()}`);
        console.error(`Scripts path: ${this.scriptsPath}`);
        return {
          success: false,
          error: `Script file not found: ${normalizedPath}`,
          output: "",
          note: `The script file could not be located at: ${normalizedPath}. Please contact IT support.`,
        };
      }

      // Try to execute on server (if server is Windows)
      // Note: This will execute on the server, not the user's machine
      // For user-specific commands, consider using the agent system instead
      console.log(`🔧 Executing PowerShell script: ${normalizedPath}`);
      const command = `powershell.exe -NoProfile -ExecutionPolicy Bypass -File "${normalizedPath}"`;

      try {
        const { stdout, stderr } = await execAsync(command, {
          timeout: 60000, // 60 second timeout
          maxBuffer: 10 * 1024 * 1024, // 10MB buffer
          encoding: "utf8",
          killSignal: "SIGTERM", // Signal to send on timeout
        });

        console.log(
          `✅ Script executed successfully. Output length: ${
            stdout?.length || 0
          } chars`
        );

        return {
          success: true,
          output: stdout || "",
          error: stderr || "",
          executionTime: Date.now(),
          note: "Command executed on server. For user-specific information, this may need to run on your local machine.",
        };
      } catch (execError) {
        // Handle timeout or execution errors
        if (execError.killed && execError.signal === "SIGTERM") {
          console.error("Script execution timed out");
          return {
            success: false,
            error: "Command execution timed out after 60 seconds",
            output: execError.stdout || "",
            stderr: execError.stderr || "",
            note: "The command took too long to execute. Please try again or contact IT support.",
          };
        }
        throw execError; // Re-throw other errors
      }
    } catch (error) {
      console.error(`Error executing PowerShell script ${scriptPath}:`, error);
      console.error(`Error details:`, {
        message: error.message,
        code: error.code,
        killed: error.killed,
        signal: error.signal,
        stdout: error.stdout?.substring(0, 500),
        stderr: error.stderr?.substring(0, 500),
      });

      // Extract meaningful error message
      let errorMessage = error.message || "Script execution failed";
      let errorDetails = "";

      // If there's stderr output, use it as the primary error message
      if (error.stderr && error.stderr.trim()) {
        errorDetails = error.stderr.trim();
        // Clean up PowerShell error messages
        errorDetails = errorDetails
          .replace(/At line:\d+ char:\d+/g, "")
          .replace(/\+ CategoryInfo\s*:\s*/g, "")
          .replace(/FullyQualifiedErrorId\s*:\s*/g, "")
          .trim();
      }

      // If there's stdout with error info, include it
      if (error.stdout && error.stdout.trim() && !errorDetails) {
        errorDetails = error.stdout.trim();
      }

      // Use the most descriptive error message
      if (errorDetails) {
        errorMessage =
          errorDetails.length > 200
            ? errorDetails.substring(0, 200) + "..."
            : errorDetails;
      }

      return {
        success: false,
        error: errorMessage,
        output: error.stdout || "",
        stderr: error.stderr || "",
        note: "If this command needs to run on your local machine, please contact IT support for assistance.",
      };
    }
  }

  /**
   * Analyze command output and extract relevant information based on user query
   * @param {string} output - Command output
   * @param {string} userQuery - User's original query/problem
   * @param {string} command - Command that was executed
   * @returns {Promise<string>} Analyzed and summarized output
   */
  async analyzeCommandOutput(output, userQuery, command) {
    try {
      if (!output || !output.trim()) {
        return "Command completed successfully, but no output was generated.";
      }

      const prompt = `You are an IT support assistant. A user reported: "${userQuery}"

A diagnostic command was run and produced detailed output. Your job is to analyze this output and provide ONLY a brief, user-friendly summary that directly answers their question.

**CRITICAL REQUIREMENTS:**
1. DO NOT copy/paste the raw output
2. DO NOT list all adapters, IP addresses, or technical details
3. DO provide a 2-4 sentence summary that answers: "Based on the diagnostics, what's the status of their issue?"
4. Focus on: Is it working? Are there problems? What should they know?

**Command Output (for analysis only - do not repeat):**
${output.substring(0, 6000)} ${
        output.length > 6000 ? "\n\n[Output truncated...]" : ""
      }

**Your Response:**
Provide a brief, clear summary (2-4 sentences max) that directly answers the user's question. Use simple language. If everything is working, say so. If there are issues, mention them briefly.

Example format:
"Your network connection is working properly. Wi-Fi is connected, DNS servers are configured correctly, and internet connectivity tests passed. No issues detected."

Now analyze the output above and provide your summary:`;

      const openai = await getOpenAI();
      if (!openai) {
        console.error("OpenAI not available, using raw output");
        return output;
      }

      const response = await openai.chat.completions.create({
        model: "gpt-3.5-turbo",
        temperature: 0.2,
        messages: [
          {
            role: "system",
            content:
              "You are a helpful IT support assistant. You analyze technical command output and provide brief, user-friendly summaries. You NEVER copy the raw output - you always summarize in 2-4 clear sentences. Focus on answering the user's question directly.",
          },
          {
            role: "user",
            content: prompt,
          },
        ],
        max_tokens: 300, // Limit to ensure concise response
      });

      const analyzedOutput = response.choices[0]?.message?.content?.trim();

      if (!analyzedOutput || analyzedOutput.length === 0) {
        console.warn("⚠️ AI returned empty analysis, using raw output");
        return output;
      }

      // Check if AI just returned the raw output (analysis failed)
      // If analyzed output is very similar to original, it probably failed
      if (analyzedOutput.length > output.length * 0.8) {
        console.warn(
          "⚠️ AI analysis might have failed (output too similar to original)"
        );
        // Still return it, but log a warning
      }

      console.log("✅ AI analysis successful");
      console.log(`📊 Original output: ${output.length} chars`);
      console.log(`📊 Analyzed output: ${analyzedOutput.length} chars`);
      console.log(
        `📊 Reduction: ${(
          (1 - analyzedOutput.length / output.length) *
          100
        ).toFixed(1)}%`
      );

      return analyzedOutput;
    } catch (error) {
      console.error("❌ Error analyzing command output:", error);
      console.error("Error details:", {
        message: error.message,
        code: error.code,
        status: error.status,
      });
      // Fallback to original output if AI analysis fails
      return output;
    }
  }

  /**
   * Format command output for display in chat
   * @param {Object} result - Execution result
   * @param {string} command - Command that was executed
   * @param {string} description - Command description
   * @param {string} userQuery - User's original query (optional, for output analysis)
   * @returns {Promise<string>} Formatted markdown response
   */
  async formatCommandResponse(result, command, description, userQuery = null) {
    if (!result.success) {
      // If command requires local execution, provide helpful instructions
      if (result.requiresLocalExecution) {
        let instructionsSection = "";

        // If there are detailed instructions, use them
        if (result.instructions && result.instructions.steps) {
          instructionsSection = `### ${
            result.instructions.title || "How to Run This Command"
          }\n\n${result.instructions.steps.join("\n")}\n\n`;
        } else {
          // Default instructions
          instructionsSection = `### Option 1: Run via PowerShell (Recommended)
1. Open PowerShell as Administrator (Right-click Start → Windows PowerShell (Admin))
2. Navigate to the scripts folder: \`cd "C:\\HackOps\\TickIT\\agent\\scripts"\`
3. Run the script: \`powershell.exe -ExecutionPolicy Bypass -File "${command}.ps1"\`

### Option 2: Contact IT Support
If you're not comfortable running commands, I can help you create a support ticket and our IT team can assist you.\n\n`;
        }

        return `## 💡 Command Instructions

**Command:** ${description}

${
  result.note ? `**Note:** ${result.note}\n\n` : ""
}This command needs to be run on your local Windows computer. Here's how to do it:

${instructionsSection}**Need help?** Contact IT helpdesk at **helpdesk@powergrid.com** or call **x5555**.`;
      }

      // Check if this is a "no VPN configured" error
      if (result.noVpnConfigured) {
        return `## ℹ️ No VPN Configured

**Command:** ${description}

**There's no VPN set up on your computer.**

To use VPN, you need to configure a VPN connection first:

### How to Add a VPN Connection:
1. Go to **Settings** → **Network & Internet** → **VPN**
2. Click **"Add VPN"**
3. Fill in the VPN details:
   - **VPN provider:** Select your VPN type (Windows built-in, Cisco AnyConnect, etc.)
   - **Connection name:** Give it a name (e.g., "Company VPN")
   - **Server name/address:** Get this from your IT team
   - **VPN type:** Select the appropriate type
   - **Sign-in info:** Enter your username and password

### Need Help?
- Contact your IT team for VPN server details and credentials
- Or contact IT helpdesk at **helpdesk@powergrid.com** or call **x5555**

Once you've set up a VPN connection, you can use this command to restart it.`;
      }

      // Format error message with more details
      let errorSection = `**Error:** ${result.error || "Unknown error"}`;

      // Add stderr if available and different from main error
      if (
        result.stderr &&
        result.stderr.trim() &&
        result.stderr !== result.error
      ) {
        errorSection += `\n\n**Details:**\n\`\`\`\n${result.stderr.substring(
          0,
          500
        )}\n\`\`\``;
      }

      // Add output if available (might contain useful info even on error)
      if (result.output && result.output.trim()) {
        errorSection += `\n\n**Output:**\n\`\`\`\n${result.output.substring(
          0,
          500
        )}\n\`\`\``;
      }

      return `## ⚠️ Command Execution Issue

**Command:** ${description}  
${errorSection}

${result.note ? `**Note:** ${result.note}` : ""}

### Next Steps:
- If this is a permission issue, the command may need to run on your local machine
- For VPN issues, try disconnecting and reconnecting manually
- If the problem persists, I can help you create a support ticket

**Need help?** Contact IT helpdesk at **helpdesk@powergrid.com** or call **x5555**.`;
    }

    // Format successful output
    // If userQuery is provided, analyze the output to extract only relevant information
    let outputToDisplay =
      result.output || "Command completed successfully (no output)";

    // Always try to analyze if we have userQuery and output
    if (userQuery && result.output && result.output.trim()) {
      console.log("🔍 Attempting AI analysis...");
      console.log(`📝 User query: "${userQuery}"`);
      console.log(`📝 Command: ${command}`);
      console.log(`📝 Output length: ${result.output.length} chars`);

      try {
        outputToDisplay = await this.analyzeCommandOutput(
          result.output,
          userQuery,
          command
        );

        // Verify we got a different output (analysis worked)
        if (outputToDisplay && outputToDisplay !== result.output) {
          console.log("✅ AI analysis completed successfully");
          console.log(
            `📝 Analyzed output length: ${outputToDisplay.length} chars`
          );
        } else {
          console.warn("⚠️ AI analysis returned same output, using raw output");
          outputToDisplay = result.output;
        }
      } catch (error) {
        console.error("❌ Error analyzing output:", error);
        console.error("Error details:", error.message);
        if (error.stack) {
          console.error("Stack:", error.stack.substring(0, 500));
        }
        // Continue with raw output if analysis fails
        outputToDisplay = result.output;
      }
    } else {
      if (!userQuery) {
        console.log("⚠️ No userQuery provided, skipping AI analysis");
        console.log("Available data:", {
          command,
          description,
          hasOutput: !!result.output,
        });
      }
      if (!result.output || !result.output.trim()) {
        console.log("⚠️ No output to analyze");
      }
    }

    let response = `## ✅ Command Executed Successfully

**Command:** ${description}

### Analysis:

${outputToDisplay}

${result.error ? `\n**Warning:** ${result.error}\n` : ""}
${result.note ? `\n**Note:** ${result.note}\n` : ""}

---

**Need more help?** If this didn't resolve your issue, I can help you create a support ticket.`;

    return response;
  }
}

export const commandExecutor = new CommandExecutorService();
