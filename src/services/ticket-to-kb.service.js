/**
 * Service to convert resolved tickets to Knowledge Base articles
 */

/**
 * Convert a ticket to a knowledge base article format
 * @param {Object} ticket - Ticket object
 * @param {Object} options - Additional options
 * @returns {Object} Article data ready for KB creation
 */
export function convertTicketToKBArticle(ticket, source = 'solman_tickets', options = {}) {
  if (!ticket) {
    throw new Error('Ticket is required');
  }

  // Handle different ticket formats based on source
  const isGLPITicket = source === 'ticket_details' || !source || source === 'GLPI' || source === 'Email' || source === 'Chat' || source === 'Helpdesk';
  
  if (isGLPITicket) {
    // GLPI ticket format (from ticket_details table)
    const title = ticket.name || `Resolved: ${ticket.itilcategory_label || 'Ticket'} #${ticket.id || 'N/A'}`;
    const description = ticket.content || '';
    const resolution = ticket.resolution || ticket.resolution_notes || '';
    const category = ticket.itilcategory_label || 'General';
    const priority = ticket.priority_label || '';
    const requester = ticket.users?.full_name || ticket._users_requester_label || '';

    // Build article content from GLPI ticket information
    let content = `## Problem Description\n\n${description}\n\n`;

    // Add resolution steps as a separate section if they exist
    if (resolution && options.includeResolutionSteps) {
      content += `## Resolution Steps\n\n${resolution}\n\n`;
      // Don't add Solution section with resolution - keep it separate
    } else if (resolution && !options.includeResolutionSteps) {
      // If resolution exists but we're not including steps separately, add as Solution
      content += `## Solution\n\n${resolution}\n\n`;
    }

    // Add ticket metadata as reference
    content += `---\n\n*Article created from Ticket #${ticket.id || 'N/A'}*\n`;

    // Generate summary from description ONLY (not resolution steps)
    const summary = description
      ? description.substring(0, 200).replace(/\n/g, ' ').trim() + (description.length > 200 ? '...' : '')
      : `Resolved ticket: ${title}`;

    // Build tags from GLPI ticket metadata
    const tags = [];
    if (category) tags.push(category.toLowerCase().replace(/\s+/g, '-'));
    if (priority) tags.push(priority.toLowerCase().replace(/\s+/g, '-'));
    if (resolution) tags.push('solution', 'resolved');
    tags.push('ticket-resolution', 'glpi');

    // Remove duplicates and empty tags
    const uniqueTags = [...new Set(tags.filter(tag => tag && tag.trim()))];

    return {
      title: options.title || title,
      content: options.content || content,
      summary: options.summary || summary,
      category: options.category || category || 'General',
      tags: options.tags || uniqueTags,
      status: options.status || 'draft',
      created_by: options.created_by || null,
      metadata: {
        source_ticket_id: ticket.id,
        source_ticket_title: ticket.name || title,
        source_ticket_table: 'ticket_details',
        resolved_at: new Date().toISOString(),
      }
    };
  } else {
    // Solman ticket format (from solman_tickets table)
    const title = ticket.title || `Resolved: ${ticket.incident_type || 'Ticket'} #${ticket.id || 'N/A'}`;
    const description = ticket.description || '';
    const resolution = ticket.resolution || ticket.resolution_notes || '';
    const category = ticket.category || 'General';
    const component = ticket.component || '';
    const systemId = ticket.system_id || '';
    const incidentType = ticket.incident_type || '';

    // Build article content from ticket information
    let content = `## Problem Description\n\n${description}\n\n`;

    // Add resolution steps as a separate section if they exist
    if (resolution && options.includeResolutionSteps) {
      content += `## Resolution Steps\n\n${resolution}\n\n`;
      // Don't add Solution section with resolution - keep it separate
    } else if (resolution && !options.includeResolutionSteps) {
      // If resolution exists but we're not including steps separately, add as Solution
      content += `## Solution\n\n${resolution}\n\n`;
    }

    // Add additional context
    if (component || systemId) {
      content += `## System Information\n\n`;
      if (component) content += `- **Component:** ${component}\n`;
      if (systemId) content += `- **System ID:** ${systemId}\n`;
      if (incidentType) content += `- **Incident Type:** ${incidentType}\n`;
      content += `\n`;
    }

    // Add ticket metadata as reference
    content += `---\n\n*Article created from Ticket #${ticket.id || 'N/A'}*\n`;

    // Generate summary from description ONLY (not resolution steps)
    const summary = description
      ? description.substring(0, 200).replace(/\n/g, ' ').trim() + (description.length > 200 ? '...' : '')
      : `Resolved ticket: ${title}`;

    // Build tags from ticket metadata
    const tags = [];
    if (category) tags.push(category.toLowerCase());
    if (component) tags.push(component.toLowerCase());
    if (incidentType) tags.push(incidentType.toLowerCase().replace(/\s+/g, '-'));
    if (resolution) tags.push('solution', 'resolved');
    tags.push('ticket-resolution', 'solman');

    // Remove duplicates and empty tags
    const uniqueTags = [...new Set(tags.filter(tag => tag && tag.trim()))];

    return {
      title: options.title || title,
      content: options.content || content,
      summary: options.summary || summary,
      category: options.category || category || 'General',
      tags: options.tags || uniqueTags,
      status: options.status || 'draft',
      created_by: options.created_by || null,
      metadata: {
        source_ticket_id: ticket.id,
        source_ticket_title: ticket.title,
        source_ticket_table: 'solman_tickets',
        resolved_at: new Date().toISOString(),
      }
    };
  }
}

/**
 * Format ticket data for KB article preview
 * @param {Object} ticket - Ticket object
 * @returns {Object} Formatted article preview
 */
export function previewTicketAsKBArticle(ticket) {
  const article = convertTicketToKBArticle(ticket);
  
  return {
    ...article,
    preview: true,
    ticket_reference: {
      id: ticket.id,
      title: ticket.title,
      status: ticket.status,
      category: ticket.category,
      priority: ticket.priority,
      resolution: ticket.resolution || ticket.resolution_notes,
    }
  };
}

