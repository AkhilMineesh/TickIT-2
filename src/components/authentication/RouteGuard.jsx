"use client";

import { useEffect, useState, useRef } from "react";
import { useRouter, usePathname } from "next/navigation";
import { getUser, getToken, isAuthenticated, requireRole, verifySession, clearUser } from "@/lib/auth";

export default function RouteGuard({ children, allowedRoles = [] }) {
  const router = useRouter();
  const pathname = usePathname();
  const [isChecking, setIsChecking] = useState(true);
  const [isAuthorized, setIsAuthorized] = useState(false);
  const lastVerificationRef = useRef(0);
  const verificationIntervalRef = useRef(null);
  const hasCheckedAuthRef = useRef(false); // Track if we've already checked auth

  // Handle login page separately
  useEffect(() => {
    if (pathname === "/login") {
      const token = getToken();
      if (token) {
        // If user has token, verify and redirect
        verifySession(false).then((user) => {
          if (user) {
            const userRole = user?.role?.toLowerCase() || "";
            let destination = "/employee";
            
            if (userRole === "super admin" || userRole === "super_admin") {
              destination = "/super_admin";
            } else if (userRole === "admin") {
              if (user?.team_id) {
                destination = "/support";
              } else {
                destination = "/dashboard";
              }
            } else if (userRole === "support employee" || userRole === "support_employee") {
              destination = "/support";
            }
            
            router.push(destination);
          } else {
            clearUser();
          }
        });
      }
      setIsAuthorized(true);
      setIsChecking(false);
    }
  }, [pathname, router]);

  // Handle protected routes - check auth once, then only verify periodically
  useEffect(() => {
    // Skip if on login page
    if (pathname === "/login") {
      return;
    }

    let isMounted = true;

    const checkAuth = async (shouldVerifySession = false) => {
      if (!isMounted) return;

      // Check if user has token and user data
      if (!isAuthenticated()) {
        if (isMounted) {
          router.push("/login");
        }
        return;
      }

      // Only verify session if explicitly requested or if never verified before
      let user = null;
      if (shouldVerifySession || !hasCheckedAuthRef.current) {
        const now = Date.now();
        const timeSinceLastVerification = now - lastVerificationRef.current;
        const VERIFICATION_INTERVAL = 30 * 60 * 1000; // 30 minutes

        // Only verify if cache is old or if this is the first check
        const shouldVerify = !hasCheckedAuthRef.current || timeSinceLastVerification > VERIFICATION_INTERVAL;
        user = await verifySession(shouldVerify);
        
        if (user) {
          lastVerificationRef.current = now;
        }
      }
      
      if (!isMounted) return;

      // Get user from verification or cache
      const userForCheck = user || getUser();
      
      if (!userForCheck) {
        // Only log out if no token AND no cached user
        const token = getToken();
        if (!token) {
          clearUser();
          router.push("/login");
          return;
        }
        // If we have a token, assume session is valid (don't log out on network errors)
        // Use stored user data
        const storedUser = getUser();
        if (!storedUser) {
          clearUser();
          router.push("/login");
          return;
        }
      }

      // Check role-based access using stored or verified user
      const userForRoleCheck = userForCheck || getUser();
      if (!userForRoleCheck) {
        clearUser();
        router.push("/login");
        return;
      }

      if (allowedRoles.length > 0) {
        if (!requireRole(allowedRoles)) {
          const userRole = userForRoleCheck?.role?.toLowerCase() || "";
          let destination = "/employee";
          
          if (userRole === "super admin" || userRole === "super_admin") {
            destination = "/super_admin";
          } else if (userRole === "admin") {
            if (userForRoleCheck?.team_id) {
              destination = "/support";
            } else {
              destination = "/dashboard";
            }
          } else if (userRole === "support employee" || userRole === "support_employee") {
            destination = "/support";
          }
          
          router.push(destination);
          return;
        }
      }

      if (isMounted) {
        setIsAuthorized(true);
        setIsChecking(false);
        hasCheckedAuthRef.current = true; // Mark as checked
      }
    };

    // Initial check - verify session only on first mount
    const isFirstCheck = !hasCheckedAuthRef.current;
    checkAuth(isFirstCheck);

    // Set up periodic verification (every 30 minutes) - silent background check
    verificationIntervalRef.current = setInterval(() => {
      if (isAuthenticated() && isMounted) {
        const now = Date.now();
        const timeSinceLastVerification = now - lastVerificationRef.current;
        if (timeSinceLastVerification > 30 * 60 * 1000) {
          // Background verification - don't log out on failure
          verifySession(false).then((user) => {
            if (user) {
              lastVerificationRef.current = Date.now();
            }
            // Don't log out on verification failure - session persists
          });
        }
      }
    }, 30 * 60 * 1000);

    // Cleanup
    return () => {
      isMounted = false;
      if (verificationIntervalRef.current) {
        clearInterval(verificationIntervalRef.current);
      }
    };
  }, [pathname, router, allowedRoles]); // Re-run only when pathname/role changes, but don't re-verify session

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
