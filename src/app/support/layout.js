// app/support/layout.js
"use client";

import RouteGuard from "@/components/authentication/RouteGuard";

export default function SupportLayout({ children }) {
  return (
    <RouteGuard allowedRoles={["support employee"]}>
      {/* Root container must be full width + full height */}
      <div className="flex flex-col min-h-screen w-full overflow-x-hidden bg-background">
        {/* Content without header */}
        <main className="flex-1 w-full">
          {children}
        </main>
      </div>
    </RouteGuard>
  );
}
