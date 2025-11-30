"use client";

import RouteGuard from "@/components/authentication/RouteGuard";
import { EmployeeSidebar } from "@/components/EmployeeSidebar";
import { SiteHeader } from "@/components/site-header";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";

export default function ChatLayout({ children }) {
  // Chat uses employee dashboard sidebar
  return (
    <RouteGuard allowedRoles={["admin", "employee", "support employee"]}>
      <SidebarProvider
        style={{
          "--sidebar-width": "calc(var(--spacing) * 72)",
          "--header-height": "calc(var(--spacing) * 12)",
        }}
      >
        <EmployeeSidebar variant="inset" />
        <SidebarInset>
          <SiteHeader />
          <div className="flex flex-1 flex-col overflow-hidden" style={{ minHeight: 0 }}>
            <div className="@container/main flex flex-1 flex-col overflow-hidden" style={{ minHeight: 0 }}>
        {children}
      </div>
          </div>
        </SidebarInset>
      </SidebarProvider>
    </RouteGuard>
  );
}
