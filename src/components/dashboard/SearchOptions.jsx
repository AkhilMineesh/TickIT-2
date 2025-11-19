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
    <div>
      {/* Quick Filters */}
      <div className="flex flex-wrap gap-2 mb-6">
        {["All", "New", "In Progress", "Solved", "Closed"].map((status) => (
          <button
            key={status}
            onClick={() => handleQuickFilter(status)}
            className="px-4 py-2 rounded-lg text-sm font-medium border border-gray-300 
                       bg-white hover:bg-blue-50 text-gray-700 hover:text-blue-700 
                       transition cursor-pointer"
          >
            {status}
          </button>
        ))}
      </div>

      {/* Search Form */}
      <form onSubmit={handleSubmit} className="flex items-center gap-3 mb-6">
        <select
          value={searchType}
          onChange={(e) => setSearchType(e.target.value)}
          className="border border-gray-300 rounded-lg px-2 py-2 bg-white text-black text-sm cursor-pointer"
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
          className="flex-1 border border-gray-300 rounded-lg px-4 py-2 text-sm 
                     focus:ring-2 focus:ring-blue-500 focus:outline-none text-black"
        />

        <button
          type="submit"
          className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium 
                     hover:bg-blue-700 transition"
        >
          Search
        </button>
      </form>

      {/* Results Table */}
      {loading ? (
        <p className="text-gray-500">Loading...</p>
      ) : searchResults.length === 0 ? (
        <p className="text-gray-500">No tickets found.</p>
      ) : (
        <div className="border border-gray-200 rounded-lg overflow-hidden">
          <table className="w-full bg-white ">
            <thead className="bg-gray-50 border-b border-gray-200 text-center">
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
              {searchResults.map((ticket) => {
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
      )}
    </div>
  );
}