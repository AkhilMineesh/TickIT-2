// app/(employee)/layout.js
'use client';

import Header from '@/components/Header';
import RouteGuard from '@/components/authentication/RouteGuard';

export default function EmployeeLayout({ children }) {
  return (
    <RouteGuard allowedRoles={['employee']}>
      <Header />
      <div className="mt-16 min-h-screen bg-gradient-to-br from-slate-50 via-blue-50/30 to-indigo-50/20">
        {children}
      </div>
    </RouteGuard>
  );
}