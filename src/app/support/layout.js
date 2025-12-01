// app/support/layout.js
"use client";

import RouteGuard from "@/components/authentication/RouteGuard";
import { SupportSidebar } from "@/components/SupportSidebar";
import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar";

export default function SupportLayout({ children }) {
  return (
    <RouteGuard allowedRoles={["support employee"]}>
      <SidebarProvider
        style={{
          "--sidebar-width": "16rem",
          "--header-height": "calc(var(--spacing) * 12)",
        }}
      >
        <SupportSidebar variant="inset" />
        <SidebarInset>
          <div className="flex flex-1 flex-col overflow-hidden" style={{ minHeight: 0 }}>
            {children}
          </div>
        </SidebarInset>
      </SidebarProvider>
    </RouteGuard>
  );
}
