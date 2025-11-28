"use client";

import { useState } from "react";

export default function SearchOptions({
  onSearch,
  searchResults,
  onTicketClick,
  loading,
}) {
  const [query, setQuery] = useState("");
  const [searchType, setSearchType] = useState("title");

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
        "New": "new", // or "open" depending on your database
        "In Progress": "in progress", 
        "Solved": "solved", // or "resolved" depending on your database
        "Closed": "closed"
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
    
    if (normalizedStatus.includes("solved") || normalizedStatus.includes("resolved")) {
      return "text-green-700 bg-green-100";
    } else if (normalizedStatus.includes("new") || normalizedStatus.includes("open")) {
      return "text-blue-700 bg-blue-100";
    } else if (
      normalizedStatus.includes("in-progress") ||
      normalizedStatus.includes("process") ||
      normalizedStatus.includes("assigned") ||
      normalizedStatus.includes("planned")
    ) {
      return "text-amber-700 bg-amber-100";
    } else if (normalizedStatus.includes("closed")) {
      return "text-gray-700 bg-gray-100";
    }
    else if (normalizedStatus.includes("pending"))
      {
        return "text-violet-700 bg-violet-100";
      }
  };

  // Format status for display - convert database status to UI labels
  const formatStatusDisplay = (status) => {
    const normalizedStatus = status?.toLowerCase() || "";
    
    if (normalizedStatus.includes("solved") || normalizedStatus.includes("resolved")) {
      return "Solved";
    } else if (normalizedStatus.includes("new") || normalizedStatus.includes("open")) {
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

  return (
    <div className="flex flex-col flex-1 min-h-0 overflow-hidden">
      {/* Controls Section - Fixed, Non-scrollable */}
      <div className="flex-shrink-0 space-y-2 sm:space-y-3 mb-2 sm:mb-3">
        {/* Quick Filters */}
        <div className="flex flex-wrap gap-1.5 sm:gap-2">
          {["All", "New", "In Progress", "Solved", "Closed"].map((status) => (
            <button
              key={status}
              onClick={() => handleQuickFilter(status)}
              className="px-2 sm:px-3 py-1 sm:py-1.5 rounded-md sm:rounded-lg text-xs font-medium border border-gray-300 
                         bg-white hover:bg-blue-50 text-gray-700 hover:text-blue-700 
                         transition cursor-pointer whitespace-nowrap"
            >
              {status}
            </button>
          ))}
        </div>

        {/* Search Form */}
        <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row items-stretch sm:items-center gap-1.5 sm:gap-2">
          <select
            value={searchType}
            onChange={(e) => setSearchType(e.target.value)}
            className="border border-gray-300 rounded-md sm:rounded-lg px-2 py-1.5 sm:py-2 bg-white text-black text-xs sm:text-sm cursor-pointer flex-shrink-0 w-full sm:w-auto sm:min-w-[100px]"
          >
            <option value="title">Title</option>
            <option value="category">Category</option>
            {/* <option value="requester">Requester</option> */}
          </select>

          <input
            type="text"
            placeholder="Search..."
            value={query}
            onChange={handleInputChange}
            className="flex-1 border border-gray-300 rounded-md sm:rounded-lg px-2 sm:px-3 py-1.5 sm:py-2 text-xs sm:text-sm 
                       focus:ring-2 focus:ring-blue-500 focus:outline-none text-black min-w-0"
          />

          <button
            type="submit"
            className="px-3 sm:px-4 py-1.5 sm:py-2 bg-blue-600 text-white rounded-md sm:rounded-lg text-xs sm:text-sm font-medium 
                       hover:bg-blue-700 transition whitespace-nowrap flex-shrink-0"
          >
            Search
          </button>
        </form>
      </div>

      {/* Results Section - Fixed Height for 6 records */}
      <div className="h-[360px] overflow-y-auto pr-1 -mr-1">
        {loading ? (
          <p className="text-gray-500 text-sm py-4">Loading...</p>
        ) : searchResults.length === 0 ? (
          <p className="text-gray-500 text-sm py-4">No tickets found.</p>
        ) : (
          <>
            {/* Desktop Table View */}
            <div className="hidden md:block border border-gray-200 rounded-lg overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full bg-white">
                  <thead className="bg-gray-50 border-b border-gray-200 sticky top-0 z-10">
                    <tr>
                      <th className="text-left py-3 px-4 font-semibold text-gray-700 text-sm">
                        Title
                      </th>
                      <th className="text-left py-3 px-4 font-semibold text-gray-700 text-sm">
                        Category
                      </th>
                      <th className="text-left py-3 px-4 font-semibold text-gray-700 text-sm">
                        Status
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {searchResults.slice(0, 6).map((ticket) => {
                      const status = ticket.status_label || ticket.status || "New";
                      const category = ticket.itilcategory_label || ticket.category || "";

                      return (
                        <tr
                          key={ticket.id}
                          onClick={() => onTicketClick(ticket)}
                          className="border-b border-gray-100 last:border-b-0 
                                     hover:bg-blue-50 cursor-pointer transition"
                        >
                          <td className="py-3 px-4">
                            <div className="font-medium text-gray-900">{ticket.name}</div>
                          </td>
                          <td className="py-3 px-4">
                            <div className="text-sm text-gray-600">{category}</div>
                          </td>
                          <td className="py-3 px-4">
                            <span
                              className={`inline-block text-xs px-2 py-1 rounded-full font-medium ${getStatusBadgeClass(status)}`}
                            >
                              {formatStatusDisplay(status)}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Mobile Card View */}
            <div className="md:hidden space-y-2 sm:space-y-3">
              {searchResults.slice(0, 6).map((ticket) => {
                const status = ticket.status_label || ticket.status || "New";
                const category = ticket.itilcategory_label || ticket.category || "";

                return (
                  <div
                    key={ticket.id}
                    onClick={() => onTicketClick(ticket)}
                    className="border border-gray-200 rounded-lg p-3 sm:p-4 bg-white hover:bg-blue-50 cursor-pointer transition shadow-sm"
                  >
                    <div className="flex items-start justify-between gap-2 sm:gap-3 mb-2">
                      <div className="flex-1 min-w-0">
                        <div className="font-medium text-gray-900 text-sm mb-1 line-clamp-2">
                          {ticket.name}
                        </div>
                        <div className="text-xs text-gray-600 mb-2">
                          {category || "No category"}
                        </div>
                      </div>
                      <span
                        className={`inline-block text-xs px-2 py-1 rounded-full font-medium whitespace-nowrap flex-shrink-0 ${getStatusBadgeClass(status)}`}
                      >
                        {formatStatusDisplay(status)}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>
    </div>
  );
}