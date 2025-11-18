'use client';

import RouteGuard from '@/components/authentication/RouteGuard';
import Header from '@/components/Header';

export default function ChatLayout({ children }) {
  // Chat is accessible to both admin and employee
  return (
    <RouteGuard allowedRoles={['admin', 'employee']}>
      <Header />
      <div className="mt-16 min-h-screen bg-gradient-to-br from-slate-50 via-blue-50/30 to-indigo-50/20">
        {children}
      </div>
    </RouteGuard>
  );
}
