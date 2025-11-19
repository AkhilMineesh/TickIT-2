"use client";

import { motion } from "framer-motion";
import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  User,
  Users,
  Briefcase,
  Phone,
  FileText,
  AlertCircle,
  BarChart3,
  Plus,
  Search,
  Bell,
  ChevronDown
} from "lucide-react";

export default function SolmanConsolePage() {
  const router = useRouter();
  const [userMenuOpen, setUserMenuOpen] = useState(false);

  // Mock incident count (in real app, fetch from API)
  const myIncidentsCount = 0;

  // Fiori-style tiles configuration
  const tiles = [
    {
      id: "requester",
      title: "Requester",
      subtitle: "IT Service Management",
      icon: User,
      color: "from-blue-500 to-blue-600",
      onClick: () => router.push("/tickets/solman/console/requester")
    },
    {
      id: "dispatcher",
      title: "Dispatcher",
      subtitle: "IT Service Management",
      icon: Users,
      color: "from-indigo-500 to-indigo-600",
      onClick: () => router.push("/tickets/solman/console/dispatcher")
    },
    {
      id: "professional",
      title: "Professional",
      subtitle: "IT Service Management",
      icon: Briefcase,
      color: "from-purple-500 to-purple-600",
      onClick: () => router.push("/tickets/solman/console/professional")
    },
    {
      id: "call-center",
      title: "Call Center Agent",
      subtitle: "IT Service Management",
      icon: Phone,
      color: "from-green-500 to-green-600",
      onClick: () => router.push("/tickets/solman/console/call-center")
    },
    {
      id: "create-incident",
      title: "Create Incident",
      subtitle: "",
      icon: Plus,
      color: "from-orange-500 to-orange-600",
      onClick: () => router.push("/tickets/solman/console/create-incident")
    },
    {
      id: "my-incidents",
      title: "My Incidents",
      subtitle: "Open Incidents",
      icon: AlertCircle,
      color: "from-red-500 to-red-600",
      badge: myIncidentsCount > 0 ? myIncidentsCount : null,
      onClick: () => router.push("/tickets/solman/console/my-incidents")
    },
    {
      id: "resolve-dispatch",
      title: "Resolve and Dispatch Incidents",
      subtitle: "IT Service Management",
      icon: FileText,
      color: "from-teal-500 to-teal-600",
      onClick: () => router.push("/tickets/solman/console/resolve-dispatch")
    },
    {
      id: "incident-problem-dashboard",
      title: "Incident and Problem Dashboard",
      subtitle: "",
      icon: BarChart3,
      color: "from-cyan-500 to-cyan-600",
      onClick: () => router.push("/tickets/solman/console/dashboard")
    },
    {
      id: "incident-change-dashboard",
      title: "Incident and Change Dashboard",
      subtitle: "",
      icon: BarChart3,
      color: "from-blue-500 to-cyan-500",
      onClick: () => router.push("/tickets/solman/console/change-dashboard")
    }
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50/30 to-blue-100">
      {/* SAP Fiori Header */}
      <header className="bg-gradient-to-r from-blue-600 to-blue-700 text-white shadow-lg">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <button
                onClick={() => router.push("/admin")}
                className="p-2 hover:bg-white/10 rounded-lg transition"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                </svg>
              </button>
              <div className="text-xl font-bold">SAP</div>
              <div className="flex items-center gap-2 px-3 py-1.5 bg-white/10 rounded-lg cursor-pointer hover:bg-white/20 transition">
                <span>Home</span>
                <ChevronDown className="w-4 h-4" />
              </div>
            </div>
            <div className="flex items-center gap-4">
              <button className="p-2 hover:bg-white/10 rounded-lg transition">
                <Search className="w-5 h-5" />
              </button>
              <button className="p-2 hover:bg-white/10 rounded-lg transition relative">
                <Bell className="w-5 h-5" />
              </button>
              <button
                onClick={() => setUserMenuOpen(!userMenuOpen)}
                className="p-2 hover:bg-white/10 rounded-lg transition relative"
              >
                <User className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Navigation Bar */}
      <nav className="bg-white border-b border-gray-200 shadow-sm">
        <div className="max-w-7xl mx-auto px-6">
          <div className="flex items-center">
            <button className="px-4 py-3 text-sm font-medium text-blue-600 border-b-2 border-blue-600">
              IT Service Management
            </button>
          </div>
        </div>
      </nav>

      {/* Main Content - Tiles Grid */}
      <main className="max-w-7xl mx-auto px-6 py-8">
        <div className="mb-6">
          <h1 className="text-2xl font-semibold text-gray-900 mb-2">IT Service Management</h1>
          <p className="text-gray-600">Select a role or action to get started</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {tiles.map((tile, index) => {
            const IconComponent = tile.icon;
            return (
              <motion.div
                key={tile.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.05 }}
                onClick={tile.onClick}
                className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 cursor-pointer hover:shadow-md hover:border-blue-300 transition-all group"
              >
                <div className="flex flex-col items-center text-center">
                  <div
                    className={`w-16 h-16 rounded-lg bg-gradient-to-br ${tile.color} flex items-center justify-center mb-4 group-hover:scale-110 transition-transform`}
                  >
                    <IconComponent className="w-8 h-8 text-white" />
                  </div>
                  <h3 className="font-semibold text-gray-900 text-sm mb-1">{tile.title}</h3>
                  {tile.subtitle && (
                    <p className="text-xs text-gray-500 mb-2 line-clamp-2">{tile.subtitle}</p>
                  )}
                  {tile.badge !== null && tile.badge !== undefined && (
                    <span className="mt-2 px-2 py-1 bg-red-100 text-red-700 text-xs font-medium rounded-full">
                      {tile.badge}
                    </span>
                  )}
                </div>
              </motion.div>
            );
          })}
        </div>
      </main>
    </div>
  );
}

