"use client";

import { useEffect, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import {
  getUser,
  getToken,
  isAuthenticated,
  requireRole,
  verifySession,
  clearUser,
} from "@/lib/auth";

export default function RouteGuard({ children, allowedRoles = [] }) {
  const router = useRouter();
  const pathname = usePathname();
  const [isChecking, setIsChecking] = useState(true);
  const [isAuthorized, setIsAuthorized] = useState(false);

  useEffect(() => {
    const checkAuth = async () => {
      // Allow access to login page without authentication
      if (pathname === "/login") {
        // If already logged in, verify session and redirect based on role
        const token = getToken();
        if (token) {
          if (typeof verifySession !== "function") {
            console.error("verifySession is not a function");
            clearUser();
            setIsAuthorized(true);
            setIsChecking(false);
            return;
          }
          const user = await verifySession();
          if (user) {
            const userRole = user?.role?.toLowerCase() || "";
            let destination = "/employee";

            if (userRole === "super admin" || userRole === "super_admin") {
              destination = "/super_admin";
            } else if (userRole === "admin") {
              // If admin has team_id, they're a team head - send to support dashboard
              if (user?.team_id) {
                destination = "/support";
              } else {
                destination = "/dashboard";
              }
            } else if (
              userRole === "support employee" ||
              userRole === "support_employee"
            ) {
              // Support employees should go to support dashboard
              destination = "/support";
            }

            router.push(destination);
            return;
          } else {
            // Invalid session, clear storage
            clearUser();
          }
        }
        setIsAuthorized(true);
        setIsChecking(false);
        return;
      }

      // Check if user has token and user data
      if (!isAuthenticated()) {
        router.push("/login");
        return;
      }

      // Verify token with server
      if (typeof verifySession !== "function") {
        console.error("verifySession is not a function. Available exports:", {
          verifySession,
        });
        clearUser();
        router.push("/login");
        return;
      }
      const user = await verifySession();
      if (!user) {
        // Token is invalid or expired, clear storage and redirect to login
        clearUser();
        router.push("/login");
        return;
      }

      // Check role-based access
      if (allowedRoles.length > 0) {
        if (!requireRole(allowedRoles)) {
          // User doesn't have required role, redirect to their dashboard
          const userRole = user?.role?.toLowerCase() || "";
          let destination = "/employee";

          if (userRole === "super admin" || userRole === "super_admin") {
            destination = "/super_admin";
          } else if (userRole === "admin") {
            // If admin has team_id, they're a team head - send to support dashboard
            if (user?.team_id) {
              destination = "/support";
            } else {
              destination = "/dashboard";
            }
          } else if (
            userRole === "support employee" ||
            userRole === "support_employee"
          ) {
            // Support employees should go to support dashboard
            destination = "/support";
          }

          router.push(destination);
          return;
        }
      }

      setIsAuthorized(true);
      setIsChecking(false);
    };

    checkAuth();
  }, [pathname, router, allowedRoles]);

  if (isChecking) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 via-blue-50/30 to-indigo-50/20">
        <div className="text-center">
          <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-blue-600 border-r-transparent"></div>
          <p className="mt-4 text-gray-600">Verifying access...</p>
        </div>
      </div>
    );
  }

  if (!isAuthorized) {
    return null;
  }

  return <>{children}</>;
}
