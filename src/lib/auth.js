// Authentication utility functions for localStorage management

const USER_STORAGE_KEY = "tickit_user";

export function storeUser(userData) {
  if (typeof window === "undefined") return;

  // Store all user data (password_hash should already be excluded before calling this)
  // Remove password_hash if it somehow exists
  const { password_hash, ...userInfo } = userData;

  localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(userInfo));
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

export function clearUser() {
  if (typeof window === "undefined") return;
  localStorage.removeItem(USER_STORAGE_KEY);
}

export function getUserRole() {
  const user = getUser();
  return user?.role || null;
}

export function isAuthenticated() {
  return getUser() !== null;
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
