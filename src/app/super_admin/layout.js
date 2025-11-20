// app/admin/layout.js
'use client';

import RouteGuard from '@/components/authentication/RouteGuard';

export default function SuperAdminLayout({ children }) {
  return (
    <RouteGuard allowedRoles={['super admin', 'super_admin']}>
      <div className="min-h-screen w-full bg-gradient-to-br from-slate-50 via-blue-50/30 to-indigo-50/20 overflow-x-hidden">
        {children}
      </div>
    </RouteGuard>
  );
}