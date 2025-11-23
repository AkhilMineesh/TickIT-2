/**
 * Team Filtering Utility
 * 
 * Provides functions for determining user team membership and ticket visibility
 * based on team assignments.
 */

/**
 * Get the team ID for a user
 * Supports:
 * - Direct team_id field
 * - user_id prefix (e.g., "admin_software" -> team 2)
 * 
 * @param {Object} user - User object
 * @returns {number|null} Team ID or null if no team assigned
 */
export function getUserTeamId(user) {
  if (!user) return null;

  // Check for direct team_id field
  if (user.team_id) {
    return Number(user.team_id);
  }

  // Check user_id prefix for team-specific admins
  if (user.user_id) {
    const userId = user.user_id.toLowerCase();
    
    // Network team (team 1)
    if (userId.includes('network') || userId.includes('_network')) {
      return 1;
    }
    
    // Software team (team 2)
    if (userId.includes('software') || userId.includes('_software')) {
      return 2;
    }
    
    // Hardware team (team 3)
    if (userId.includes('hardware') || userId.includes('_hardware')) {
      return 3;
    }
  }

  return null;
}

/**
 * Check if a user can view a specific ticket
 * 
 * Rules:
 * - Regular admins (no team_id, no prefix) can view all tickets
 * - Team-specific admins and support employees can only view tickets assigned to their team
 * 
 * @param {Object} user - User object
 * @param {Object} ticket - Ticket object
 * @returns {boolean} True if user can view the ticket
 */
export function canUserViewTicket(user, ticket) {
  if (!user || !ticket) return false;

  const userTeamId = getUserTeamId(user);
  
  // Regular admins (no team) can view all tickets
  if (!userTeamId) {
    return true;
  }

  // Team-specific users can only view tickets assigned to their team
  // Check various team assignment fields
  const ticketTeamId = 
    ticket._groups_assign_id || 
    ticket.group_assigned_id || 
    ticket._groups_id_assign;

  if (ticketTeamId) {
    return Number(ticketTeamId) === userTeamId;
  }

  // If no explicit team assignment, check category-based matching
  // This is a fallback for tickets without explicit team assignment
  const category = ticket.category || ticket.itilcategory_label || '';
  const categoryLower = category.toLowerCase();

  // Network team categories
  if (userTeamId === 1) {
    return categoryLower.includes('network') || 
           categoryLower.includes('vpn') || 
           categoryLower.includes('wifi') || 
           categoryLower.includes('internet') ||
           categoryLower.includes('server') ||
           categoryLower.includes('telecom');
  }

  // Software team categories
  if (userTeamId === 2) {
    return categoryLower.includes('software') || 
           categoryLower.includes('application') || 
           categoryLower.includes('permission') || 
           categoryLower.includes('access') ||
           categoryLower.includes('database') ||
           categoryLower.includes('security') ||
           categoryLower.includes('integration') ||
           categoryLower.includes('general it') ||
           categoryLower.includes('general');
  }

  // Hardware team categories
  if (userTeamId === 3) {
    return categoryLower.includes('hardware') || 
           categoryLower.includes('laptop') || 
           categoryLower.includes('printer') || 
           categoryLower.includes('monitor') ||
           categoryLower.includes('peripheral');
  }

  // Default: if no team match, don't show
  return false;
}

/**
 * Get team filter for Supabase query based on user
 * 
 * @param {Object} user - User object
 * @returns {Object|null} Filter object for Supabase query or null if no filter needed
 */
export function getTeamFilterForUser(user) {
  const userTeamId = getUserTeamId(user);
  
  // Regular admins (no team) don't need filtering
  if (!userTeamId) {
    return null;
  }

  // Return filter for team-specific users
  return {
    _groups_assign_id: userTeamId,
  };
}

