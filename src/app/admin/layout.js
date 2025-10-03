// app/admin/layout.js
export default function AdminLayout({ children }) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50/30 to-indigo-50/20">
        {children}
      </div>
    );
  }