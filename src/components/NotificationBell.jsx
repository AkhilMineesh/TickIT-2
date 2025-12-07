"use client";

import { useState, useEffect, useRef } from "react";
import { Bell } from "lucide-react";
import { supabase } from "@/lib/supabaseClient";
import { motion, AnimatePresence } from "framer-motion";
import {
  buildAlertQuery,
  isColumnError,
  isEmptyError,
} from "@/utils/alertHelpers";

/**
 * NotificationBell component
 * @param {string|null} userId - User ID to filter alerts. null = show admin alerts (assigned_user_id IS NULL)
 */
export default function NotificationBell({ userId = null }) {
  const [alertCount, setAlertCount] = useState(0);
  const [alerts, setAlerts] = useState([]);
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const dropdownRef = useRef(null);

  // Fetch unread breach alerts
  const fetchAlerts = async () => {
    try {
      setLoading(true);

      if (!supabase) {
        console.warn("Supabase client not available");
        setAlerts([]);
        setAlertCount(0);
        return;
      }

      // Fetch unread alerts: both SLA breach alerts and installation code alerts
      let alertsData = [];

      // Build queries using helper function
      // For breach alerts, exclude response category (disabled)
      const breachQuery = buildAlertQuery(
        supabase,
        "breached",
        null,
        userId,
        "response" // Exclude response alerts
      );

      const installationCodeQuery = buildAlertQuery(
        supabase,
        "installation_code",
        "remote_support",
        userId
      );

      // Fetch both types of alerts
      const [breachResult, installationCodeResult] = await Promise.all([
        breachQuery,
        installationCodeQuery,
      ]);

      const { data: breachData, error: errorWithRead } = breachResult;
      const { data: installationCodeData, error: installationCodeError } =
        installationCodeResult;

      // Handle errors and combine results
      if (errorWithRead) {
        const columnErr = isColumnError(errorWithRead);
        const emptyErr = isEmptyError(errorWithRead);

        // If error is about missing column or empty, try fallback query
        if (columnErr || emptyErr) {
          if (columnErr) {
            console.warn(
              "is_read column not found, fetching all breach alerts"
            );
          }

          // Build fallback query without is_read filter
          let fallbackQuery = supabase
            .from("sla_alerts")
            .select("*")
            .eq("alert_type", "breached")
            .neq("alert_category", "response");

          if (userId !== null) {
            fallbackQuery = fallbackQuery.eq("assigned_user_id", userId);
          } else {
            fallbackQuery = fallbackQuery.is("assigned_user_id", null);
          }

          const { data: allData, error: allError } = await fallbackQuery
            .order("sent_at", { ascending: false })
            .limit(50);

          if (allError && (allError.message || allError.code)) {
            console.error("Error fetching all alerts:", allError);
          }
          alertsData = allData || [];
        } else {
          // Log meaningful errors
          if (errorWithRead.message || errorWithRead.code) {
            console.error("Error fetching alerts:", errorWithRead);
          }
          alertsData = [];
        }
      } else {
        alertsData = breachData || [];
      }

      // Add installation code alerts (handle errors gracefully)
      if (installationCodeError) {
        console.warn(
          "Error fetching installation code alerts:",
          installationCodeError
        );
      } else if (installationCodeData && installationCodeData.length > 0) {
        alertsData = [...alertsData, ...installationCodeData];
      }

      // Get ticket details and SLA tracking (for breach deadlines)
      const ticketIds = [
        ...new Set(alertsData.map((a) => a.ticket_id).filter(Boolean)),
      ];
      const trackingIds = [
        ...new Set(alertsData.map((a) => a.sla_tracking_id).filter(Boolean)),
      ];

      let ticketsMap = {};
      let trackingMap = {};

      // Fetch ticket details
      if (ticketIds.length > 0) {
        const { data: ticketsData, error: ticketsError } = await supabase
          .from("ticket_details")
          .select("id, name, status_label")
          .in("id", ticketIds);

        if (ticketsError) {
          console.warn("Error fetching ticket details:", ticketsError);
        } else if (ticketsData) {
          ticketsMap = ticketsData.reduce((acc, ticket) => {
            acc[ticket.id] = ticket;
            return acc;
          }, {});
        }
      }

      // Fetch SLA tracking to get actual breach deadlines
      if (trackingIds.length > 0) {
        const { data: trackingData, error: trackingError } = await supabase
          .from("sla_tracking")
          .select("id, response_deadline, resolution_deadline")
          .in("id", trackingIds);

        if (trackingError) {
          console.warn("Error fetching SLA tracking:", trackingError);
        } else if (trackingData) {
          trackingMap = trackingData.reduce((acc, tracking) => {
            acc[tracking.id] = tracking;
            return acc;
          }, {});
        }
      }

      // Filter out any response alerts (safety check in case some exist in DB)
      alertsData = alertsData.filter(
        (alert) => alert.alert_category !== "response"
      );

      // Combine alerts with ticket data
      // Parse metadata if it's a string (Supabase JSONB might return as string)
      const data = alertsData.map((alert) => {
        let metadata = alert.metadata;
        // If metadata is a string, parse it
        if (typeof metadata === "string") {
          try {
            metadata = JSON.parse(metadata);
          } catch (e) {
            console.warn("Failed to parse metadata:", e);
            metadata = {};
          }
        }
        // If metadata is null/undefined, set to empty object
        if (!metadata) {
          metadata = {};
        }

        // If breach time is not in metadata, try to get it from SLA tracking
        // This handles old alerts that don't have breached_at in metadata
        if (!metadata.breached_at && alert.sla_tracking_id) {
          const tracking = trackingMap[alert.sla_tracking_id];
          if (tracking) {
            // Use the appropriate deadline based on alert category
            if (
              alert.alert_category === "response" &&
              tracking.response_deadline
            ) {
              metadata.breached_at = tracking.response_deadline;
            } else if (
              alert.alert_category === "resolution" &&
              tracking.resolution_deadline
            ) {
              metadata.breached_at = tracking.resolution_deadline;
            }
          }
        }

        return {
          ...alert,
          metadata: metadata,
          ticket: ticketsMap[alert.ticket_id] || null,
        };
      });

      setAlerts(data);
      setAlertCount(data.length);
    } catch (err) {
      console.error("Error fetching alerts:", err);
      // Set empty state on error
      setAlerts([]);
      setAlertCount(0);
    } finally {
      setLoading(false);
    }
  };

  // Mark alert as read
  const markAsRead = async (alertId) => {
    try {
      if (!supabase) return;

      const { error } = await supabase
        .from("sla_alerts")
        .update({ is_read: true })
        .eq("id", alertId);

      if (error) {
        // If is_read column doesn't exist, just remove from UI
        if (error.message?.includes("column") || error.code === "42703") {
          console.warn("is_read column not found, removing from UI only");
        } else {
          throw error;
        }
      }

      // Update local state
      setAlerts((prev) => prev.filter((alert) => alert.id !== alertId));
      setAlertCount((prev) => Math.max(0, prev - 1));
    } catch (error) {
      console.error("Error marking alert as read:", error);
      // Still remove from UI even if DB update fails
      setAlerts((prev) => prev.filter((alert) => alert.id !== alertId));
      setAlertCount((prev) => Math.max(0, prev - 1));
    }
  };

  // Mark all as read
  const markAllAsRead = async () => {
    try {
      if (!supabase) return;

      const alertIds = alerts.map((a) => a.id);
      if (alertIds.length === 0) return;

      const { error } = await supabase
        .from("sla_alerts")
        .update({ is_read: true })
        .in("id", alertIds);

      if (error) {
        // If is_read column doesn't exist, just clear UI
        if (error.message?.includes("column") || error.code === "42703") {
          console.warn("is_read column not found, clearing UI only");
        } else {
          throw error;
        }
      }

      // Clear alerts and count - new breaches will appear via real-time subscription
      setAlerts([]);
      setAlertCount(0);
    } catch (error) {
      console.error("Error marking all alerts as read:", error);
      // Still clear UI even if DB update fails
      setAlerts([]);
      setAlertCount(0);
    }
  };

  // Initial fetch and setup real-time subscription
  useEffect(() => {
    fetchAlerts();

    // Subscribe to new alerts (both breach and installation code alerts)
    const subscription = supabase
      .channel("sla_alerts_changes")
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "sla_alerts",
          filter:
            userId !== null
              ? `assigned_user_id=eq.${userId}`
              : "assigned_user_id=is.null",
        },
        () => {
          fetchAlerts();
        }
      )
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "sla_alerts",
          filter:
            userId !== null
              ? `assigned_user_id=eq.${userId}`
              : "assigned_user_id=is.null",
        },
        () => {
          fetchAlerts();
        }
      )
      .subscribe();

    // Refresh every 30 seconds as backup
    const interval = setInterval(fetchAlerts, 30000);

    return () => {
      subscription.unsubscribe();
      clearInterval(interval);
    };
  }, []);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const formatTime = (timestamp, isBreach = false) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diffMs = now - date;
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    // For breach alerts, show actual dates instead of relative time
    if (isBreach) {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const yesterday = new Date(today);
      yesterday.setDate(yesterday.getDate() - 1);
      const dateOnly = new Date(date);
      dateOnly.setHours(0, 0, 0, 0);

      // Check if it's today
      if (dateOnly.getTime() === today.getTime()) {
        return `Today at ${date.toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        })}`;
      }
      // Check if it's yesterday
      else if (dateOnly.getTime() === yesterday.getTime()) {
        return `Yesterday at ${date.toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        })}`;
      }
      // Check if it's within this week (last 7 days)
      else if (diffDays < 7) {
        const dayName = date.toLocaleDateString([], { weekday: "short" });
        return `${dayName} at ${date.toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        })}`;
      }
      // Older than a week - show full date
      else {
        return date.toLocaleDateString([], {
          month: "short",
          day: "numeric",
          year:
            date.getFullYear() !== now.getFullYear() ? "numeric" : undefined,
          hour: "2-digit",
          minute: "2-digit",
        });
      }
    }

    // For non-breach alerts, use relative time
    if (diffMins < 1) return "Just now";
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return date.toLocaleDateString();
  };

  const formatExactTime = (timestamp) => {
    const date = new Date(timestamp);
    return date.toLocaleString([], {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="relative p-2 rounded-lg hover:bg-gray-100 transition-colors"
        aria-label="Notifications"
      >
        <Bell className="w-6 h-6 text-gray-700" />
        {alertCount > 0 && (
          <motion.span
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            className="absolute -top-1 -right-1 bg-red-500 text-white text-xs font-bold rounded-full w-5 h-5 flex items-center justify-center"
          >
            {alertCount > 9 ? "9+" : alertCount}
          </motion.span>
        )}
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: -10, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.95 }}
            transition={{ duration: 0.2 }}
            className="absolute right-0 mt-2 w-96 bg-white rounded-xl shadow-2xl border border-gray-200 z-50 max-h-[600px] flex flex-col"
          >
            {/* Header */}
            <div className="px-4 py-3 border-b border-gray-200 flex items-center justify-between">
              <h3 className="font-semibold text-gray-900">
                Notifications
                {alertCount > 0 && (
                  <span className="ml-2 text-sm text-gray-500">
                    ({alertCount})
                  </span>
                )}
              </h3>
              {alertCount > 0 && (
                <button
                  onClick={markAllAsRead}
                  className="text-sm text-blue-600 hover:text-blue-700 font-medium"
                >
                  Mark all read
                </button>
              )}
            </div>

            {/* Alerts List */}
            <div className="overflow-y-auto flex-1">
              {loading ? (
                <div className="p-8 text-center text-gray-500">
                  Loading alerts...
                </div>
              ) : alerts.length === 0 ? (
                <div className="p-8 text-center text-gray-500">
                  <Bell className="w-12 h-12 mx-auto mb-3 text-gray-300" />
                  <p className="text-sm">No notifications</p>
                  <p className="text-xs text-gray-400 mt-1">
                    You're all caught up!
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-gray-100">
                  {alerts.map((alert) => {
                    const ticket = alert.ticket || {};
                    const isInstallationCode =
                      alert.alert_type === "installation_code";
                    const metadata = alert.metadata || {};

                    return (
                      <motion.div
                        key={alert.id}
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        className="p-4 hover:bg-gray-50 transition-colors cursor-pointer"
                        onClick={() => markAsRead(alert.id)}
                      >
                        <div className="flex items-start gap-3">
                          <div className="flex-shrink-0 mt-1">
                            <div
                              className={`w-2 h-2 rounded-full ${
                                isInstallationCode
                                  ? "bg-blue-500"
                                  : "bg-red-500"
                              }`}
                            ></div>
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between mb-1">
                              <div className="flex items-center gap-2">
                                {isInstallationCode ? (
                                  <>
                                    <span className="text-xs font-semibold text-blue-600 uppercase tracking-wide">
                                      Installation Code
                                    </span>
                                    <span className="text-sm font-medium text-gray-900">
                                      Ticket #{ticket.id || alert.ticket_id}
                                    </span>
                                  </>
                                ) : (
                                  <>
                                    <span className="text-xs font-semibold text-red-600 uppercase tracking-wide">
                                      {alert.alert_category === "response"
                                        ? "Response"
                                        : "Resolution"}{" "}
                                      Breach
                                    </span>
                                    <span className="text-sm font-medium text-gray-900">
                                      Ticket #{ticket.id || alert.ticket_id}
                                    </span>
                                  </>
                                )}
                              </div>
                              <span
                                className="text-xs text-gray-400"
                                title={formatExactTime(
                                  alert.metadata?.breached_at || alert.sent_at
                                )}
                              >
                                {(() => {
                                  if (isInstallationCode) {
                                    return formatTime(alert.sent_at, false);
                                  }
                                  // Get breach time from metadata
                                  const breachTime =
                                    alert.metadata?.breached_at;
                                  if (breachTime) {
                                    return formatTime(breachTime, true); // true = isBreach
                                  }
                                  // Fallback to sent_at if no breach time
                                  return formatTime(alert.sent_at, true);
                                })()}
                              </span>
                            </div>
                            {isInstallationCode &&
                              metadata.installation_code && (
                                <div className="mt-2 p-2 bg-blue-50 rounded border border-blue-200">
                                  <p className="text-xs text-gray-600 mb-1">
                                    Installation Code:
                                  </p>
                                  <code className="text-sm font-mono text-blue-700 font-semibold">
                                    {metadata.installation_code}
                                  </code>
                                </div>
                              )}
                            <p className="text-xs text-gray-600 mt-1 line-clamp-2">
                              {alert.message}
                            </p>
                          </div>
                        </div>
                      </motion.div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Footer */}
            {alerts.length > 0 && (
              <div className="px-4 py-2 border-t border-gray-200 text-center">
                <button
                  onClick={() => setIsOpen(false)}
                  className="text-xs text-gray-500 hover:text-gray-700"
                >
                  Close
                </button>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
