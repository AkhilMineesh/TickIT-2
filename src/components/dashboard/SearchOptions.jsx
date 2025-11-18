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
    onSearch("status", status); // status filter
  };

  const handleInputChange = (e) => {
    const value = e.target.value;
    setQuery(value);
    onSearch(searchType, value); // 🔥 live search as user types
  };

  return (
    <div>
      {/* Quick Filters */}
      <div className="flex flex-wrap gap-2 mb-6">
        {["All", "Open", "In Progress", "Resolved", "Closed"].map((status) => (
          <button
            key={status}
            onClick={() =>
              status === "All" ? onSearch("all", "") : handleQuickFilter(status)
            }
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
          <option value="requester">Requester</option>
        </select>

        <input
          type="text"
          placeholder="Search..."
          value={query}
          onChange={handleInputChange} // 🔥 quick search here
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

      {/* Results */}
      {loading ? (
        <p className="text-gray-500">Loading...</p>
      ) : searchResults.length === 0 ? (
        <p className="text-gray-500">No tickets found.</p>
      ) : (
        <ul className="grid grid-cols-2 gap-3">
          {searchResults.map((ticket) => {
            // Map database schema fields with fallback to legacy fields
            const status = ticket.status_label || ticket.status || "Open";
            const category = ticket.itilcategory_label || ticket.category || "";

            return (
              <li
                key={ticket.id}
                onClick={() => onTicketClick(ticket)}
                className="p-4 rounded-xl border border-gray-200 bg-gray-50 
                           hover:bg-blue-50 cursor-pointer transition"
              >
                <h3 className="font-semibold text-gray-900">{ticket.name}</h3>
                <p className="text-sm text-gray-500">
                  {category}
                  {/* • {ticket._users_requester_label || ticket.requester} */}
                </p>
                <span
                  className={`inline-block mt-2 text-xs px-2 py-1 rounded-full font-medium
                    ${
                      status.toLowerCase().includes("resolved") ||
                      status.toLowerCase().includes("solved")
                        ? "text-green-700 bg-green-100"
                        : status.toLowerCase().includes("new") ||
                          status.toLowerCase().includes("open")
                        ? "text-red-700 bg-red-100"
                        : status.toLowerCase().includes("progress") ||
                          status.toLowerCase().includes("processing") ||
                          status.toLowerCase().includes("assigned") ||
                          status.toLowerCase().includes("planned")
                        ? "text-blue-700 bg-blue-100"
                        : "text-gray-700 bg-gray-100"
                    }`}
                >
                  {status}
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
