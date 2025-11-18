// Authentication utility functions for localStorage management

const USER_STORAGE_KEY = 'tickit_user';

export function storeUser(userData) {
  if (typeof window === 'undefined') return;
  
  const userInfo = {
    user_id: userData.user_id,
    role: userData.role,
    glpi_id: userData.glpi_id,
    email: userData.email,
    full_name: userData.full_name
  };
  
  localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(userInfo));
}

export function getUser() {
  if (typeof window === 'undefined') return null;
  
  try {
    const stored = localStorage.getItem(USER_STORAGE_KEY);
    return stored ? JSON.parse(stored) : null;
  } catch (error) {
    console.error('Error reading user from localStorage:', error);
    return null;
  }
}

export function clearUser() {
  if (typeof window === 'undefined') return;
  localStorage.removeItem(USER_STORAGE_KEY);
}

export function getUserRole() {
  const user = getUser();
  return user?.role || null;
}

export function isAuthenticated() {
  return getUser() !== null;
}

export function requireRole(allowedRoles) {
  const user = getUser();
  if (!user) return false;
  return allowedRoles.includes(user.role);
}

