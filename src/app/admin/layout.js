// app/admin/layout.js
'use client';

import RouteGuard from '@/components/authentication/RouteGuard';

export default function AdminLayout({ children }) {
  return (
    <RouteGuard allowedRoles={['admin']}>
      <div className="min-h-screen min-w-screen bg-gradient-to-br from-slate-50 via-blue-50/30 to-indigo-50/20">
        {children}
      </div>
    </RouteGuard>
  );
}