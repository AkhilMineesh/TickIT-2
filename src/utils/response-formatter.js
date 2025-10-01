export function formatTicketResponse(pipelineResult, userMessage) {
    const { action, requestBody, result } = pipelineResult
    
    switch (action) {
      case 'create':
        console.log('Creation Formatting Chosen');
        return formatCreateResponse(requestBody, result)
      case 'update':
        console.log('Update Formatting Chosen');
        return formatUpdateResponse(requestBody, result)
      case 'list':
        console.log('List Formatting Chosen');
        return formatListResponse(requestBody, result)
      case 'general':
        console.log('General Formatting Chosen');
        return result.message // Already formatted by self-service
      default:
        console.log('Default Formatting Chosen');
        return `✅ Your request has been processed successfully.`
    }
  }
  
  function formatCreateResponse(request, response) {
    const ticketData = request || {}
    const ticketId = response.data?.id || 'N/A'
    console.log(response.data?.id);
    
    return `**Ticket Creation: Success** 
  
  📋 **Ticket Details:**\n
  • **Ticket ID**: #${ticketId}
  • **Title**: ${ticketData.name || 'Support Request'}
  • **Priority**: ${getPriorityText(ticketData.priority)}\n\n
  • **Status**: ${getStatusText(ticketData.status || 1)}
  • **Assigned Team**: ${getTeamText(ticketData._groups_id_assign)}
  
  ⏱️ **Expected Response Time**: ${getResponseTime(ticketData.urgency)}\n
  
  💡 **Next Steps:**
  Our team will review your ticket and contact you shortly. You can reference Ticket #${ticketId} in future communications.`
  }
  
  function formatUpdateResponse(result, userMessage) {
    const ticketData = result.glpi_response || result.data || {}
    const ticketId = ticketData.id || 'the ticket'
    const newStatus = getStatusText(ticketData.status)
    
    return `✏️ **Ticket Updated Successfully!**
  
  ✅ **Update Confirmed:**
  • **Ticket**: #${ticketId}
  • **New Status**: ${newStatus}
  • **Update Type**: ${getUpdateType(userMessage)}
  
  📝 **Update Details:**
  ${ticketData.content ? `"${ticketData.content.substring(0, 100)}..."` : 'Status change applied successfully.'}
  
  🔄 **Next Steps:**
  The ticket has been updated in our system. You'll be notified of any further changes.`
  }
  
  function formatListResponse(result, userMessage) {
    const glpiData = result.glpi_response || result.data || {}
    const tickets = glpiData.data || []
    const totalCount = glpiData.totalcount || tickets.length
    
    if (tickets.length === 0) {
      return `🔍 **No Tickets Found**
  
  📊 **Search Results:**
  No tickets matching your criteria were found.
  
  💡 **Suggestions:**
  • Try different search terms
  • Check if you're looking in the correct status (open/closed)
  • Contact support if you believe there should be tickets`
    }
    
    let message = `📋 **Ticket Search Results**
  
  📊 **Found ${totalCount} Ticket${totalCount !== 1 ? 's' : ''}:**
  
  ${tickets.slice(0, 5).map((ticket, index) => {
    const ticketId = ticket['2'] || ticket.id || 'N/A'
    const title = ticket['1'] || ticket.name || 'No title'
    const status = getStatusText(ticket['12'] || ticket.status)
    const urgency = getUrgencyText(ticket['13'] || ticket.urgency)
    
    return `🎫 **Ticket #${ticketId}**
    📝 ${title}
    📊 Status: ${status} | ⚡ Urgency: ${urgency}
    ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`
  }).join('\n\n')}`
  
    if (totalCount > 5) {
      message += `\n\n📖 ...and ${totalCount - 5} more tickets. Use specific ticket numbers for detailed view.`
    }
    
    return message
  }
  
  // Helper functions for text formatting
  function getStatusText(statusCode) {
    const statusMap = {
      '1': '🆕 New',
      '2': '🔄 Processing (Assigned)',
      '3': '📅 Processing (Planned)',
      '4': '⏸️ Pending',
      '5': '✅ Solved',
      '6': '🔒 Closed'
    }
    return statusMap[statusCode] || 'Unknown'
  }
  
  function getPriorityText(priorityCode) {
    const priorityMap = {
      '1': '🔹 Very Low',
      '2': '🔸 Low', 
      '3': '🔶 Medium',
      '4': '🔺 High',
      '5': '🔻 Very High',
      '6': '🚨 Major'
    }
    return priorityMap[priorityCode] || 'Medium'
  }
  
  function getUrgencyText(urgencyCode) {
    const urgencyMap = {
      '1': '🐌 Very Low',
      '2': '🚶 Low',
      '3': '🚗 Medium', 
      '4': '🚑 High',
      '5': '🔥 Very High'
    }
    return urgencyMap[urgencyCode] || 'Medium'
  }
  
  function getTeamText(teamId) {
    const teamMap = {
      '1': '🌐 Network Team',
      '2': '💻 Software Team',
      '3': '🔧 Hardware Team'
    }
    return teamMap[teamId] || 'Support Team'
  }
  
  function getResponseTime(urgency) {
    const timeMap = {
      '1': 'Within 3 business days',
      '2': 'Within 24 hours', 
      '3': 'Within 8 hours',
      '4': 'Within 2 hours',
      '5': 'Within 30 minutes'
    }
    return timeMap[urgency] || 'Within 8 hours'
  }
  
  function getUpdateType(userMessage) {
    if (!userMessage || typeof userMessage !== 'string') {
      return 'General Update'; // fallback if not a string
    }
  
    const lower = userMessage.toLowerCase();
    if (lower.includes('status')) return 'Status Change';
    if (lower.includes('comment') || lower.includes('note')) return 'Additional Comments';
    if (lower.includes('priority') || lower.includes('urgent')) return 'Priority Update';
    return 'General Update';
  }
  