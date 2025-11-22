// app/(employee)/layout.js
"use client";

import Header from "@/components/Header";
import RouteGuard from "@/components/authentication/RouteGuard";

export default function EmployeeLayout({ children }) {
  return (
    <RouteGuard allowedRoles={["employee", "support employee"]}>
      {/* Root container must be full width + full height */}
      <div className="flex flex-col min-h-screen w-full overflow-x-hidden bg-gradient-to-br from-slate-50 via-blue-50/30 to-indigo-50/20">
        {/* Fixed Header */}
        <div className="max-w-full z-50">
          <Header />
        </div>

        {/* Scrollable content under header */}
        <main className="flex-1 w-full pt-[72px] pb-4 sm:pb-6 px-2 sm:px-4">
          {children}
        </main>
      </div>
    </RouteGuard>
  );
}
