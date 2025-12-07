"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";

const getStatusColor = (status) => {
  switch (status) {
    case "met":
      return "bg-green-500";
    case "breached":
      return "bg-red-500";
    case "pending":
      return "bg-blue-500";
    default:
      return "bg-gray-500";
  }
};

const getStatusBadge = (status) => {
  switch (status) {
    case "met":
      return "bg-green-100 text-green-700 border border-green-200";
    case "breached":
      return "bg-red-100 text-red-700 border border-red-200";
    case "pending":
      return "bg-blue-100 text-blue-700 border border-blue-200";
    default:
      return "bg-gray-100 text-gray-700 border border-gray-200";
  }
};

const getAlertColor = (alertType) => {
  switch (alertType) {
    case "warning":
      return "bg-yellow-100 text-yellow-800 border border-yellow-300";
    case "critical":
      return "bg-orange-100 text-orange-800 border border-orange-300";
    case "breached":
      return "bg-red-100 text-red-800 border border-red-300";
    default:
      return "bg-gray-100 text-gray-800 border border-gray-300";
  }
};

const formatTime = (minutes) => {
  if (minutes === null || minutes === undefined) return "N/A";
  if (minutes < 60) return `${Math.round(minutes)}m`;
  const hours = Math.floor(minutes / 60);
  const mins = Math.round(minutes % 60);
  return `${hours}h ${mins}m`;
};

const formatDate = (dateString) => {
  if (!dateString) return "N/A";
  try {
    const date = new Date(dateString);
    return date.toLocaleString("en-US", {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return dateString;
  }
};

const ProgressBar = ({ remaining, total, status, label }) => {
  const percentage = total > 0 ? (remaining / total) * 100 : 0;
  const isLow = percentage <= 20;
  const isCritical = percentage <= 10;

  return (
    <div className="space-y-2">
      <div className="flex justify-between items-center text-sm">
        <span className="font-medium text-muted-foreground">{label}</span>
        <span
          className={`font-semibold ${isCritical
            ? "text-red-600"
            : isLow
              ? "text-orange-600"
              : "text-foreground"
            }`}
        >
          {formatTime(remaining)}
        </span>
      </div>
      <div className="w-full bg-gray-200 rounded-full h-2.5 overflow-hidden">
        <motion.div
          className={`h-full ${getStatusColor(status)}`}
          initial={{ width: 0 }}
          animate={{ width: `${Math.max(0, Math.min(100, percentage))}%` }}
          transition={{ duration: 0.5, ease: "easeOut" }}
          style={{
            backgroundColor:
              status === "breached"
                ? "#ef4444"
                : isCritical
                  ? "#f97316"
                  : isLow
                    ? "#f59e0b"
                    : status === "met"
                      ? "#10b981"
                      : "#3b82f6",
          }}
        />
      </div>
      {status === "pending" && (
        <div className="text-xs text-muted-foreground">
          {percentage > 0
            ? `${percentage.toFixed(1)}% time remaining`
            : "Deadline passed"}
        </div>
      )}
    </div>
  );
};

export default function SlaStatusCard({ ticketId }) {
  const [slaData, setSlaData] = useState(null);
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!ticketId) return;

    const fetchSlaStatus = async () => {
      try {
        setLoading(true);
        const response = await fetch(`/api/sla/process?ticket_id=${ticketId}`);
        const data = await response.json();

        if (data.success) {
          setSlaData(data.status);
          setAlerts(data.alerts || []);
        } else {
          setError(data.error || "Failed to fetch SLA status");
        }
      } catch (err) {
        console.error("Error fetching SLA status:", err);
        setError("Failed to load SLA information");
      } finally {
        setLoading(false);
      }
    };

    fetchSlaStatus();
    // Refresh every 30 seconds
    const interval = setInterval(fetchSlaStatus, 30000);
    return () => clearInterval(interval);
  }, [ticketId]);

  const slaDef = slaData?.sla_definitions || {};
  const resolutionTotal = slaDef.resolution_time || 480;

  // Maintain consistent container size - fixed height responsive to parent, scrollable content
  return (
    <div className="bg-card border rounded-lg h-full flex flex-col overflow-hidden">
      <div className="flex-1 overflow-y-auto p-4 space-y-4 min-h-0">
        {loading ? (
          // Loading state - maintains size, only content is muted
          <div className="space-y-4 opacity-50">
          <div className="animate-pulse space-y-4">
            <div className="flex items-center justify-between">
              <div className="h-4 bg-gray-200 rounded w-1/3"></div>
              <div className="h-6 bg-gray-200 rounded w-20"></div>
            </div>
            <div className="space-y-2">
              <div className="h-3 bg-gray-200 rounded w-full"></div>
              <div className="h-2.5 bg-gray-200 rounded-full w-full"></div>
            </div>
            <div className="h-3 bg-gray-200 rounded w-2/3"></div>
            <div className="border-t border-border pt-3">
              <div className="grid grid-cols-2 gap-2">
                <div className="h-3 bg-gray-200 rounded"></div>
                <div className="h-3 bg-gray-200 rounded"></div>
              </div>
            </div>
          </div>
        </div>
      ) : error || !slaData ? (
        // Error state
        <div className="flex items-center justify-center h-full">
          <p className="text-sm text-muted-foreground text-center">
            {error || "No SLA tracking available for this ticket"}
          </p>
        </div>
      ) : (
        // Loaded state
        <>
          {/* SLA Definition Name */}
          {/* {slaDef.name && (
            <div className="flex items-center justify-between pb-3 border-b border-border">
              <h4 className="font-semibold text-foreground text-sm">
                SLA Definition
              </h4>
              <span className="text-xs text-muted-foreground bg-muted px-2 py-1 rounded border border-border">
                {slaDef.name}
              </span>
            </div>
          )} */}

          {/* Resolution SLA */}
          <div>
            <h4 className="font-semibold text-foreground text-sm mb-2">
              Resolution Time
            </h4>
            <div className="space-y-3">
              <div className="flex items-center justify-between py-1.5">
                <span className="text-sm text-muted-foreground">Status</span>
                <span
                  className={`text-xs px-2 py-1 rounded font-semibold ${getStatusBadge(
                    slaData.resolution_status
                  )}`}
                >
                  {slaData.resolution_status?.toUpperCase() || "PENDING"}
                </span>
              </div>
              <ProgressBar
                remaining={slaData.time_remaining_resolution || 0}
                total={resolutionTotal}
                status={slaData.resolution_status}
                label="Time Remaining"
              />
              <div className="flex justify-between items-center py-1.5 border-t border-border">
                <span className="text-sm text-muted-foreground">Deadline</span>
                <span className="text-sm font-medium text-foreground">
                  {formatDate(slaData.resolution_deadline)}
                </span>
              </div>
              {slaData.resolved_at && (
                <div className="flex justify-between items-center py-1.5 border-t border-border">
                  <span className="text-sm text-muted-foreground">
                    Resolved At
                  </span>
                  <span className="text-sm font-medium text-green-600">
                    ✓ {formatDate(slaData.resolved_at)}
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Time Statistics */}
          <div className="border-t border-border pt-3">
            <h4 className="font-semibold text-foreground text-sm mb-2">
              Time Statistics
            </h4>
            <div className="space-y-1">
              <div className="flex justify-between items-center py-1.5">
                <span className="text-sm text-muted-foreground">
                  Time Elapsed
                </span>
                <span className="text-sm font-medium text-foreground">
                  {formatTime(slaData.time_elapsed)}
                </span>
              </div>
              <div className="flex justify-between items-center py-1.5 border-t border-border">
                <span className="text-sm text-muted-foreground">
                  Business Hours
                </span>
                <span className="text-sm font-medium text-foreground">
                  {formatTime(slaData.business_time_elapsed)}
                </span>
              </div>
            </div>
          </div>

          {/* Alerts */}
          {alerts.filter((alert) => alert.alert_category !== "response")
            .length > 0 && (
              <div className="border-t border-border pt-3">
                <h4 className="font-semibold text-foreground text-sm mb-2">
                  Recent Alerts
                </h4>
                <div className="space-y-2 max-h-32 overflow-y-auto">
                  {alerts
                    .filter((alert) => alert.alert_category !== "response")
                    .slice(0, 3)
                    .map((alert) => (
                      <div
                        key={alert.id}
                        className={`text-xs px-3 py-2 rounded ${getAlertColor(
                          alert.alert_type
                        )}`}
                      >
                        <div className="font-medium">{alert.message}</div>
                        <div className="text-xs opacity-75 mt-1">
                          {formatDate(alert.sent_at)}
                        </div>
                      </div>
                    ))}
                </div>
              </div>
            )}
        </>
      )}
      </div>
    </div>
  );
}
