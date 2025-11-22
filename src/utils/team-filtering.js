/**
 * Team-based filtering utilities
 * 
 * Teams:
 * - 1: Network Team
 * - 2: Software Team
 * - 3: Hardware Team
 */

/**
 * Map ITIL categories to team IDs
 */
export const CATEGORY_TO_TEAM = {
  // Network Team (1)
  1: 1,  // VPN Access
  2: 1,  // Network Issues
  5: 1,  // Phone/Telecom
  8: 1,  // Server Issues
  
  // Software Team (2)
  3: 2,  // Software Installation
  6: 2,  // Permissions & Access
  7: 2,  // Database Issues
  9: 2,  // Security Incidents
  10: 2, // Application Access/Onboarding
  11: 2, // System Integration
  12: 2, // General IT
  
  // Hardware Team (3)
  4: 3,  // Hardware Repair
};

/**
 * Get team ID from user
 * Supports:
 * - user_id prefix: "admin_software" → team_id 2
 * - team_id field: direct team assignment
 * - role check: "support employee" with team_id
 */
export function getUserTeamId(user) {
  if (!user) return null;
  
  // Check if user_id has team prefix (e.g., "admin_software", "admin_network")
  if (user.user_id) {
    const userIdLower = user.user_id.toLowerCase();
    if (userIdLower.includes('_network')) return 1;
    if (userIdLower.includes('_software')) return 2;
    if (userIdLower.includes('_hardware')) return 3;
  }
  
  // Check team_id field
  if (user.team_id) {
    return user.team_id;
  }
  
  return null;
}

/**
 * Get team ID from ticket category
 */
export function getTeamIdFromCategory(categoryId) {
  return CATEGORY_TO_TEAM[categoryId] || null;
}

/**
 * Check if user can view ticket based on team
 * - Regular admins (no team_id, no prefix) can see all tickets
 * - Team-specific admins/support employees can only see their team's tickets
 */
export function canUserViewTicket(user, ticket) {
  const userTeamId = getUserTeamId(user);
  
  // Regular admin (no team restriction) can see all tickets
  if (!userTeamId) {
    return true;
  }
  
  // Get ticket's team assignment
  const ticketTeamId = ticket._groups_id_assign || ticket._groups_assign_id;
  
  // If ticket has team assignment, check if it matches user's team
  if (ticketTeamId) {
    return ticketTeamId === userTeamId;
  }
  
  // If ticket doesn't have team assignment, check by category
  const categoryId = ticket.itilcategories_id || ticket.itilcategory_id;
  if (categoryId) {
    const categoryTeamId = getTeamIdFromCategory(categoryId);
    return categoryTeamId === userTeamId;
  }
  
  // For Solman tickets, check category field
  if (ticket.category) {
    const categoryLower = ticket.category.toLowerCase();
    
    // Network Team (1)
    if (userTeamId === 1 && (categoryLower.includes('network') || categoryLower.includes('vpn') || categoryLower.includes('server') || categoryLower.includes('infrastructure'))) {
      return true;
    }
    
    // Software Team (2) - includes "General IT" as fallback
    if (userTeamId === 2 && (
      categoryLower.includes('software') || 
      categoryLower.includes('application') || 
      categoryLower.includes('database') || 
      categoryLower.includes('security') ||
      categoryLower.includes('general it') ||
      categoryLower.includes('it general') ||
      categoryLower.includes('general')
    )) {
      return true;
    }
    
    // Hardware Team (3)
    if (userTeamId === 3 && categoryLower.includes('hardware')) {
      return true;
    }
    
    // If category doesn't match user's team, deny access
    if (userTeamId) {
      return false;
    }
  }
  
  // Default: allow if no team info available (fallback for regular admins)
  return !userTeamId;
}

/**
 * Check if user can resolve ticket based on team
 * Team-specific admins and support employees can resolve tickets from their team
 */
export function canUserResolveTicket(user, ticket) {
  if (!user) return false;
  
  // Get user's team ID
  const userTeamId = getUserTeamId(user);
  if (!userTeamId) {
    return false; // Regular admins (no team) cannot resolve
  }
  
  // Only support employees can resolve tickets (not admins)
  if (user.role !== 'support employee') {
    return false;
  }
  
  // Check if ticket belongs to user's team
  return canUserViewTicket(user, ticket);
}

/**
 * Check if user can reassign already assigned tickets
 * Regular admins (no team) can reassign any ticket
 * Team-specific admins can reassign tickets in their team
 */
export function canUserReassignTicket(user, ticket) {
  if (!user) return false;
  
  // Only admins can reassign
  if (user.role !== 'admin') {
    return false;
  }
  
  // Get user's team ID first
  const userTeamId = getUserTeamId(user);
  
  // Team-specific admins can reassign tickets in their team
  // They can reassign if they can view the ticket (ticket belongs to their team via category/group)
  // This allows reassigning even if ticket is not explicitly assigned to team or user
  if (userTeamId) {
    return canUserViewTicket(user, ticket);
  }
  
  // Regular admins (no team) can reassign tickets that are assigned to a team or user
  // Check if ticket is assigned to a team (group assignment)
  const hasTeamAssignment = ticket._groups_assign_id || ticket.group_assigned_id || ticket._groups_id_assign;
  
  // Check if ticket is assigned to a user
  const isUserAssigned = 
    ticket._users_id_assign || 
    ticket.assigned_to_user_id || 
    ticket._users_id_observer ||
    ticket.assigned_to ||
    ticket.assigned_user_id;
  
  // Regular admin can reassign if ticket has some assignment (team or user)
  return hasTeamAssignment || isUserAssigned;
}

/**
 * Get filter for tickets based on user's team
 * Returns Supabase query filter or null (for all tickets)
 */
export function getTeamFilterForUser(user) {
  const userTeamId = getUserTeamId(user);
  
  // Regular admin (no team restriction) - no filter
  if (!userTeamId) {
    return null;
  }
  
  // Return filter for user's team
  return {
    _groups_id_assign: userTeamId,
    // Also filter by category-based team mapping if needed
  };
}

