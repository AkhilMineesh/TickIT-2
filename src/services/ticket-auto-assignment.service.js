/**
 * Ticket Auto-Assignment Service
 * 
 * Intelligently assigns unassigned tickets to the appropriate resolution team
 * using NLP analysis, urgency/impact assessment, and historical patterns.
 * 
 * Teams:
 * - 1: Network Team (VPN, Network Issues, Server Issues, Phone/Telecom)
 * - 2: Software Team (Software Installation, Permissions, Database, Security, Applications, General IT)
 * - 3: Hardware Team (Hardware Repair, Laptops, Printers, Monitors, Peripherals)
 */

import { openai } from '@/lib/openai';
import { createClient } from '@supabase/supabase-js';

// Initialize Supabase client
const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

class TicketAutoAssignmentService {
  constructor() {
    this.ticketDetailsTable = 'ticket_details';
    this.solmanTicketsTable = 'solman_tickets';
  }

  /**
   * Analyze ticket content using NLP and assign to appropriate team
   * @param {Object} ticket - Ticket object (GLPI or Solman format)
   * @param {string} ticketSource - 'glpi' or 'solman'
   * @returns {Promise<Object>} Assignment result with team_id, confidence, and reasoning
   */
  async assignTicketToTeam(ticket, ticketSource = 'glpi') {
    try {
      console.log(`🤖 Analyzing ticket for auto-assignment (source: ${ticketSource})...`);
      console.log(`   Ticket ID: ${ticket.id || 'new'}`);
      console.log(`   Title: ${ticket.name || ticket.title || 'N/A'}`);

      // Extract ticket information
      const ticketContent = this.extractTicketContent(ticket, ticketSource);
      const urgency = this.extractUrgency(ticket, ticketSource);
      const impact = this.extractImpact(ticket, ticketSource);
      const categoryId = this.extractCategoryId(ticket, ticketSource);

      // Get historical patterns (similar tickets)
      const historicalPatterns = await this.getHistoricalPatterns(ticketContent, categoryId);

      // Use NLP to analyze and assign team
      const assignment = await this.analyzeWithNLP({
        title: ticket.name || ticket.title || '',
        content: ticketContent,
        urgency,
        impact,
        categoryId,
        historicalPatterns,
      });

      console.log(`✅ Auto-assignment result: Team ${assignment.team_id} (${assignment.team_name})`);
      console.log(`   Confidence: ${assignment.confidence}%`);
      console.log(`   Reasoning: ${assignment.reasoning}`);

      return assignment;
    } catch (error) {
      console.error(`❌ Error in auto-assignment:`, error);
      // Fallback to category-based assignment
      const fallback = this.fallbackAssignment(ticket, ticketSource);
      console.log(`⚠️  Using fallback assignment: Team ${fallback.team_id}`);
      return fallback;
    }
  }

  /**
   * Extract ticket content for analysis
   */
  extractTicketContent(ticket, source) {
    if (source === 'solman') {
      return `${ticket.title || ''}\n${ticket.description || ''}\n${ticket.category || ''}`.trim();
    }
    // GLPI format
    return `${ticket.name || ''}\n${ticket.content || ''}`.trim();
  }

  /**
   * Extract urgency value
   */
  extractUrgency(ticket, source) {
    if (source === 'solman') {
      // Map Solman priority to urgency
      const priorityMap = {
        'Low': 2,
        'Medium': 3,
        'High': 4,
        'Critical': 5,
      };
      return priorityMap[ticket.priority] || 3;
    }
    // GLPI format
    return ticket.urgency_id || ticket.urgency || 3;
  }

  /**
   * Extract impact value
   */
  extractImpact(ticket, source) {
    if (source === 'solman') {
      // Estimate from priority (since Solman doesn't have impact field)
      const priorityMap = {
        'Low': 2,
        'Medium': 3,
        'High': 4,
        'Critical': 5,
      };
      return priorityMap[ticket.priority] || 3;
    }
    // GLPI format
    return ticket.impact_id || ticket.impact || 3;
  }

  /**
   * Extract category ID
   */
  extractCategoryId(ticket, source) {
    if (source === 'solman') {
      // Map Solman category to ITIL category ID
      return this.mapSolmanCategoryToITIL(ticket.category);
    }
    // GLPI format
    return ticket.itilcategory_id || ticket.itilcategories_id || null;
  }

  /**
   * Map Solman category to ITIL category ID
   */
  mapSolmanCategoryToITIL(category) {
    if (!category) return null;
    const categoryLower = category.toLowerCase();
    
    const mapping = {
      'network': 2,
      'vpn': 1,
      'server': 8,
      'telecom': 5,
      'software': 3,
      'application': 10,
      'permissions': 6,
      'database': 7,
      'security': 9,
      'integration': 11,
      'hardware': 4,
      'general': 12,
      'general it': 12,
    };

    for (const [key, value] of Object.entries(mapping)) {
      if (categoryLower.includes(key)) {
        return value;
      }
    }

    return 12; // Default to General IT
  }

  /**
   * Get historical patterns from similar tickets
   */
  async getHistoricalPatterns(ticketContent, categoryId) {
    try {
      // Search for similar tickets in the last 90 days
      const ninetyDaysAgo = new Date();
      ninetyDaysAgo.setDate(ninetyDaysAgo.getDate() - 90);

      let query = supabase
        .from(this.ticketDetailsTable)
        .select('_groups_assign_id, itilcategory_id, status_label, urgency_id, impact_id')
        .gte('created_at', ninetyDaysAgo.toISOString())
        .not('_groups_assign_id', 'is', null)
        .limit(100);

      // Filter by category if available
      if (categoryId) {
        query = query.eq('itilcategory_id', categoryId);
      }

      const { data, error } = await query;

      if (error || !data || data.length === 0) {
        return null;
      }

      // Analyze patterns
      const teamAssignments = {};
      data.forEach(ticket => {
        const teamId = ticket._groups_assign_id;
        teamAssignments[teamId] = (teamAssignments[teamId] || 0) + 1;
      });

      // Find most common team assignment for this category
      const mostCommonTeam = Object.keys(teamAssignments).reduce((a, b) =>
        teamAssignments[a] > teamAssignments[b] ? a : b
      );

      return {
        mostCommonTeam: parseInt(mostCommonTeam),
        distribution: teamAssignments,
        sampleSize: data ? data.length : 0,
      };
    } catch (error) {
      console.warn('⚠️  Error fetching historical patterns:', error.message);
      return null;
    }
  }

  /**
   * Use NLP (OpenAI) to analyze ticket and determine team assignment
   */
  async analyzeWithNLP({ title, content, urgency, impact, categoryId, historicalPatterns }) {
    const prompt = `
You are an IT support ticket routing system. Analyze the following ticket and determine which resolution team should handle it.

TICKET INFORMATION:
Title: "${title}"
Content: "${content.substring(0, 1000)}" ${content.length > 1000 ? '(truncated)' : ''}
Urgency: ${urgency}/5 (1=very low, 5=very high)
Impact: ${impact}/5 (1=very low, 5=very high)
Category ID: ${categoryId || 'Not specified'}

AVAILABLE TEAMS:
1 = Network Team
   - VPN Access, Network Issues, Internet/Connectivity, WiFi, Server Infrastructure, Phone/Telecom
   - Keywords: VPN, network, server, wifi, internet, connectivity, firewall, router, switch, telecom, phone
   
2 = Software Team (DEFAULT for ambiguous cases)
   - Software Installation, Applications, Permissions & Access, Database Issues, Security Incidents
   - Application Access/Onboarding, System Integration, General IT, Password Resets
   - Keywords: software, application, app, permission, access, database, security, password, login, authentication, integration
   
3 = Hardware Team
   - Hardware Repair, Laptops, Printers, Monitors, Peripherals, Physical Equipment
   - Keywords: laptop, printer, monitor, keyboard, mouse, hardware, physical, device, equipment, broken, repair

${historicalPatterns ? `
HISTORICAL PATTERNS (last 90 days):
- Most common team for similar tickets: Team ${historicalPatterns.mostCommonTeam}
- Distribution: ${JSON.stringify(historicalPatterns.distribution)}
- Sample size: ${historicalPatterns.sampleSize} tickets
` : ''}

ANALYSIS REQUIREMENTS:
1. Analyze the ticket title and content carefully
2. Identify the primary technical domain (Network, Software, or Hardware)
3. Consider urgency and impact when multiple teams could handle it
4. Use historical patterns as a secondary signal (don't blindly follow if context suggests otherwise)
5. Default to Software Team (2) for ambiguous cases or General IT

Respond with ONLY valid JSON in this exact format:
{
  "team_id": 1,
  "team_name": "Network Team",
  "confidence": 85,
  "reasoning": "Brief explanation of why this team was chosen",
  "suggested_category_id": 1
}

team_id must be 1, 2, or 3.
confidence should be 0-100 (percentage of confidence in the assignment).
suggested_category_id should be the ITIL category ID (1-12) if different from provided.
    `.trim();

    try {
      const response = await openai.chat.completions.create({
        model: 'gpt-4o-mini', // Using cost-effective model
        temperature: 0.2, // Low temperature for consistent assignments
        messages: [{ role: 'user', content: prompt }],
        max_tokens: 300,
      });

      const content = response.choices[0].message.content.trim();

      // Extract JSON from response
      const jsonMatch = content.match(/\{[\s\S]*\}/);
      if (!jsonMatch) {
        throw new Error('No JSON found in AI response');
      }

      let parsed = JSON.parse(jsonMatch[0]);

      // Validate and normalize
      if (![1, 2, 3].includes(parsed.team_id)) {
        console.warn('⚠️  Invalid team_id from AI, defaulting to 2 (Software Team)');
        parsed.team_id = 2;
        parsed.team_name = 'Software Team';
      }

      // Map team_id to team_name if not provided
      const teamNames = {
        1: 'Network Team',
        2: 'Software Team',
        3: 'Hardware Team',
      };
      parsed.team_name = parsed.team_name || teamNames[parsed.team_id];

      // Ensure confidence is within range
      parsed.confidence = Math.max(0, Math.min(100, parsed.confidence || 50));

      // Set default reasoning if missing
      parsed.reasoning = parsed.reasoning || 'Auto-assigned based on content analysis';

      return parsed;
    } catch (error) {
      console.error('❌ NLP analysis failed:', error);
      throw error;
    }
  }

  /**
   * Fallback assignment based on category mapping
   */
  fallbackAssignment(ticket, source) {
    const categoryId = this.extractCategoryId(ticket, source);

    // Category to Team mapping
    const categoryToTeam = {
      1: 1,  // VPN Access → Network Team
      2: 1,  // Network Issues → Network Team
      5: 1,  // Phone/Telecom → Network Team
      8: 1,  // Server Issues → Network Team
      3: 2,  // Software Installation → Software Team
      6: 2,  // Permissions & Access → Software Team
      7: 2,  // Database Issues → Software Team
      9: 2,  // Security Incidents → Software Team
      10: 2, // Application Access/Onboarding → Software Team
      11: 2, // System Integration → Software Team
      12: 2, // General IT → Software Team (default)
      4: 3,  // Hardware Repair → Hardware Team
    };

    const teamId = categoryToTeam[categoryId] || 2; // Default to Software Team

    return {
      team_id: teamId,
      team_name: ['', 'Network Team', 'Software Team', 'Hardware Team'][teamId],
      confidence: 50,
      reasoning: `Fallback assignment based on category ${categoryId}`,
      suggested_category_id: categoryId,
    };
  }

  /**
   * Update ticket with team assignment
   * @param {number} ticketId - Ticket ID
   * @param {Object} assignment - Assignment result from assignTicketToTeam
   * @param {string} ticketSource - 'glpi' or 'solman'
   * @returns {Promise<Object>} Update result
   */
  async updateTicketAssignment(ticketId, assignment, ticketSource = 'glpi') {
    try {
      // For Solman tickets, the schema doesn't support team assignment fields
      // Just log the assignment and return success without updating DB
      if (ticketSource === 'solman') {
        console.log(`✅ Determined team assignment for Solman ticket ${ticketId}: Team ${assignment.team_id} (${assignment.team_name})`);
        console.log(`   Note: Solman schema doesn't support team assignment fields. Assignment info returned in API response.`);
        return {
          success: true,
          ticket_id: ticketId,
          team_id: assignment.team_id,
          team_name: assignment.team_name,
          note: 'Assignment determined but not stored (Solman schema limitation)',
        };
      }

      // For GLPI tickets (ticket_details), update the database
      const updateData = {
        _groups_assign_id: assignment.team_id,
        _groups_assign_label: assignment.team_name,
        updated_at: new Date().toISOString(),
      };

      // Update category if suggested
      if (assignment.suggested_category_id) {
        updateData.itilcategory_id = assignment.suggested_category_id;
      }

      const { data, error } = await supabase
        .from(this.ticketDetailsTable)
        .update(updateData)
        .eq('id', ticketId)
        .select()
        .single();

      if (error) {
        throw error;
      }

      console.log(`✅ Updated ticket ${ticketId} with team assignment: Team ${assignment.team_id}`);

      return {
        success: true,
        ticket_id: ticketId,
        team_id: assignment.team_id,
        team_name: assignment.team_name,
        data,
      };
    } catch (error) {
      console.error(`❌ Error updating ticket assignment:`, error);
      return {
        success: false,
        ticket_id: ticketId,
        error: error.message,
      };
    }
  }

  /**
   * Main function: Check ticket and auto-assign if needed
   * @param {Object} ticket - Ticket object
   * @param {string} ticketSource - 'glpi' or 'solman'
   * @returns {Promise<Object>} Assignment result
   */
  async checkAndAssign(ticket, ticketSource = 'glpi') {
    // Check if ticket already has team assignment
    const existingTeamId = ticket._groups_assign_id || ticket.group_assigned_id;
    
    if (existingTeamId && existingTeamId !== 0 && existingTeamId !== 1) {
      // Ticket already has a meaningful team assignment
      console.log(`ℹ️  Ticket ${ticket.id} already assigned to team ${existingTeamId}, skipping auto-assignment`);
      return {
        assigned: false,
        reason: 'Already assigned',
        team_id: existingTeamId,
      };
    }

    // Ticket needs assignment - use NLP to determine team
    const assignment = await this.assignTicketToTeam(ticket, ticketSource);
    
    // Update ticket in database if ticket has an ID
    if (ticket.id) {
      const updateResult = await this.updateTicketAssignment(
        ticket.id,
        assignment,
        ticketSource
      );
      
      return {
        assigned: true,
        ...assignment,
        updateResult,
      };
    }

    // For new tickets without ID yet, return assignment info
    return {
      assigned: true,
      ...assignment,
      note: 'Ticket will be assigned when saved',
    };
  }
}

// Export singleton instance
export const ticketAutoAssignment = new TicketAutoAssignmentService();

