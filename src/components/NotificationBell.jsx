"use client";

import { useState, useEffect, useRef } from "react";
import { Bell } from "lucide-react";
import { supabase } from "@/lib/supabaseClient";
import { motion, AnimatePresence } from "framer-motion";

export default function NotificationBell() {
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

      // First get alerts - try with is_read filter, fallback to all if column doesn't exist
      let alertsData = [];

      // Try query with is_read filter first
      const { data: dataWithRead, error: errorWithRead } = await supabase
        .from("sla_alerts")
        .select("*")
        .eq("alert_type", "breached")
        .eq("is_read", false)
        .order("sent_at", { ascending: false })
        .limit(50);

      if (errorWithRead) {
        // If error is about missing column, try without is_read filter
        const errorMessage = errorWithRead.message || "";
        const errorCode = errorWithRead.code || "";

        if (errorMessage.includes("column") || errorCode === "42703") {
          console.warn("is_read column not found, fetching all breach alerts");
          const { data: allData, error: allError } = await supabase
            .from("sla_alerts")
            .select("*")
            .eq("alert_type", "breached")
            .order("sent_at", { ascending: false })
            .limit(50);

          if (allError) {
            console.error("Error fetching all alerts:", allError);
            throw allError;
          }
          alertsData = allData || [];
        } else {
          console.error(
            "Error fetching alerts with is_read filter:",
            errorWithRead
          );
          throw errorWithRead;
        }
      } else {
        alertsData = dataWithRead || [];
      }

      // Then get ticket details for each alert
      const ticketIds = [
        ...new Set(alertsData.map((a) => a.ticket_id).filter(Boolean)),
      ];
      let ticketsMap = {};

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

      // Combine alerts with ticket data
      const data = alertsData.map((alert) => ({
        ...alert,
        ticket: ticketsMap[alert.ticket_id] || null,
      }));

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

    // Subscribe to new alerts
    const subscription = supabase
      .channel("sla_alerts_changes")
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "sla_alerts",
          filter: "alert_type=eq.breached",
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

  const formatTime = (timestamp) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diffMs = now - date;
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return "Just now";
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return date.toLocaleDateString();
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
                SLA Breach Alerts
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
                  <p className="text-sm">No breach alerts</p>
                  <p className="text-xs text-gray-400 mt-1">
                    You're all caught up!
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-gray-100">
                  {alerts.map((alert) => {
                    const ticket = alert.ticket || {};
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
                            <div className="w-2 h-2 bg-red-500 rounded-full"></div>
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between mb-1">
                              <span className="text-xs font-semibold text-red-600 uppercase tracking-wide">
                                {alert.alert_category} Breach
                              </span>
                              <span className="text-xs text-gray-400">
                                {formatTime(alert.sent_at)}
                              </span>
                            </div>
                            <p className="text-sm font-medium text-gray-900 mb-1">
                              Ticket #{ticket.id || alert.ticket_id}
                            </p>
                            <p className="text-sm text-gray-600 line-clamp-2">
                              {ticket.name || "Unknown ticket"}
                            </p>
                            <p className="text-xs text-gray-500 mt-1 line-clamp-1">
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
