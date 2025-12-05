"use client";

import { useState, useEffect } from "react";
import {
  X,
  Play,
  Loader2,
  CheckCircle2,
  XCircle,
  Clock,
  Terminal,
} from "lucide-react";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { getUser } from "@/lib/auth";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../ui/select";

const COMMON_FIXES = [
  {
    id: "flush-dns",
    name: "Flush DNS Cache",
    description: "Clears the DNS resolver cache",
    command: "ipconfig /flushdns",
    type: "cmd",
  },
  {
    id: "restart-vpn",
    name: "Restart VPN Adapter",
    description: "Restarts the VPN network adapter",
    command:
      'Get-NetAdapter | Where-Object { $_.Name -like "*VPN*" } | Restart-NetAdapter',
    type: "powershell",
  },
  {
    id: "clear-outlook",
    name: "Clear Outlook Cache",
    description: "Clears Outlook cache files",
    command:
      'Remove-Item -Path "$env:LOCALAPPDATA\\Microsoft\\Outlook\\*.ost" -Force -ErrorAction SilentlyContinue; Remove-Item -Path "$env:APPDATA\\Microsoft\\Outlook\\*.ost" -Force -ErrorAction SilentlyContinue',
    type: "powershell",
  },
  {
    id: "network-diagnostics",
    name: "Network Diagnostics",
    description: "Runs network diagnostics and ping test",
    command:
      'ipconfig /all; Write-Host ""; Test-Connection -ComputerName 8.8.8.8 -Count 4',
    type: "powershell",
  },
  {
    id: "system-info",
    name: "System Information",
    description: "Gathers system information and hardware details",
    command:
      "Get-CimInstance Win32_OperatingSystem | Select-Object Caption, Version; Get-CimInstance Win32_ComputerSystem | Select-Object Name, Manufacturer, Model",
    type: "powershell",
  },
  {
    id: "check-event-logs",
    name: "Check Event Logs",
    description: "Checks recent system and application errors",
    command:
      "Get-EventLog -LogName System -Newest 10 -EntryType Error | Select-Object TimeGenerated, Source, Message | Format-List",
    type: "powershell",
  },
];

export default function AgentTaskModal({
  ticketId,
  ticketSource,
  onClose,
  user,
}) {
  const [deviceId, setDeviceId] = useState("");
  const [selectedFix, setSelectedFix] = useState("");
  const [customCommand, setCustomCommand] = useState("");
  const [taskType, setTaskType] = useState("powershell");
  const [loading, setLoading] = useState(false);
  const [task, setTask] = useState(null);
  const [devices, setDevices] = useState([]);
  const [loadingDevices, setLoadingDevices] = useState(false);
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [requiresUserConfirmation, setRequiresUserConfirmation] =
    useState(true);

  // Load available devices
  useEffect(() => {
    loadDevices();
  }, []);

  const loadDevices = async () => {
    setLoadingDevices(true);
    try {
      // Get current user to send with request
      const currentUser = getUser();

      const response = await fetch("/api/agent/devices", {
        method: "POST", // Change to POST to send user in body
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          user: currentUser, // Pass user info for authentication
        }),
      });
      const data = await response.json();
      if (data.success) {
        setDevices(data.devices || []);
      }
    } catch (error) {
      console.error("Error loading devices:", error);
    } finally {
      setLoadingDevices(false);
    }
  };

  const handleFixSelect = (fixId) => {
    const fix = COMMON_FIXES.find((f) => f.id === fixId);
    if (fix) {
      setSelectedFix(fixId);
      setCustomCommand(fix.command);
      setTaskType(fix.type);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!deviceId.trim()) {
      alert("Please enter a device ID");
      return;
    }

    const command = customCommand.trim();
    if (!command) {
      alert("Please enter a command or select a common fix");
      return;
    }

    // Show confirmation dialog first
    setShowConfirmation(true);
  };

  const handleConfirmExecution = async () => {
    setShowConfirmation(false);
    setLoading(true);

    try {
      // Get current user to send with request
      const currentUser = getUser();

      const response = await fetch("/api/agent/create-task", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          deviceId: deviceId.trim(),
          taskType,
          command: customCommand.trim(),
          ticketId: ticketId || null,
          ticketSource: ticketSource || "glpi",
          requiresUserConfirmation,
          user: currentUser, // Pass user info for authentication
        }),
      });

      const data = await response.json();

      if (data.success) {
        setTask(data.task);
        // Poll for task updates
        pollTaskStatus(data.task.id);
      } else {
        alert(`Error: ${data.error}`);
        setLoading(false);
      }
    } catch (error) {
      console.error("Error creating task:", error);
      alert(`Error: ${error.message}`);
      setLoading(false);
    }
  };

  const pollTaskStatus = async (taskId) => {
    const maxAttempts = 120; // Poll for up to 2 minutes
    let attempts = 0;

    const poll = async () => {
      try {
        // Method 1: Try to get task directly by ID (most reliable for completed tasks)
        try {
          const directResponse = await fetch(`/api/agent/tasks/${taskId}`);
          if (directResponse.ok) {
            const directData = await directResponse.json();

            if (directData.success && directData.task) {
              setTask(directData.task);

              if (
                directData.task.status === "completed" ||
                directData.task.status === "failed" ||
                directData.task.status === "cancelled"
              ) {
                setLoading(false);
                return;
              }
            }
          }
        } catch (e) {
          // Direct fetch failed, try other methods
          console.log("Direct task fetch failed, trying alternatives...");
        }

        // Method 2: Try to get from device pending tasks (for in-progress tasks)
        try {
          const response = await fetch(
            `/api/agent/tasks?deviceId=${encodeURIComponent(deviceId)}`
          );
          const data = await response.json();

          if (data.success && data.tasks) {
            const currentTask = data.tasks.find((t) => t.id === taskId);
            if (currentTask) {
              setTask(currentTask);

              if (
                currentTask.status === "completed" ||
                currentTask.status === "failed" ||
                currentTask.status === "cancelled"
              ) {
                setLoading(false);
                return;
              }
            }
          }
        } catch (e) {
          // Device tasks fetch failed
        }

        attempts++;
        if (attempts < maxAttempts) {
          setTimeout(poll, 2000); // Poll every 2 seconds
        } else {
          setLoading(false);
          // Final attempt to get task status by ID
          try {
            const finalResponse = await fetch(`/api/agent/tasks/${taskId}`);
            if (finalResponse.ok) {
              const finalData = await finalResponse.json();
              if (finalData.success && finalData.task) {
                setTask(finalData.task);
              }
            }
          } catch (e) {
            // Ignore
          }
        }
      } catch (error) {
        console.error("Error polling task status:", error);
        attempts++;
        if (attempts < maxAttempts) {
          setTimeout(poll, 2000);
        } else {
          setLoading(false);
        }
      }
    };

    poll();
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between">
          <h2 className="text-xl font-semibold text-gray-900">
            Run Agent Task
          </h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {/* Device Selection */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Device ID *
            </label>
            <div className="flex gap-2">
              <Input
                type="text"
                value={deviceId}
                onChange={(e) => setDeviceId(e.target.value)}
                placeholder="e.g., PC-NAME, DESKTOP-ABC123"
                required
                className="flex-1"
              />
              {devices.length > 0 && (
                <Select value={deviceId} onValueChange={setDeviceId}>
                  <SelectTrigger className="w-48">
                    <SelectValue placeholder="Select device" />
                  </SelectTrigger>
                  <SelectContent>
                    {devices.map((device) => (
                      <SelectItem
                        key={device.device_id}
                        value={device.device_id}
                      >
                        {device.device_name || device.device_id} (
                        {device.status})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            </div>
            {loadingDevices && (
              <p className="text-xs text-gray-500 mt-1">Loading devices...</p>
            )}
            {devices.length === 0 && !loadingDevices && (
              <p className="text-xs text-gray-500 mt-1">
                No devices found. Make sure the agent is running on the target
                device.
              </p>
            )}
          </div>

          {/* Common Fixes */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Common Fixes (Quick Select)
            </label>
            <div className="grid grid-cols-2 gap-2">
              {COMMON_FIXES.map((fix) => (
                <button
                  key={fix.id}
                  type="button"
                  onClick={() => handleFixSelect(fix.id)}
                  className={`p-3 text-left border rounded-lg transition-colors ${
                    selectedFix === fix.id
                      ? "border-blue-500 bg-blue-50"
                      : "border-gray-200 hover:border-gray-300"
                  }`}
                >
                  <div className="font-medium text-sm text-gray-900">
                    {fix.name}
                  </div>
                  <div className="text-xs text-gray-500 mt-1">
                    {fix.description}
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Custom Command */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Command / Script *
            </label>
            <div className="flex gap-2 mb-2">
              <Select value={taskType} onValueChange={setTaskType}>
                <SelectTrigger className="w-40">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="powershell">PowerShell</SelectItem>
                  <SelectItem value="cmd">CMD</SelectItem>
                  <SelectItem value="script">Script File</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <textarea
              value={customCommand}
              onChange={(e) => setCustomCommand(e.target.value)}
              placeholder="Enter command or script path..."
              required
              rows={6}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono text-sm"
            />
          </div>

          {/* Task Status */}
          {task && (
            <div className="border border-gray-200 rounded-lg p-4 bg-gray-50">
              <div className="flex items-center gap-2 mb-2">
                {task.status === "pending" && (
                  <>
                    <Clock className="w-4 h-4 text-yellow-500" />
                    <span className="text-sm font-medium text-yellow-700">
                      Pending
                    </span>
                  </>
                )}
                {task.status === "awaiting_confirmation" && (
                  <>
                    <Clock className="w-4 h-4 text-orange-500" />
                    <span className="text-sm font-medium text-orange-700">
                      Awaiting User Confirmation
                    </span>
                  </>
                )}
                {task.status === "running" && (
                  <>
                    <Loader2 className="w-4 h-4 text-blue-500 animate-spin" />
                    <span className="text-sm font-medium text-blue-700">
                      Running...
                    </span>
                  </>
                )}
                {task.status === "completed" && (
                  <>
                    <CheckCircle2 className="w-4 h-4 text-green-500" />
                    <span className="text-sm font-medium text-green-700">
                      Completed
                    </span>
                  </>
                )}
                {task.status === "failed" && (
                  <>
                    <XCircle className="w-4 h-4 text-red-500" />
                    <span className="text-sm font-medium text-red-700">
                      Failed
                    </span>
                  </>
                )}
              </div>

              {task.result_output && (
                <div className="mt-3">
                  <div className="flex items-center gap-2 mb-1">
                    <Terminal className="w-4 h-4 text-gray-500" />
                    <span className="text-xs font-medium text-gray-700">
                      Output:
                    </span>
                  </div>
                  <pre className="text-xs bg-white border border-gray-200 rounded p-2 max-h-40 overflow-y-auto font-mono">
                    {task.result_output}
                  </pre>
                </div>
              )}

              {task.result_error && (
                <div className="mt-3">
                  <div className="flex items-center gap-2 mb-1">
                    <XCircle className="w-4 h-4 text-red-500" />
                    <span className="text-xs font-medium text-red-700">
                      Error:
                    </span>
                  </div>
                  <pre className="text-xs bg-red-50 border border-red-200 rounded p-2 max-h-40 overflow-y-auto font-mono text-red-700">
                    {task.result_error}
                  </pre>
                </div>
              )}

              {task.execution_time_ms && (
                <p className="text-xs text-gray-500 mt-2">
                  Execution time: {task.execution_time_ms}ms
                </p>
              )}
            </div>
          )}

          {/* User Confirmation Option */}
          <div className="flex items-center gap-2 p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
            <input
              type="checkbox"
              id="requireUserConfirmation"
              checked={requiresUserConfirmation}
              onChange={(e) => setRequiresUserConfirmation(e.target.checked)}
              className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
            />
            <label
              htmlFor="requireUserConfirmation"
              className="text-sm text-gray-700 cursor-pointer"
            >
              Require user confirmation on target device before execution
            </label>
          </div>

          {/* Actions */}
          <div className="flex gap-3 justify-end pt-4 border-t border-gray-200">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={loading}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Running...
                </>
              ) : (
                <>
                  <Play className="w-4 h-4 mr-2" />
                  Run Task
                </>
              )}
            </Button>
          </div>
        </form>

        {/* Confirmation Dialog */}
        {showConfirmation && (
          <div
            className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4"
            style={{ zIndex: 60 }}
          >
            <div className="bg-white rounded-lg shadow-xl max-w-lg w-full">
              <div className="p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">
                  Confirm Command Execution
                </h3>
                <div className="space-y-4">
                  <div>
                    <p className="text-sm font-medium text-gray-700 mb-2">
                      Device:
                    </p>
                    <p className="text-sm text-gray-900 bg-gray-50 p-2 rounded">
                      {deviceId}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-700 mb-2">
                      Command Type:
                    </p>
                    <p className="text-sm text-gray-900 bg-gray-50 p-2 rounded capitalize">
                      {taskType}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-700 mb-2">
                      Command to Execute:
                    </p>
                    <pre className="text-xs bg-gray-900 text-green-400 p-3 rounded overflow-x-auto max-h-40 overflow-y-auto font-mono">
                      {customCommand}
                    </pre>
                  </div>
                  {requiresUserConfirmation && (
                    <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg">
                      <p className="text-sm text-blue-800">
                        ⚠️ The user on the target device will be prompted to
                        approve this command before it executes.
                      </p>
                    </div>
                  )}
                </div>
                <div className="flex gap-3 justify-end mt-6 pt-4 border-t border-gray-200">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setShowConfirmation(false)}
                    disabled={loading}
                  >
                    Cancel
                  </Button>
                  <Button
                    type="button"
                    onClick={handleConfirmExecution}
                    disabled={loading}
                    className="bg-blue-600 hover:bg-blue-700"
                  >
                    {loading ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        Creating...
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="w-4 h-4 mr-2" />
                        Confirm & Execute
                      </>
                    )}
                  </Button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
