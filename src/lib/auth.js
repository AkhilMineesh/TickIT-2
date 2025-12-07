// Authentication utility functions for JWT token and user management
// Note: Functions that use browser APIs (window, localStorage, fetch) should only be used in client components

const USER_STORAGE_KEY = "tickit_user";
const TOKEN_STORAGE_KEY = "tickit_token";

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
}

/**
 * Verify token with server and return user data if valid
 * @returns {Promise<Object|null>} User data if token is valid, null otherwise
 */
export const verifySession = async () => {
  if (typeof window === "undefined") return null;

  const token = getToken();
  if (!token) {
    return null;
  }

  try {
    const response = await fetch("/api/auth/verify", {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`,
      },
      credentials: "include",
    });

    if (!response.ok) {
      // Token is invalid, clear storage
      clearUser();
      return null;
    }

    const data = await response.json();
    if (data.success && data.user) {
      // Update stored user data if needed
      const currentUser = getUser();
      if (!currentUser || currentUser.user_id !== data.user.user_id) {
        storeUser(data.user, token);
      }
      return data.user;
    }

    return null;
  } catch (error) {
    console.error("Error verifying session:", error);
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
