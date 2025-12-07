"use client";

import { useState, useEffect } from "react";
import { X, Monitor, Copy, CheckCircle2 } from "lucide-react";
import { supabase } from "@/lib/supabaseClient";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "./ui/button";

/**
 * RemoteSupportNotification Component
 * Shows a notification banner when a remote support code is assigned to the employee's ticket
 */
export default function RemoteSupportNotification({ userId, onDismiss }) {
  const [notification, setNotification] = useState(null);
  const [copied, setCopied] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!userId || !supabase) return;

    const fetchNotification = async () => {
      try {
        setLoading(true);

        // First, get all tickets for this user (both GLPI and SAP)
        const { data: glpiTickets } = await supabase
          .from("ticket_details")
          .select("id")
          .eq("_users_requester_id", userId);

        const { data: sapTickets } = await supabase
          .from("solman_tickets")
          .select("id")
          .eq(
            "requester_email",
            (
              await supabase
                .from("users")
                .select("email")
                .eq("user_id", userId)
                .single()
            ).data?.email || ""
          );

        const userTicketIds = [
          ...(glpiTickets?.map((t) => ({ id: t.id, type: "glpi" })) || []),
          ...(sapTickets?.map((t) => ({ id: t.id, type: "sap" })) || []),
        ];

        if (userTicketIds.length === 0) {
          setLoading(false);
          return;
        }

        // Fetch recent remote support code notifications for this user's tickets
        // Look for system messages with remote_support_notification_sent type
        let conversations = [];

        for (const ticket of userTicketIds) {
          const { data, error } = await supabase
            .from("ticket_conversations")
            .select(
              `
              id,
              ticket_id,
              ticket_type,
              message,
              metadata,
              created_at
            `
            )
            .eq("ticket_id", ticket.id)
            .eq("ticket_type", ticket.type)
            .eq("message_type", "system")
            .contains("metadata", { type: "remote_support_notification_sent" })
            .order("created_at", { ascending: false })
            .limit(1);

          if (!error && data && data.length > 0) {
            conversations.push(...data);
          }
        }

        // Sort by created_at and get the most recent
        conversations.sort(
          (a, b) => new Date(b.created_at) - new Date(a.created_at)
        );
        const latest = conversations[0];

        // Check if there's a recent notification (within last 7 days)
        if (latest) {
          const notificationDate = new Date(latest.created_at);
          const sevenDaysAgo = new Date();
          sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

          // Check if notification was dismissed (stored in localStorage)
          const dismissedKey = `remote_support_notification_${latest.id}`;
          const isDismissed = localStorage.getItem(dismissedKey) === "true";

          if (notificationDate >= sevenDaysAgo && !isDismissed) {
            // Fetch ticket details to get the title
            let ticketTitle = `Ticket #${latest.ticket_id}`;
            if (latest.ticket_type === "glpi") {
              const { data: ticket } = await supabase
                .from("ticket_details")
                .select("name")
                .eq("id", latest.ticket_id)
                .single();
              ticketTitle = ticket?.name || ticketTitle;
            } else if (latest.ticket_type === "sap") {
              const { data: ticket } = await supabase
                .from("solman_tickets")
                .select("title")
                .eq("id", latest.ticket_id)
                .single();
              ticketTitle = ticket?.title || ticketTitle;
            }

            const installationCode = latest.metadata?.installation_code || "";

            setNotification({
              id: latest.id,
              ticketId: latest.ticket_id,
              ticketSource: latest.ticket_type,
              ticketTitle,
              installationCode,
              createdAt: latest.created_at,
            });
          }
        }
      } catch (error) {
        console.error("Error in fetchNotification:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchNotification();

    // Subscribe to new notifications
    const subscription = supabase
      .channel("remote_support_notifications")
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "ticket_conversations",
          filter: `message_type=eq.system`,
        },
        (payload) => {
          const metadata = payload.new?.metadata || {};
          if (
            metadata.type === "remote_support_notification_sent" &&
            metadata.notification_type === "remote_support_code"
          ) {
            fetchNotification();
          }
        }
      )
      .subscribe();

    return () => {
      subscription.unsubscribe();
    };
  }, [userId]);

  const handleDismiss = () => {
    if (notification) {
      const dismissedKey = `remote_support_notification_${notification.id}`;
      localStorage.setItem(dismissedKey, "true");
      setNotification(null);
      if (onDismiss) {
        onDismiss();
      }
    }
  };

  const handleCopyCode = async () => {
    if (!notification?.installationCode) return;

    try {
      await navigator.clipboard.writeText(notification.installationCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error("Failed to copy code:", err);
    }
  };

  if (loading || !notification) {
    return null;
  }

  return (
    <AnimatePresence>
      {notification && (
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -20 }}
          className="mb-4 bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200 rounded-xl p-4 shadow-lg"
        >
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-start gap-3 flex-1">
              <div className="mt-1">
                <Monitor className="w-5 h-5 text-blue-600" />
              </div>
              <div className="flex-1">
                <h3 className="font-semibold text-gray-900 mb-1">
                  Remote Support Code Available
                </h3>
                <p className="text-sm text-gray-700 mb-2">
                  A remote support installation code has been provided for your
                  ticket:{" "}
                  <span className="font-medium">
                    {notification.ticketTitle}
                  </span>
                </p>
                <div className="flex items-center gap-2 mb-2">
                  <span className="text-xs text-gray-600">
                    Installation Code:
                  </span>
                  <code className="px-2 py-1 bg-white border border-blue-200 rounded text-sm font-mono text-blue-700">
                    {notification.installationCode}
                  </code>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleCopyCode}
                    className="h-7 text-xs"
                  >
                    {copied ? (
                      <>
                        <CheckCircle2 className="w-3 h-3 mr-1" />
                        Copied!
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3 mr-1" />
                        Copy
                      </>
                    )}
                  </Button>
                </div>
                <p className="text-xs text-gray-600">
                  Install DWAgent and enter this code to enable remote support.
                </p>
              </div>
            </div>
            <button
              onClick={handleDismiss}
              className="text-gray-400 hover:text-gray-600 transition-colors"
              aria-label="Dismiss notification"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
