"use client";

import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import {
  Calendar,
  Tag,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

export default function SearchOptions({
  onSearch,
  searchResults,
  onTicketClick,
  loading,
}) {
  const [query, setQuery] = useState("");
  const [searchType, setSearchType] = useState("title");
  const [currentPage, setCurrentPage] = useState(1);

  const itemsPerPage = 10;
  const totalPages = Math.ceil(searchResults.length / itemsPerPage);

  // Reset to page 1 when search results change
  useEffect(() => {
    setCurrentPage(1);
  }, [searchResults.length]);

  // Calculate paginated results
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const paginatedResults = searchResults.slice(startIndex, endIndex);

  const handleSubmit = (e) => {
    e.preventDefault();
    onSearch(searchType, query);
  };

  const handleQuickFilter = (status) => {
    if (status === "All") {
      onSearch("all", "");
    } else {
      // Map UI status to actual database status values
      const statusMap = {
        "In Progress": "in progress",
        Solved: "solved", // or "resolved" depending on your database
      };

      const dbStatus = statusMap[status] || status.toLowerCase();
      onSearch("status", dbStatus);
    }
  };

  const handleInputChange = (e) => {
    const value = e.target.value;
    setQuery(value);

    // Only search when there's input, otherwise show all
    if (value.trim() !== "") {
      onSearch(searchType, value);
    } else {
      onSearch("all", "");
    }
  };

  // Get status badge class based on actual status value
  const getStatusBadgeClass = (status) => {
    const normalizedStatus = status?.toLowerCase() || "";

    if (
      normalizedStatus.includes("solved") ||
      normalizedStatus.includes("resolved")
    ) {
      return "text-green-700 bg-green-100 border-green-200";
    } else if (
      normalizedStatus.includes("new") ||
      normalizedStatus.includes("open")
    ) {
      return "text-blue-700 bg-blue-100 border-blue-200";
    } else if (
      normalizedStatus.includes("in-progress") ||
      normalizedStatus.includes("process") ||
      normalizedStatus.includes("assigned") ||
      normalizedStatus.includes("planned")
    ) {
      return "text-amber-700 bg-amber-100 border-amber-200";
    } else if (normalizedStatus.includes("closed")) {
      return "text-gray-700 bg-gray-100 border-gray-200";
    } else if (normalizedStatus.includes("pending")) {
      return "text-violet-700 bg-violet-100 border-violet-200";
    }
  };

  // Format status for display - convert database status to UI labels
  const formatStatusDisplay = (status) => {
    const normalizedStatus = status?.toLowerCase() || "";

    if (
      normalizedStatus.includes("solved") ||
      normalizedStatus.includes("resolved")
    ) {
      return "Solved";
    } else if (
      normalizedStatus.includes("new") ||
      normalizedStatus.includes("open")
    ) {
      return "New";
    } else if (
      normalizedStatus.includes("progress") ||
      normalizedStatus.includes("processing") ||
      normalizedStatus.includes("assigned") ||
      normalizedStatus.includes("planned")
    ) {
      return "In Progress";
    } else if (normalizedStatus.includes("closed")) {
      return "Closed";
    }
    return status || "Unknown";
  };

  // Format date
  const formatDate = (dateString) => {
    if (!dateString) return "";
    const date = new Date(dateString);
    return date.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };

  return (
    <div className="flex flex-col flex-1 min-h-0 overflow-hidden">
      {/* Controls Section - Fixed, Non-scrollable */}
      <div className="flex-shrink-0 space-y-4 mb-6">
        {/* Quick Filters */}
        <div className="flex flex-wrap gap-2">
          {["All", "In Progress", "Solved"].map((status) => (
            <button
              key={status}
              onClick={() => handleQuickFilter(status)}
              className="px-4 py-2 rounded-xl text-sm font-semibold border border-gray-200 
                         bg-white hover:bg-gradient-to-r hover:from-blue-50 hover:to-indigo-50 text-gray-700 hover:text-blue-700 
                         transition-all duration-200 cursor-pointer whitespace-nowrap shadow-sm hover:shadow-md hover:border-blue-300"
            >
              {status}
            </button>
          ))}
        </div>

        {/* Search Form */}
        <form
          onSubmit={handleSubmit}
          className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3"
        >
          <select
            value={searchType}
            onChange={(e) => setSearchType(e.target.value)}
            className="border border-gray-200 rounded-xl px-4 py-2.5 bg-white text-gray-700 text-sm cursor-pointer flex-shrink-0 w-full sm:w-auto sm:min-w-[120px] shadow-sm hover:shadow-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
          >
            <option value="title">Title</option>
            <option value="category">Category</option>
          </select>

          <input
            type="text"
            placeholder="Search tickets..."
            value={query}
            onChange={handleInputChange}
            className="flex-1 border border-gray-200 rounded-xl px-4 py-2.5 text-sm 
                       focus:ring-2 focus:ring-blue-500 focus:outline-none text-gray-900 placeholder-gray-400 min-w-0 shadow-sm hover:shadow-md focus:shadow-md transition-all"
          />

          <button
            type="submit"
            className="px-6 py-2.5 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-xl text-sm font-semibold 
                       hover:from-blue-700 hover:to-blue-800 transition-all duration-200 whitespace-nowrap flex-shrink-0 shadow-md hover:shadow-lg"
          >
            Search
          </button>
        </form>
      </div>

      {/* Results Section - Card Grid Layout */}
      <div className="flex-1 overflow-y-auto pr-1 -mr-1">
        {loading ? (
          <div className="flex items-center justify-center h-full min-h-[400px]">
            <div className="text-center">
              <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mb-2"></div>
              <p className="text-gray-500 text-sm">Loading tickets...</p>
            </div>
          </div>
        ) : searchResults.length === 0 ? (
          <div className="flex items-center justify-center h-full min-h-[400px]">
            <div className="text-center">
              <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <Tag className="w-8 h-8 text-gray-400" />
              </div>
              <p className="text-gray-500 text-sm font-medium">
                No tickets found
              </p>
              <p className="text-gray-400 text-xs mt-1">
                Try adjusting your search or filters
              </p>
            </div>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {paginatedResults.map((ticket, index) => {
                const status = ticket.status_label || ticket.status || "New";
                const category =
                  ticket.itilcategory_label || ticket.category || "";
                const assignedTeam =
                  ticket._groups_assign_label ||
                  ticket.assigned_team ||
                  "Unassigned";
                const urgencyId = ticket.urgency_id || ticket.urgency;

                return (
                  <motion.div
                    key={ticket.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3, delay: index * 0.05 }}
                    whileHover={{ y: -4, scale: 1.02 }}
                    onClick={() => onTicketClick(ticket)}
                    className="bg-white border border-gray-200 rounded-xl p-5 cursor-pointer transition-all duration-200 shadow-sm hover:shadow-lg hover:border-blue-300 group"
                  >
                    {/* Status Badge */}
                    <div className="flex items-center justify-between mb-4">
                      <span
                        className={`inline-flex items-center px-3 py-1.5 rounded-lg text-xs font-semibold border ${getStatusBadgeClass(
                          status
                        )}`}
                      >
                        {formatStatusDisplay(status)}
                      </span>
                      {urgencyId && (
                        <span
                          className={`px-2.5 py-1 rounded-lg text-xs font-bold ${
                            urgencyId >= 4
                              ? "bg-red-100 text-red-700"
                              : urgencyId >= 3
                              ? "bg-orange-100 text-orange-700"
                              : "bg-blue-100 text-blue-700"
                          }`}
                        >
                          U{urgencyId}
                        </span>
                      )}
                    </div>

                    {/* Title */}
                    <h3 className="text-base font-bold text-gray-900 mb-3 line-clamp-2 group-hover:text-blue-600 transition-colors">
                      {ticket.name}
                    </h3>

                    {/* Category and Team */}
                    <div className="space-y-2 mb-4">
                      {category && (
                        <div className="flex items-center gap-2 text-sm text-gray-600">
                          <Tag className="w-4 h-4 text-gray-400" />
                          <span className="font-medium">{category}</span>
                        </div>
                      )}
                      <div className="flex items-center gap-2 text-sm text-gray-500">
                        <div className="w-1.5 h-1.5 rounded-full bg-gray-400"></div>
                        <span>{assignedTeam}</span>
                      </div>
                    </div>

                    {/* Date */}
                    {ticket.created_at && (
                      <div className="flex items-center gap-2 text-xs text-gray-500 pt-3 border-t border-gray-100">
                        <Calendar className="w-3.5 h-3.5" />
                        <span>{formatDate(ticket.created_at)}</span>
                      </div>
                    )}

                    {/* Arrow indicator */}
                    <div className="mt-4 flex items-center text-blue-600 opacity-0 group-hover:opacity-100 transition-opacity">
                      <span className="text-xs font-semibold mr-2">
                        View Details
                      </span>
                      <ArrowRight className="w-4 h-4" />
                    </div>
                  </motion.div>
                );
              })}
            </div>

            {/* Pagination Controls */}
            {totalPages > 1 && (
              <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mt-6 pt-6 border-t border-gray-200">
                {/* Page Info */}
                <div className="text-sm text-gray-600 font-medium">
                  Showing {startIndex + 1}-
                  {Math.min(endIndex, searchResults.length)} of{" "}
                  {searchResults.length} tickets
                </div>

                {/* Pagination Buttons */}
                <div className="flex items-center gap-2">
                  {/* Previous Button */}
                  <button
                    onClick={() =>
                      setCurrentPage((prev) => Math.max(1, prev - 1))
                    }
                    disabled={currentPage === 1}
                    className="p-2 rounded-lg border border-gray-200 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                  >
                    <ChevronLeft className="w-5 h-5 text-gray-600" />
                  </button>

                  {/* Page Numbers */}
                  <div className="flex items-center gap-1">
                    {Array.from({ length: totalPages }, (_, i) => i + 1).map(
                      (page) => {
                        // Show first page, last page, current page, and pages around current
                        const showPage =
                          page === 1 ||
                          page === totalPages ||
                          (page >= currentPage - 1 && page <= currentPage + 1);

                        if (!showPage) {
                          // Show ellipsis
                          if (
                            page === currentPage - 2 ||
                            page === currentPage + 2
                          ) {
                            return (
                              <span key={page} className="px-2 text-gray-400">
                                ...
                              </span>
                            );
                          }
                          return null;
                        }

                        return (
                          <button
                            key={page}
                            onClick={() => setCurrentPage(page)}
                            className={`min-w-[40px] px-3 py-2 rounded-lg text-sm font-semibold transition-all ${
                              currentPage === page
                                ? "bg-blue-600 text-white shadow-md"
                                : "bg-white text-gray-700 border border-gray-200 hover:bg-gray-50 hover:border-blue-300"
                            }`}
                          >
                            {page}
                          </button>
                        );
                      }
                    )}
                  </div>

                  {/* Next Button */}
                  <button
                    onClick={() =>
                      setCurrentPage((prev) => Math.min(totalPages, prev + 1))
                    }
                    disabled={currentPage === totalPages}
                    className="p-2 rounded-lg border border-gray-200 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                  >
                    <ChevronRight className="w-5 h-5 text-gray-600" />
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
