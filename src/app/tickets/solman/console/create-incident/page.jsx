"use client";

import { motion } from "framer-motion";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Search, User, ChevronLeft, ChevronRight, ChevronDown } from "lucide-react";

export default function CreateIncidentPage() {
  const router = useRouter();
  const [selectedType, setSelectedType] = useState(null);

  // Incident types matching SAP Solman structure
  const incidentTypes = [
    {
      code: "SMDT",
      name: "Damaged Test Case",
      description: "Report issues with test cases that are damaged or not functioning correctly"
    },
    {
      code: "SMIN",
      name: "Incident (IT Service Management)",
      description: "Standard incident for IT Service Management issues"
    },
    {
      code: "ZMIN",
      name: "Z Incident",
      description: "Custom incident type for specific organizational needs"
    },
    {
      code: "S1DM",
      name: "Defect",
      description: "Report software defects or bugs that need to be fixed"
    },
    {
      code: "SMFG",
      name: "Functional Gap (ICC)",
      description: "Report functional gaps identified during ICC processes"
    }
  ];

  const handleTypeSelect = (type) => {
    setSelectedType(type);
    // Navigate to incident form with selected type
    router.push(`/tickets/solman/console/create-incident/form?type=${type.code}`);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50/30 to-blue-100">
      {/* SAP Fiori Header */}
      <header className="bg-gradient-to-r from-blue-600 to-blue-700 text-white shadow-lg">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <button
                onClick={() => router.push("/tickets/solman/console")}
                className="p-2 hover:bg-white/10 rounded-lg transition"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <div className="text-xl font-bold">SAP</div>
              <div className="flex items-center gap-2 px-3 py-1.5 bg-white/10 rounded-lg">
                <span>Create Incident</span>
                <ChevronDown className="w-4 h-4" />
              </div>
            </div>
            <div className="flex items-center gap-4">
              <button className="p-2 hover:bg-white/10 rounded-lg transition">
                <Search className="w-5 h-5" />
              </button>
              <button className="p-2 hover:bg-white/10 rounded-lg transition">
                <User className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-5xl mx-auto px-6 py-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white rounded-lg shadow-sm border border-gray-200"
        >
          {/* Title */}
          <div className="px-8 py-6 border-b border-gray-200">
            <h1 className="text-2xl font-semibold text-gray-900">Select incident type</h1>
          </div>

          {/* Incident Types List */}
          <div className="divide-y divide-gray-200">
            {incidentTypes.map((type, index) => (
              <motion.div
                key={type.code}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.05 }}
                onClick={() => handleTypeSelect(type)}
                className={`px-8 py-6 cursor-pointer hover:bg-blue-50 transition-colors ${
                  selectedType?.code === type.code ? "bg-blue-50 border-l-4 border-blue-600" : ""
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-4 mb-2">
                      <span className="font-semibold text-gray-900 text-lg">{type.code}</span>
                      <h3 className="font-medium text-gray-900 text-lg">{type.name}</h3>
                    </div>
                    <p className="text-gray-600 text-sm">{type.description}</p>
                  </div>
                  <ChevronRight className="w-5 h-5 text-gray-400 ml-4" />
                </div>
              </motion.div>
            ))}
          </div>
        </motion.div>
      </main>
    </div>
  );
}

