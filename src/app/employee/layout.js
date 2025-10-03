// app/(employee)/layout.js
import Header from '@/components/Header';

export default function EmployeeLayout({ children }) {
  return (
    <>
      <Header />
      <div className="mt-16 min-h-screen bg-gradient-to-br from-slate-50 via-blue-50/30 to-indigo-50/20">
        {children}
      </div>
    </>
  );
}