/**
 * TickIT Mini-Agent
 * Runs on user machines (Windows) to execute remote tasks
 *
 * Usage:
 *   node tickit-agent.js --device-id PCNAME --server-url http://localhost:3000
 *
 * Or set environment variables:
 *   TICKIT_DEVICE_ID=PCNAME
 *   TICKIT_SERVER_URL=http://localhost:3000
 *   node tickit-agent.js
 */

const { exec } = require("child_process");
const { promisify } = require("util");
const os = require("os");
const path = require("path");
const fs = require("fs").promises;
const readline = require("readline");

const execAsync = promisify(exec);

// Configuration
const DEVICE_ID =
  process.env.TICKIT_DEVICE_ID ||
  process.argv.find((arg) => arg.startsWith("--device-id"))?.split("=")[1] ||
  os.hostname();
const SERVER_URL =
  process.env.TICKIT_SERVER_URL ||
  process.argv.find((arg) => arg.startsWith("--server-url"))?.split("=")[1] ||
  "http://localhost:3000";
const POLL_INTERVAL = 5000; // 5 seconds between polls
const TASKS_ENDPOINT = `${SERVER_URL}/api/agent/tasks`;
const RESULT_ENDPOINT = `${SERVER_URL}/api/agent/result`;

// Logging
const logFile = path.join(__dirname, "tickit-agent.log");

async function log(message, level = "INFO") {
  const timestamp = new Date().toISOString();
  const logMessage = `[${timestamp}] [${level}] ${message}\n`;
  console.log(logMessage.trim());

  try {
    await fs.appendFile(logFile, logMessage);
  } catch (error) {
    console.error("Failed to write to log file:", error.message);
  }
}

/**
 * Execute a PowerShell command
 */
async function executePowerShell(command, timeout = 60000) {
  const startTime = Date.now();

  try {
    // Escape command for PowerShell
    const psCommand = `powershell.exe -NoProfile -ExecutionPolicy Bypass -Command "${command.replace(
      /"/g,
      '\\"'
    )}"`;

    const { stdout, stderr } = await execAsync(psCommand, {
      timeout,
      maxBuffer: 10 * 1024 * 1024, // 10MB buffer
      encoding: "utf8",
    });

    const executionTime = Date.now() - startTime;
    const output = stdout || "";
    const error = stderr || "";

    return {
      success: true,
      output: output.trim(),
      error: error.trim(),
      exitCode: 0,
      executionTimeMs: executionTime,
    };
  } catch (error) {
    const executionTime = Date.now() - startTime;

    return {
      success: false,
      output: error.stdout || "",
      error: error.message || error.stderr || "Unknown error",
      exitCode: error.code || 1,
      executionTimeMs: executionTime,
    };
  }
}

/**
 * Execute a CMD command
 */
async function executeCmd(command, timeout = 60000) {
  const startTime = Date.now();

  try {
    const { stdout, stderr } = await execAsync(command, {
      timeout,
      maxBuffer: 10 * 1024 * 1024,
      encoding: "utf8",
      shell: "cmd.exe",
    });

    const executionTime = Date.now() - startTime;

    return {
      success: true,
      output: stdout.trim(),
      error: stderr.trim(),
      exitCode: 0,
      executionTimeMs: executionTime,
    };
  } catch (error) {
    const executionTime = Date.now() - startTime;

    return {
      success: false,
      output: error.stdout || "",
      error: error.message || error.stderr || "Unknown error",
      exitCode: error.code || 1,
      executionTimeMs: executionTime,
    };
  }
}

/**
 * Execute a script file
 */
async function executeScript(scriptPath, parameters = {}) {
  const startTime = Date.now();

  try {
    // Check if file exists
    await fs.access(scriptPath);

    // Determine script type by extension
    const ext = path.extname(scriptPath).toLowerCase();

    if (ext === ".ps1") {
      // PowerShell script
      const paramString = Object.entries(parameters)
        .map(([key, value]) => `-${key} "${value}"`)
        .join(" ");

      const command = `powershell.exe -NoProfile -ExecutionPolicy Bypass -File "${scriptPath}" ${paramString}`;
      return await executeCmd(command);
    } else if (ext === ".bat" || ext === ".cmd") {
      // Batch script
      const paramString = Object.values(parameters).join(" ");
      const command = `"${scriptPath}" ${paramString}`;
      return await executeCmd(command);
    } else {
      throw new Error(`Unsupported script type: ${ext}`);
    }
  } catch (error) {
    const executionTime = Date.now() - startTime;

    return {
      success: false,
      output: "",
      error: error.message,
      exitCode: 1,
      executionTimeMs: executionTime,
    };
  }
}

/**
 * Request user confirmation via console input (works in all contexts)
 */
async function requestUserConfirmationConsole(task) {
  return new Promise((resolve) => {
    const rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout,
    });

    console.log("\n" + "=".repeat(60));
    console.log("⚠️  TICKIT AGENT - COMMAND EXECUTION REQUEST");
    console.log("=".repeat(60));
    console.log(`Device: ${DEVICE_ID}`);
    console.log(`Task ID: ${task.id.substring(0, 8)}...`);
    console.log(`\nCommand Type: ${task.task_type.toUpperCase()}`);
    console.log(`Command:`);
    console.log(
      task.command.substring(0, 500) + (task.command.length > 500 ? "..." : "")
    );
    console.log("\n" + "=".repeat(60));
    console.log("Do you want to allow this command to execute?");
    console.log("Type 'yes' to approve, 'no' to deny (or press Enter to deny)");
    console.log("=".repeat(60) + "\n");

    rl.question("Your response (yes/no): ", (answer) => {
      rl.close();
      const confirmed =
        answer.trim().toLowerCase() === "yes" ||
        answer.trim().toLowerCase() === "y";
      console.log(`\n${confirmed ? "✅ APPROVED" : "❌ DENIED"}\n`);
      resolve(confirmed);
    });

    // Auto-deny after 5 minutes if no response
    setTimeout(() => {
      rl.close();
      console.log("\n⏱️  Timeout: No response received. Command DENIED.\n");
      resolve(false);
    }, 300000); // 5 minutes
  });
}

/**
 * Request user confirmation via Windows message box (GUI)
 */
async function requestUserConfirmationGUI(task) {
  try {
    const message = `TickIT Agent: Command Execution Request

Device: ${DEVICE_ID}
Task ID: ${task.id.substring(0, 8)}...

Command Type: ${task.task_type.toUpperCase()}
Command:
${task.command.substring(0, 500)}${task.command.length > 500 ? "..." : ""}

Do you want to allow this command to execute on your computer?`;

    await log(
      `Attempting GUI confirmation dialog for task ${task.id}...`,
      "INFO"
    );

    // Use PowerShell to show Windows message box
    const escapedMessage = message
      .replace(/'/g, "''")
      .replace(/\n/g, "`n")
      .replace(/\r/g, "");

    const psScript = `
Add-Type -AssemblyName System.Windows.Forms
try {
  $result = [System.Windows.Forms.MessageBox]::Show(
    '${escapedMessage}',
    'TickIT Agent - Permission Required',
    [System.Windows.Forms.MessageBoxButtons]::YesNo,
    [System.Windows.Forms.MessageBoxIcon]::Question
  )
  if ($result -eq 'Yes') { 
    Write-Output 'YES' 
  } else { 
    Write-Output 'NO' 
  }
} catch {
  Write-Output "ERROR: $($_.Exception.Message)"
}
`;

    const { stdout, stderr } = await execAsync(
      `powershell.exe -NoProfile -ExecutionPolicy Bypass -WindowStyle Normal -Command "${psScript.replace(
        /"/g,
        '\\"'
      )}"`,
      { timeout: 300000, encoding: "utf8" }
    );

    const result = stdout.trim().toUpperCase();

    if (result.startsWith("ERROR:") || !result || result === "") {
      await log(
        `GUI dialog failed or returned empty. Falling back to console.`,
        "WARN"
      );
      return null; // Signal to use console instead
    }

    const confirmed = result === "YES";
    await log(
      `GUI confirmation result: ${confirmed ? "APPROVED" : "DENIED"}`,
      "INFO"
    );
    return confirmed;
  } catch (error) {
    await log(
      `GUI confirmation error: ${error.message}. Falling back to console.`,
      "WARN"
    );
    return null; // Signal to use console instead
  }
}

/**
 * Request user confirmation - tries GUI first, falls back to console
 */
async function requestUserConfirmation(task) {
  // Try GUI first
  const guiResult = await requestUserConfirmationGUI(task);

  // If GUI worked, return the result
  if (guiResult !== null) {
    return guiResult;
  }

  // GUI didn't work, use console input
  await log(`Using console-based confirmation for task ${task.id}...`, "INFO");
  return await requestUserConfirmationConsole(task);
}

/**
 * Execute a task based on task type
 */
async function executeTask(task) {
  await log(
    `Processing task ${task.id}: ${task.task_type} - ${task.command.substring(
      0,
      50
    )}...`
  );

  // Check if user confirmation is required
  if (task.requires_user_confirmation && !task.user_confirmed) {
    await log(`Task ${task.id} requires user confirmation...`);

    // Update status to awaiting_confirmation if not already
    if (task.status !== "awaiting_confirmation") {
      await postResult(task.id, "awaiting_confirmation", "", "", null, 0);
    }

    // Request user confirmation
    const confirmed = await requestUserConfirmation(task);

    if (!confirmed) {
      await log(`Task ${task.id} was denied by user`, "WARN");
      await postResult(
        task.id,
        "cancelled",
        "",
        "Command execution denied by user",
        0,
        0
      );
      return {
        success: false,
        error: "Command execution denied by user",
      };
    }

    // User confirmed - update task status and flag
    await log(
      `Task ${task.id} confirmed by user, proceeding with execution...`
    );
    await postResultWithConfirmation(task.id, "pending", true);
  }

  await log(
    `Executing task ${task.id}: ${task.task_type} - ${task.command.substring(
      0,
      50
    )}...`
  );

  let result;

  try {
    // Update task status to running
    await postResult(task.id, "running", "", "", null, 0);

    switch (task.task_type) {
      case "powershell":
        result = await executePowerShell(task.command);
        break;

      case "cmd":
        result = await executeCmd(task.command);
        break;

      case "script":
        // For script type, command should be a file path
        result = await executeScript(task.command, task.parameters || {});
        break;

      default:
        throw new Error(`Unknown task type: ${task.task_type}`);
    }

    // Post result
    const status = result.success ? "completed" : "failed";
    await postResult(
      task.id,
      status,
      result.output,
      result.error,
      result.exitCode,
      result.executionTimeMs
    );

    await log(
      `Task ${task.id} ${status}: ${result.output.substring(0, 100)}...`
    );

    return result;
  } catch (error) {
    await log(`Task ${task.id} failed with error: ${error.message}`, "ERROR");

    await postResult(task.id, "failed", "", error.message, 1, Date.now());

    return {
      success: false,
      error: error.message,
    };
  }
}

/**
 * Poll for tasks from server
 */
async function pollForTasks() {
  try {
    const url = `${TASKS_ENDPOINT}?deviceId=${encodeURIComponent(DEVICE_ID)}`;

    const response = await fetch(url, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
      },
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }

    const data = await response.json();

    if (!data.success) {
      throw new Error(data.error || "Failed to fetch tasks");
    }

    return data.tasks || [];
  } catch (error) {
    await log(`Error polling for tasks: ${error.message}`, "ERROR");
    return [];
  }
}

/**
 * Post task result to server
 */
async function postResult(
  taskId,
  status,
  output,
  error,
  exitCode,
  executionTimeMs,
  userConfirmed = null
) {
  try {
    const body = {
      taskId,
      deviceId: DEVICE_ID,
      status,
      output: output || "",
      error: error || "",
      exitCode: exitCode || 0,
      executionTimeMs: executionTimeMs || 0,
    };

    if (userConfirmed !== null) {
      body.userConfirmed = userConfirmed;
    }

    const response = await fetch(RESULT_ENDPOINT, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`HTTP ${response.status}: ${errorText}`);
    }

    const data = await response.json();
    return data.success;
  } catch (error) {
    await log(`Error posting result: ${error.message}`, "ERROR");
    return false;
  }
}

/**
 * Post result with user confirmation flag
 */
async function postResultWithConfirmation(taskId, status, userConfirmed) {
  return await postResult(taskId, status, "", "", null, 0, userConfirmed);
}

/**
 * Main agent loop
 */
async function main() {
  await log(`TickIT Agent starting...`);
  await log(`Device ID: ${DEVICE_ID}`);
  await log(`Server URL: ${SERVER_URL}`);
  await log(`Platform: ${os.platform()} ${os.arch()}`);

  // Main polling loop
  while (true) {
    try {
      const tasks = await pollForTasks();

      if (tasks.length > 0) {
        await log(`Received ${tasks.length} task(s)`);

        // Execute tasks sequentially
        for (const task of tasks) {
          await executeTask(task);
        }
      }

      // Wait before next poll
      await new Promise((resolve) => setTimeout(resolve, POLL_INTERVAL));
    } catch (error) {
      await log(`Error in main loop: ${error.message}`, "ERROR");
      // Wait before retrying
      await new Promise((resolve) => setTimeout(resolve, POLL_INTERVAL));
    }
  }
}

// Handle graceful shutdown
process.on("SIGINT", () => {
  log("Received SIGINT, shutting down...");
  process.exit(0);
});

process.on("SIGTERM", () => {
  log("Received SIGTERM, shutting down...");
  process.exit(0);
});

// Start the agent
main().catch((error) => {
  log(`Fatal error: ${error.message}`, "ERROR");
  process.exit(1);
});
