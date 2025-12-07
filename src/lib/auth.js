// Authentication utility functions for JWT token and user management
// Note: Functions that use browser APIs (window, localStorage, fetch) should only be used in client components

const USER_STORAGE_KEY = "tickit_user";
const TOKEN_STORAGE_KEY = "tickit_token";
const VERIFICATION_CACHE_KEY = "tickit_verification_cache";

// Cache verification results to avoid too frequent server requests
let verificationCache = {
  timestamp: null,
  user: null,
  expiresAt: null,
};

// Cache duration: 1 hour (session verification is cached for an hour)
const CACHE_DURATION_MS = 60 * 60 * 1000;

export function storeUser(userData, token = null) {
  if (typeof window === "undefined") return;

  // Store all user data (password_hash should already be excluded before calling this)
  // Remove password_hash if it somehow exists
  const { password_hash, ...userInfo } = userData;

  localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(userInfo));

  // Store JWT token if provided
  if (token) {
    localStorage.setItem(TOKEN_STORAGE_KEY, token);
  }
}

export function getUser() {
  if (typeof window === "undefined") return null;

  try {
    const stored = localStorage.getItem(USER_STORAGE_KEY);
    return stored ? JSON.parse(stored) : null;
  } catch (error) {
    console.error("Error reading user from localStorage:", error);
    return null;
  }
}

export function getToken() {
  if (typeof window === "undefined") return null;

  try {
    return localStorage.getItem(TOKEN_STORAGE_KEY);
  } catch (error) {
    console.error("Error reading token from localStorage:", error);
    return null;
  }
}

export function clearUser() {
  if (typeof window === "undefined") return;
  localStorage.removeItem(USER_STORAGE_KEY);
  localStorage.removeItem(TOKEN_STORAGE_KEY);
  localStorage.removeItem(VERIFICATION_CACHE_KEY);
  // Clear in-memory cache
  verificationCache = {
    timestamp: null,
    user: null,
    expiresAt: null,
  };
}

/**
 * Verify token with server and return user data if valid
 * Uses caching to avoid excessive server requests
 * @param {boolean} forceRefresh - Force a fresh verification (bypass cache)
 * @returns {Promise<Object|null>} User data if token is valid, null otherwise
 */
export async function verifySession(forceRefresh = false) {
  if (typeof window === "undefined") return null;

  const token = getToken();
  if (!token) {
    return null;
  }

  // Check cache first (unless forcing refresh)
  if (!forceRefresh) {
    const now = Date.now();
    if (
      verificationCache.timestamp &&
      verificationCache.user &&
      verificationCache.expiresAt &&
      now < verificationCache.expiresAt &&
      (now - verificationCache.timestamp) < CACHE_DURATION_MS
    ) {
      // Return cached result if still valid
      return verificationCache.user;
    }
  }

  try {
    // Create abort controller for timeout
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 10000); // 10 second timeout

    const response = await fetch("/api/auth/verify", {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`,
      },
      credentials: "include",
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    if (!response.ok) {
      // Only clear user on 401 (unauthorized) - indicates expired/invalid token
      // Don't clear on network errors or temporary server issues
      if (response.status === 401) {
        const errorData = await response.json().catch(() => ({}));
        // Only clear if it's actually an expired/invalid token error
        const errorMessage = errorData.error?.toLowerCase() || "";
        if (
          errorMessage.includes("expired") ||
          errorMessage.includes("invalid token") ||
          errorMessage.includes("session not found") ||
          errorMessage.includes("session expired")
        ) {
          // Only clear if we're certain the token is expired
          clearUser();
          return null;
        }
      }
      // For other errors (500, network issues, timeout), return cached user if available
      // Never log out on network/server errors - always use cache
      if (verificationCache.user) {
        console.warn("Session verification failed (network/server error), using cached user data");
        return verificationCache.user;
      }
      // If no cache but we have a token, assume it's valid and use stored user
      const storedUser = getUser();
      if (storedUser) {
        console.warn("Session verification failed, using stored user data");
        return storedUser;
      }
      return null;
    }

    const data = await response.json();
    if (data.success && data.user) {
      // Update stored user data if needed
      const currentUser = getUser();
      if (!currentUser || currentUser.user_id !== data.user.user_id) {
        storeUser(data.user, token);
      }
      
      // Update cache
      verificationCache = {
        timestamp: Date.now(),
        user: data.user,
        expiresAt: data.session?.expires_at
          ? new Date(data.session.expires_at).getTime()
          : Date.now() + CACHE_DURATION_MS,
      };
      
      return data.user;
    }

    return null;
  } catch (error) {
    // Handle network errors, timeouts, aborts, etc. - never log out on these
    const isNetworkError = 
      error.name === 'AbortError' || 
      error.name === 'TimeoutError' || 
      error.name === 'TypeError' ||
      error.message?.includes('fetch') ||
      error.message?.includes('network') ||
      error.message?.includes('Failed to fetch');
    
    if (isNetworkError) {
      console.warn("Network/timeout error during verification, using cached/stored user data");
      // Always return cached user if available
      if (verificationCache.user) {
        return verificationCache.user;
      }
      // If no cache, use stored user - don't log out on network errors
      const storedUser = getUser();
      if (storedUser) {
        return storedUser;
      }
    } else {
      console.error("Error verifying session:", error);
      // For other errors, try to return cached/stored user
      if (verificationCache.user) {
        return verificationCache.user;
      }
      const storedUser = getUser();
      if (storedUser) {
        return storedUser;
      }
    }
    return null;
  }
};

export function getUserRole() {
  const user = getUser();
  return user?.role || null;
}

export function isAuthenticated() {
  // Check if we have both user data and token
  const user = getUser();
  const token = getToken();
  return user !== null && token !== null;
}

/**
 * Check if user is authenticated and has a valid session
 * This performs a server-side verification
 * @returns {Promise<boolean>}
 */
export async function isAuthenticatedWithSession() {
  const user = await verifySession();
  return user !== null;
}

// Normalize role for comparison (handles "super admin" vs "super_admin")
function normalizeRole(role) {
  if (!role) return null;
  return role.toLowerCase().replace(/\s+/g, "_");
}

export function requireRole(allowedRoles) {
  const user = getUser();
  if (!user) return false;

  // Normalize both user role and allowed roles for comparison
  const userRoleNormalized = normalizeRole(user.role);
  const allowedRolesNormalized = allowedRoles.map((r) => normalizeRole(r));

  // Check if normalized role matches
  if (allowedRolesNormalized.includes(userRoleNormalized)) {
    return true;
  }

  // Special case: "employee" should also match "support employee"
  if (
    allowedRolesNormalized.includes("employee") &&
    (userRoleNormalized === "employee" ||
      userRoleNormalized === "support_employee")
  ) {
    return true;
  }

  // Special case: "support employee" should also match "employee"
  if (
    allowedRolesNormalized.includes("support_employee") &&
    (userRoleNormalized === "employee" ||
      userRoleNormalized === "support_employee")
  ) {
    return true;
  }

  return false;
}
