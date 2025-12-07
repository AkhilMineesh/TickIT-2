import { openai } from "../lib/openai.js";

/**
 * Command Detector Service
 * Detects when a user query can be automatically solved with a command/script
 */
class CommandDetectorService {
  constructor() {
    // Safe commands that can be auto-executed
    this.safeCommands = {
      system_info: {
        patterns: [
          "system information",
          "system info",
          "computer info",
          "hardware info",
          "what's my system",
          "my computer specs",
          "system specs",
          "cpu info",
          "memory info",
          "disk space",
          "disk usage",
        ],
        command: "system-info",
        description: "Get system information",
      },
      flush_dns: {
        patterns: [
          "flush dns",
          "clear dns",
          "reset dns",
          "dns cache",
          "dns not working",
          "can't resolve dns",
        ],
        command: "flush-dns",
        description: "Flush DNS cache",
      },
      network_diagnostics: {
        patterns: [
          "network diagnostics",
          "network test",
          "check network",
          "network connectivity",
          "ping test",
          "network status",
        ],
        command: "network-diagnostics",
        description: "Run network diagnostics",
      },
      clear_outlook_cache: {
        patterns: [
          "clear outlook cache",
          "outlook cache",
          "outlook not working",
          "outlook slow",
          "reset outlook",
        ],
        command: "clear-outlook-cache",
        description: "Clear Outlook cache",
      },
      restart_vpn: {
        patterns: [
          "restart vpn",
          "reset vpn",
          "vpn not working",
          "vpn connection issue",
        ],
        command: "restart-vpn",
        description: "Restart VPN connection",
      },
    };
  }

  /**
   * Detect if a query can be solved with a command
   * @param {string} userMessage - User's query
   * @returns {Promise<Object>} Detection result
   */
  async detectCommand(userMessage) {
    if (!userMessage || typeof userMessage !== "string") {
      return {
        canExecute: false,
        reason: "Invalid input",
      };
    }

    const messageLower = userMessage.toLowerCase().trim();

    // First, try pattern matching for quick detection
    for (const [key, cmd] of Object.entries(this.safeCommands)) {
      for (const pattern of cmd.patterns) {
        if (messageLower.includes(pattern)) {
          console.log(
            `✅ Command detected via pattern: ${cmd.command} for query: "${userMessage}"`
          );
          return {
            canExecute: true,
            command: cmd.command,
            commandKey: key,
            description: cmd.description,
            confidence: "high",
            reason: `Detected pattern match: "${pattern}"`,
          };
        }
      }
    }

    // If no pattern match, use LLM for more nuanced detection
    try {
      const detectionResult = await this.detectWithLLM(userMessage);
      return detectionResult;
    } catch (error) {
      console.error("Error in LLM command detection:", error);
      return {
        canExecute: false,
        reason: "Detection service error",
      };
    }
  }

  /**
   * Use LLM to detect if query can be solved with a command
   * @param {string} userMessage - User's query
   * @returns {Promise<Object>} Detection result
   */
  async detectWithLLM(userMessage) {
    const prompt = `You are a command detection system. Analyze the user's query and determine if it can be automatically solved with one of these safe commands:

Available Commands:
1. system-info - Get system information (CPU, RAM, disk, OS)
2. flush-dns - Flush DNS cache to resolve DNS issues
3. network-diagnostics - Run network connectivity tests
4. clear-outlook-cache - Clear Outlook cache to fix Outlook issues
5. restart-vpn - Restart VPN connection

User Query: "${userMessage}"

Respond with ONLY valid JSON in this exact format:
{
  "canExecute": true/false,
  "command": "command-name" or null,
  "confidence": "high/medium/low",
  "reason": "Brief explanation"
}

Rules:
- Only return canExecute: true if the query clearly matches one of the available commands
- Be conservative - if unsure, return canExecute: false
- Only suggest commands for simple, safe operations
- Do NOT suggest commands for complex issues that require human intervention
- Do NOT suggest commands for security-sensitive operations (password changes, account modifications, etc.)

Respond with JSON only, no other text.`;

    try {
      const response = await openai.chat.completions.create({
        model: "gpt-3.5-turbo",
        temperature: 0.1,
        messages: [{ role: "user", content: prompt }],
        max_tokens: 200,
      });

      const content = response.choices[0]?.message?.content?.trim();
      if (!content) {
        return {
          canExecute: false,
          reason: "No response from detection service",
        };
      }

      // Extract JSON from response (handle cases where LLM adds extra text)
      const jsonMatch = content.match(/\{[\s\S]*\}/);
      if (!jsonMatch) {
        return {
          canExecute: false,
          reason: "Invalid response format",
        };
      }

      const result = JSON.parse(jsonMatch[0]);

      // Validate result structure
      if (typeof result.canExecute !== "boolean") {
        return {
          canExecute: false,
          reason: "Invalid detection result",
        };
      }

      // If command is detected, map it to our command key
      if (result.canExecute && result.command) {
        const commandKey = Object.keys(this.safeCommands).find(
          (key) => this.safeCommands[key].command === result.command
        );

        if (commandKey) {
          return {
            canExecute: true,
            command: result.command,
            commandKey: commandKey,
            description: this.safeCommands[commandKey].description,
            confidence: result.confidence || "medium",
            reason: result.reason || "LLM detected command match",
          };
        }
      }

      return {
        canExecute: false,
        reason: result.reason || "No matching command found",
      };
    } catch (error) {
      console.error("Error in LLM command detection:", error);
      return {
        canExecute: false,
        reason: "Detection service error",
      };
    }
  }

  /**
   * Get command details by key
   * @param {string} commandKey - Command key
   * @returns {Object|null} Command details
   */
  getCommandDetails(commandKey) {
    return this.safeCommands[commandKey] || null;
  }
}

export const commandDetector = new CommandDetectorService();
