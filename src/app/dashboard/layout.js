// app/dashboard/layout.js
"use client";

import RouteGuard from "@/components/authentication/RouteGuard";

export default function DashboardLayout({ children }) {
  return (
    <RouteGuard allowedRoles={["admin"]}>
      {children}
    </RouteGuard>
  );
}
