import RouteGuard from "@/components/authentication/RouteGuard";
import { SupportSidebar } from "@/components/SupportSidebar";
import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar";

export default function KnowledgeBaseLayout({ children }) {
  // Allow all authenticated users to access KB (no role restriction)
  return (
    <RouteGuard allowedRoles={[]}>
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
