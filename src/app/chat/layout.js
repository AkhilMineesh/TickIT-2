"use client";

import RouteGuard from "@/components/authentication/RouteGuard";
import Header from "@/components/Header";

export default function ChatLayout({ children }) {
  // Chat is accessible to both admin and employee
  return (
    <RouteGuard allowedRoles={["admin", "employee"]}>
      <Header />
      <div className="fixed inset-0 top-16 bottom-0 left-0 right-0">
        {children}
      </div>
    </RouteGuard>
  );
}
