import { openai } from "../lib/openai.js";
import { commandDetector } from "./command-detector.service.js";

/**
 * Problem to Command Mapper Service
 * Maps user problems/issues to solvable commands
 */
class ProblemCommandMapperService {
  constructor() {
    // Problem patterns that map to commands
    this.problemCommandMap = {
      system_info: {
        problems: [
          "slow computer",
          "computer running slow",
          "system performance",
          "check my computer specs",
          "what hardware do i have",
          "system resources",
          "low memory",
          "disk full",
          "storage space",
        ],
        command: "system-info",
        description: "Get system information",
        explanation:
          "I can check your system information to help diagnose performance issues.",
      },
      flush_dns: {
        problems: [
          "can't access websites",
          "websites not loading",
          "dns error",
          "website not found",
          "connection timeout",
          "can't resolve domain",
          "internet not working but connected",
          "some websites not opening",
        ],
        command: "flush-dns",
        description: "Flush DNS cache",
        explanation:
          "This might be a DNS cache issue. I can flush your DNS cache to resolve website access problems.",
      },
      network_diagnostics: {
        problems: [
          "no internet",
          "can't connect to internet",
          "network not working",
          "connection issues",
          "internet connection problem",
          "network connectivity",
          "can't ping",
          "network adapter issue",
        ],
        command: "network-diagnostics",
        description: "Run network diagnostics",
        explanation:
          "I can run network diagnostics to check your connection and identify the issue.",
      },
      clear_outlook_cache: {
        problems: [
          "outlook slow",
          "outlook not responding",
          "outlook freezing",
          "outlook sync issues",
          "outlook performance",
          "outlook taking too long",
          "outlook cache problem",
        ],
        command: "clear-outlook-cache",
        description: "Clear Outlook cache",
        explanation:
          "This might be caused by corrupted Outlook cache. I can clear it to improve performance.",
      },
      restart_vpn: {
        problems: [
          "vpn disconnected",
          "vpn not connecting",
          "vpn connection lost",
          "vpn keeps disconnecting",
          "can't access vpn",
          "vpn timeout",
        ],
        command: "restart-vpn",
        description: "Restart VPN connection",
        explanation:
          "I can restart your VPN connection to resolve connectivity issues.",
      },
    };
  }

  /**
   * Detect if a problem can be solved with a command
   * @param {string} userMessage - User's problem/query
   * @returns {Promise<Object>} Detection result with suggested command
   */
  async detectProblemCommand(userMessage) {
    if (!userMessage || typeof userMessage !== "string") {
      return {
        canSolve: false,
        reason: "Invalid input",
      };
    }

    const messageLower = userMessage.toLowerCase().trim();

    // First, try pattern matching for quick detection
    for (const [key, mapping] of Object.entries(this.problemCommandMap)) {
      for (const problemPattern of mapping.problems) {
        if (messageLower.includes(problemPattern)) {
          console.log(
            `✅ Problem detected: "${problemPattern}" → Command: ${mapping.command}`
          );
          return {
            canSolve: true,
            command: mapping.command,
            commandKey: key,
            description: mapping.description,
            explanation: mapping.explanation,
            confidence: "high",
            reason: `Detected problem pattern: "${problemPattern}"`,
          };
        }
      }
    }

    // If no pattern match, use LLM for more nuanced detection
    try {
      const detectionResult = await this.detectWithLLM(userMessage);
      return detectionResult;
    } catch (error) {
      console.error("Error in LLM problem detection:", error);
      return {
        canSolve: false,
        reason: "Detection service error",
      };
    }
  }

  /**
   * Use LLM to detect if problem can be solved with a command
   * @param {string} userMessage - User's problem/query
   * @returns {Promise<Object>} Detection result
   */
  async detectWithLLM(userMessage) {
    const availableCommands = Object.values(this.problemCommandMap).map(
      (m) => `${m.command}: ${m.description} - Solves: ${m.problems.join(", ")}`
    );

    const prompt = `You are a problem-solver AI. Analyze the user's problem and determine if it can be automatically solved with one of these commands:

Available Commands:
${availableCommands.join("\n")}

User Problem: "${userMessage}"

Respond with ONLY valid JSON in this exact format:
{
  "canSolve": true/false,
  "command": "command-name" or null,
  "confidence": "high/medium/low",
  "explanation": "Brief explanation of why this command can help"
}

Rules:
- Only return canSolve: true if the problem CLEARLY matches one of the available commands
- Be conservative - if unsure, return canSolve: false
- The explanation should be user-friendly and explain how the command will help
- Only suggest commands for problems that are clearly solvable with them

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
          canSolve: false,
          reason: "No response from detection service",
        };
      }

      // Extract JSON from response
      const jsonMatch = content.match(/\{[\s\S]*\}/);
      if (!jsonMatch) {
        return {
          canSolve: false,
          reason: "Invalid response format",
        };
      }

      const result = JSON.parse(jsonMatch[0]);

      // Validate result structure
      if (typeof result.canSolve !== "boolean") {
        return {
          canSolve: false,
          reason: "Invalid detection result",
        };
      }

      // If command is detected, map it to our command details
      if (result.canSolve && result.command) {
        const commandKey = Object.keys(this.problemCommandMap).find(
          (key) => this.problemCommandMap[key].command === result.command
        );

        if (commandKey) {
          const mapping = this.problemCommandMap[commandKey];
          return {
            canSolve: true,
            command: result.command,
            commandKey: commandKey,
            description: mapping.description,
            explanation: result.explanation || mapping.explanation,
            confidence: result.confidence || "medium",
            reason: result.explanation || "LLM detected problem match",
          };
        }
      }

      return {
        canSolve: false,
        reason: result.explanation || "No matching command found",
      };
    } catch (error) {
      console.error("Error in LLM problem detection:", error);
      return {
        canSolve: false,
        reason: "Detection service error",
      };
    }
  }
}

export const problemCommandMapper = new ProblemCommandMapperService();
