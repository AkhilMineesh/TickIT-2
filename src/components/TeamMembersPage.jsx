"use client";

import { useState, useEffect, useMemo } from "react";
import { Bell, Search, Mail, Calendar, CheckCircle2, User } from "lucide-react";
import { supabase } from "@/lib/supabaseClient";
import { getUser } from "@/lib/auth";
import NotificationBell from "./NotificationBell";
import { Avatar, AvatarFallback, AvatarImage } from "./ui/avatar";
import { Input } from "./ui/input";
import { Badge } from "./ui/badge";

export default function TeamMembersPage() {
  const [user, setUser] = useState(null);
  const [teamMembers, setTeamMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    const currentUser = getUser();
    setUser(currentUser);
  }, []);

  useEffect(() => {
    if (!mounted || !user) return;

    async function loadTeamData() {
      if (!user.team_id && !user.group_id) {
        setLoading(false);
        return;
      }

      setLoading(true);

      try {
        let query = supabase
          .from("users")
          .select(
            "user_id, username, email, full_name, role, created_at, is_available, is_team_head, team_id"
          );

        // Filter by team_id if available, otherwise by group_id
        if (user.team_id) {
          query = query.eq("team_id", user.team_id);
        } else if (user.group_id) {
          query = query.eq("group_id", user.group_id);
        }

        const { data: usersData, error: usersError } = await query
          .order("is_team_head", { ascending: false })
          .order("full_name", { ascending: true });

        if (usersError) {
          console.error("Error fetching team members:", usersError);
          setTeamMembers([]);
        } else {
          setTeamMembers(usersData || []);
        }
      } catch (error) {
        console.error("Error loading team data:", error);
      } finally {
        setLoading(false);
      }
    }

    loadTeamData();
  }, [mounted, user]);

  const filteredTeamMembers = useMemo(() => {
    if (!searchTerm.trim()) return teamMembers;

    const searchLower = searchTerm.toLowerCase();
    return teamMembers.filter(
      (member) =>
        member.full_name?.toLowerCase().includes(searchLower) ||
        member.email?.toLowerCase().includes(searchLower) ||
        member.username?.toLowerCase().includes(searchLower)
    );
  }, [teamMembers, searchTerm]);

  const getInitials = (name) => {
    if (!name) return "U";
    const parts = name.split(" ");
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    }
    return name.substring(0, 2).toUpperCase();
  };

  const formatDate = (dateString) => {
    if (!dateString) return "N/A";
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString("en-US", {
        year: "numeric",
        month: "short",
        day: "numeric",
      });
    } catch {
      return "N/A";
    }
  };

  const getTeamName = (member) => {
    const teamMap = {
      1: "Network",
      2: "Software",
      3: "Hardware",
    };
    return teamMap[member.team_id] || "";
  };

  const getRoleLabel = (member) => {
    if (member.is_team_head) return "Head";
    if (
      member.role === "admin" ||
      member.role === "super admin" ||
      member.role === "super_admin"
    )
      return "Admin";
    return "Support";
  };

  if (!mounted) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white">
        <div className="text-center">
          <div className="inline-block h-10 w-10 animate-spin rounded-full border-4 border-solid border-gray-900 border-r-transparent"></div>
          <p className="mt-4 text-gray-600 font-medium">Loading team...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col">
      {/* Main Content Area */}
      <div className="flex-1 p-4 md:p-6">
        <div className="max-w-[1600px] mx-auto w-full space-y-6">
          {/* Title Section */}
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-1">
              Team Members
            </h1>
            <p className="text-sm text-gray-600">
              {teamMembers.length}{" "}
              {teamMembers.length === 1 ? "member" : "members"} in your team
            </p>
          </div>

          {/* Search Bar */}
          <div>
            <div className="relative max-w-md">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              <Input
                type="text"
                placeholder="Search team members..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10 h-10 rounded-lg border-gray-300 focus:border-gray-400 focus:ring-gray-400"
              />
            </div>
          </div>

          {/* Team Members Grid */}
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-gray-900 border-r-transparent"></div>
            </div>
          ) : filteredTeamMembers.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12">
              <p className="text-sm font-medium text-gray-900 mb-1">
                {searchTerm ? "No team members found" : "No team members"}
              </p>
              <p className="text-xs text-gray-500">
                {searchTerm
                  ? "Try adjusting your search"
                  : "Team members will appear here"}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredTeamMembers.map((member) => {
                const teamName = getTeamName(member);
                const displayName =
                  member.full_name || member.email || "Unknown";
                const roleLabel = getRoleLabel(member);
                const isAvailable = member.is_available !== false;

                return (
                  <div
                    key={member.user_id}
                    className="bg-white rounded-lg border border-gray-200 shadow-sm p-6 hover:shadow-md transition-shadow"
                  >
                    {/* Avatar and Name Section */}
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex items-center gap-4">
                        <Avatar className="h-16 w-16 bg-black text-white">
                          <AvatarImage src="" alt={displayName} />
                          <AvatarFallback className="bg-black text-white text-lg font-semibold">
                            {getInitials(displayName)}
                          </AvatarFallback>
                        </Avatar>
                        <div className="flex-1 min-w-0">
                          <h3 className="text-lg font-bold text-gray-900 mb-1 truncate">
                            {displayName}
                            {teamName && ` - ${teamName}`}
                          </h3>
                          <p className="text-sm text-gray-600 truncate">
                            {member.email}
                          </p>
                        </div>
                      </div>
                      {member.is_team_head && (
                        <Badge
                          variant="outline"
                          className="bg-gray-100 text-gray-700 border-gray-300 text-xs px-3 py-1"
                        >
                          <User className="w-3 h-3 mr-1" />
                          Head
                        </Badge>
                      )}
                    </div>

                    {/* Email */}
                    <div className="flex items-center gap-2 text-sm text-gray-600 mb-3">
                      <Mail className="w-4 h-4" />
                      <span className="truncate">{member.email}</span>
                    </div>

                    {/* Join Date */}
                    <div className="flex items-center gap-2 text-sm text-gray-600 mb-4">
                      <Calendar className="w-4 h-4" />
                      <span>Joined: {formatDate(member.created_at)}</span>
                    </div>

                    {/* Status and Permissions */}
                    <div className="flex items-center justify-between pt-4 border-t border-gray-200">
                      <Badge
                        variant="outline"
                        className={`${
                          isAvailable
                            ? "bg-green-50 text-green-700 border-green-200"
                            : "bg-gray-100 text-gray-600 border-gray-300"
                        } text-xs px-3 py-1`}
                      >
                        <CheckCircle2
                          className={`w-3 h-3 mr-1 ${
                            isAvailable ? "text-green-600" : "text-gray-500"
                          }`}
                        />
                        {isAvailable ? "Available" : "Unavailable"}
                      </Badge>
                      <Badge
                        variant="outline"
                        className="bg-gray-100 text-gray-700 border-gray-300 text-xs px-3 py-1"
                      >
                        {roleLabel}
                      </Badge>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
