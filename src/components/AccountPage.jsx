"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { getUser } from "@/lib/auth";
import { supabase } from "@/lib/supabaseClient";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Mail, Phone, User, Shield, ArrowLeft } from "lucide-react";

export default function AccountPage() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [userDetails, setUserDetails] = useState(null);
  const router = useRouter();

  useEffect(() => {
    const loadUserData = async () => {
      try {
        // Get user from localStorage
        const storedUser = getUser();
        if (!storedUser) {
          router.push("/login");
          return;
        }

        setUser(storedUser);

        // Fetch latest user details from database (to get phone number)
        if (supabase && storedUser.user_id) {
          const { data, error } = await supabase
            .from("users")
            .select(
              "user_id, email, full_name, phone_number, role, username, group_id, team_id"
            )
            .eq("user_id", storedUser.user_id)
            .maybeSingle();

          if (error) {
            console.error("Error fetching user details:", error);
            // Use stored user data as fallback
            setUserDetails(storedUser);
          } else if (data) {
            setUserDetails(data);
          } else {
            setUserDetails(storedUser);
          }
        } else {
          setUserDetails(storedUser);
        }
      } catch (error) {
        console.error("Error loading user data:", error);
      } finally {
        setLoading(false);
      }
    };

    loadUserData();
  }, [router]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-gray-900 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading account details...</p>
        </div>
      </div>
    );
  }

  if (!user || !userDetails) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <p className="text-gray-600">Unable to load user data.</p>
          <button
            onClick={() => router.push("/login")}
            className="mt-4 text-blue-600 hover:text-blue-700"
          >
            Go to Login
          </button>
        </div>
      </div>
    );
  }

  const displayName =
    userDetails.full_name || userDetails.name || userDetails.username || "User";
  const displayEmail = userDetails.email || "No email";
  const displayPhone = userDetails.phone_number || "Not set";
  const displayRole = userDetails.role
    ? userDetails.role.charAt(0).toUpperCase() + userDetails.role.slice(1)
    : "User";

  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="mb-6">
          <button
            onClick={() => router.back()}
            className="flex items-center gap-2 text-gray-600 hover:text-gray-900 mb-4 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back</span>
          </button>
          <h1 className="text-3xl font-bold text-gray-900">Account Details</h1>
          <p className="text-gray-600 mt-2">
            View and manage your account information
          </p>
        </div>

        {/* Account Card */}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-6">
              <Avatar className="h-24 w-24 rounded-lg">
                <AvatarImage src={userDetails.avatar} alt={displayName} />
                <AvatarFallback className="rounded-lg text-2xl">
                  {displayName.charAt(0).toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <div>
                <CardTitle className="text-2xl">{displayName}</CardTitle>
                <CardDescription className="text-base mt-1">
                  {displayRole}
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-6">
              {/* Email */}
              <div className="flex items-start gap-4 p-4 bg-gray-50 rounded-lg">
                <div className="p-2 bg-blue-100 rounded-lg">
                  <Mail className="w-5 h-5 text-blue-600" />
                </div>
                <div className="flex-1">
                  <p className="text-sm font-medium text-gray-500 mb-1">
                    Email Address
                  </p>
                  <p className="text-base text-gray-900">{displayEmail}</p>
                </div>
              </div>

              {/* Phone Number */}
              <div className="flex items-start gap-4 p-4 bg-gray-50 rounded-lg">
                <div className="p-2 bg-green-100 rounded-lg">
                  <Phone className="w-5 h-5 text-green-600" />
                </div>
                <div className="flex-1">
                  <p className="text-sm font-medium text-gray-500 mb-1">
                    Phone Number
                  </p>
                  <p className="text-base text-gray-900">
                    {displayPhone === "Not set" ? (
                      <span className="text-gray-400 italic">
                        {displayPhone}
                      </span>
                    ) : (
                      displayPhone
                    )}
                  </p>
                </div>
              </div>

              {/* Username */}
              {userDetails.username && (
                <div className="flex items-start gap-4 p-4 bg-gray-50 rounded-lg">
                  <div className="p-2 bg-purple-100 rounded-lg">
                    <User className="w-5 h-5 text-purple-600" />
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-medium text-gray-500 mb-1">
                      Username
                    </p>
                    <p className="text-base text-gray-900">
                      {userDetails.username}
                    </p>
                  </div>
                </div>
              )}

              {/* Role */}
              <div className="flex items-start gap-4 p-4 bg-gray-50 rounded-lg">
                <div className="p-2 bg-orange-100 rounded-lg">
                  <Shield className="w-5 h-5 text-orange-600" />
                </div>
                <div className="flex-1">
                  <p className="text-sm font-medium text-gray-500 mb-1">Role</p>
                  <p className="text-base text-gray-900">{displayRole}</p>
                </div>
              </div>

              {/* User ID (for reference) */}
              <div className="flex items-start gap-4 p-4 bg-gray-50 rounded-lg">
                <div className="p-2 bg-gray-100 rounded-lg">
                  <User className="w-5 h-5 text-gray-600" />
                </div>
                <div className="flex-1">
                  <p className="text-sm font-medium text-gray-500 mb-1">
                    User ID
                  </p>
                  <p className="text-sm text-gray-900 font-mono">
                    {userDetails.user_id}
                  </p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
