import { openai } from '@/lib/openai'

export async function generateGLPIRequestBody(userMessage, action, requestSource = null, userEmail = null) {
  console.log(`🛠️ Generating GLPI request for action: ${action}, source: ${requestSource}`)
  
  switch (action) {
    case 'create':
      return await generateCreateRequestWithAI(userMessage, userEmail || "test@gmail.com", requestSource)
      
    case 'update':
      // Extract ticket ID from message with better pattern matching
      const ticketIdMatch = userMessage.match(/#(\d+)/) || 
                           userMessage.match(/(?:ticket|issue)[^\d]*(\d+)/i) || 
                           userMessage.match(/\b(\d{2,})\b/) // match numbers with 2+ digits
      const ticketId = ticketIdMatch ? parseInt(ticketIdMatch[1]) : null
      
      // Smart status detection from message content
      let status = 2; // default to processing
      const messageLower = userMessage.toLowerCase()
      
      if (messageLower.includes('solve') || messageLower.includes('resolv')) status = 4
      if (messageLower.includes('close') || messageLower.includes('done')) status = 5
      if (messageLower.includes('pending') || messageLower.includes('waiting')) status = 3
      if (messageLower.includes('cancel')) status = 6
      if (messageLower.includes('new')) status = 1
      
      return {
        id: ticketId,
        status: status,
        content: `Update via AI: ${userMessage}`
      }

    case 'list':
      const lower = userMessage.toLowerCase()
      const params = { is_deleted: 0 }
      
      if (lower.includes('open')) params.status = 'notclosed'
      else if (lower.includes('close')) params.status = '5' 
      else if (lower.includes('pending')) params.status = '3'
      else params.status = 'notclosed' // default to open tickets
      
      return params
      
    default:
      return { content: userMessage }
  }
}

async function generateCreateRequestWithAI(userMessage, userEmail, requestSource = null) {
  const prompt = `
    Analyze this support request and extract ALL ticket properties for GLPI API.

    USER REQUEST: "${userMessage}"
    REQUESTER EMAIL: ${userEmail}

    Extract and return JSON with these EXACT field names and values:

    ### TICKET CONTEXT:
    - name: "Descriptive title (max 80 chars)"
    - content: "Detailed description with context"
    - status: Number (1=new, 2=processing (assigned), 3=processing (planned), 4=pending, 5=solved, 6=closed)
    - requesttypes_id: Number (request source ID: 2=Email, 7=Chat, 8=GLPI Website) 
    - urgency: Number (1=very low, 2=low, 3=medium, 4=high, 5=very high)
    - impact: Number (1=very low, 2=low, 3=medium, 4=high, 5=very high)
    - priority: Number (1=very low, 2=low, 3=medium, 4=high, 5=very high, 6=major)
    - itilcategories_id: Number (category ID based on content)

    ### ACTORS CONTEXT:
    - _users_id_requester: ${userEmail} (requester email)
    - _groups_id_assign: Number (1=Network Team, 2=Software Team, 3=Hardware Team)
    - _users_id_observer: Number (optional: observer user ID)

    ### TECHNICAL CONTEXT:
    - type: Number (1=incident, 2=request)
    - actiontime: Number (estimated minutes to resolve) (cannot be null, assume according to urgency and impact)
    - global_validation: Number (1=waiting, 2=refused, 3=accepted) [approval status]

    ### CATEGORY MAPPING (itilcategories_id):
    1=VPN Access, 2=Network Issues, 3=Software Installation, 4=Hardware Repair,
    5=Phone/Telecom, 6=Permissions & Access, 7=Database Issues, 8=Server Issues,
    9=Security Incidents, 10=Application Access/Onboarding, 11=System Integration, 12=General IT

    ### GROUP MAPPING (_groups_id_assign):
    1=Network Team (VPN, Network, Internet, WiFi, Servers, Telecom)
    2=Software Team (Software, Applications, Permissions, Database, Security, Integration)
    3=Hardware Team (Laptops, Printers, Monitors, Peripherals, Hardware Repair)

    ### URGENCY/IMPACT/PRIORITY LOGIC:
    - urgency: based on time sensitivity ("urgent", "asap", "whenever")
    - impact: based on affected users/systems ("entire team", "only me", "department")
    - priority: calculated from urgency + impact

    Respond with ONLY valid JSON. Example:
    {
      "name": "VPN Authentication Failure - Sales Team Blocked",
      "content": "User reports VPN connection failing with error 619...",
      "status": 1,
      "requesttypes_id": 2,
      "urgency": 5,
      "impact": 4,
      "priority": 6,
      "itilcategories_id": 1,
      "_users_id_requester": "user@company.com",
      "_groups_id_assign": 1,
      "type": 1,
      "actiontime": 45,
      "global_validation": 1
    }
  `

  try {
    const response = await openai.chat.completions.create({
      model: 'gpt-4', // Use GPT-4 for better understanding
      temperature: 0.1,
      messages: [{ role: 'user', content: prompt }],
      max_tokens: 1000,
    })

    const content = response.choices[0].message.content.trim()
    
    // Extract JSON from the response
    const jsonMatch = content.match(/\{[\s\S]*\}/)
    if (jsonMatch) {
      let parsed = JSON.parse(jsonMatch[0])
      
      // Validate and enhance the ticket data
      parsed = validateAndCompleteTicket(parsed, userMessage, userEmail, requestSource)
      console.log('✅ AI-generated comprehensive ticket:', parsed)
      return parsed
    }
    
    throw new Error('No JSON found in AI response')
    
  } catch (error) {
    console.error('AI ticket generation failed, using fallback:', error)
    return getFallbackCreateRequest(userMessage, userEmail, requestSource)
  }
}

function validateAndCompleteTicket(parsed, userMessage, userEmail, requestSource = null) {
  // Map request source string to requesttypes_id
  const requestTypeMap = {
    email: 2,
    chat: 7,
    glpi: 8
  }
  
  const normalizedSource = requestSource ? requestSource.toLowerCase() : null
  const requestTypeId = normalizedSource ? requestTypeMap[normalizedSource] : null
  
  // Determine submission text based on source
  let submissionText = 'Submitted via AI Chat Interface'
  if (requestSource === 'email') {
    submissionText = 'Submitted via Email'
  } else if (requestSource === 'chat') {
    submissionText = 'Submitted via AI Chat Interface'
  } else if (requestSource === 'glpi') {
    submissionText = 'Submitted via GLPI Website'
  }
  
  // Ensure all critical fields are present with sensible defaults
  const defaults = {
    name: `Support Request: ${userMessage.substring(0, 70)}`,
    content: `Original request: "${userMessage}"\n\n${submissionText}`,
    status: 1, // new
    requesttypes_id: requestTypeId || 1,
    urgency: 3, // medium
    impact: 3, // medium
    priority: calculatePriority(parsed.urgency || 3, parsed.impact || 3),
    itilcategories_id: 12, // General IT
    _users_id_requester: userEmail,
    _groups_id_assign: detectGroupFromCategory(parsed.itilcategories_id),
    type: 1, // incident
    actiontime: 30,
    global_validation: 1 // waiting approval
  }
  
  // Merge AI-generated fields with defaults
  const completed = {
    ...defaults,
    ...parsed,
    // Ensure critical fields are properly set
    name: (parsed.name || defaults.name).substring(0, 80),
    content: parsed.content || defaults.content,
    _users_id_requester: userEmail, // Always use the actual requester
    priority: parsed.priority || calculatePriority(parsed.urgency || 3, parsed.impact || 3)
  }
  
  // Ensure request source is set if provided (override AI if needed)
  if (requestTypeId) {
    completed.requesttypes_id = requestTypeId
  }
  
  return completed
}

function calculatePriority(urgency, impact) {
  // Priority calculation: urgency + impact (both 1-5 scale)
  const score = urgency + impact
  
  if (score >= 9) return 6 // major
  if (score >= 8) return 5 // very high
  if (score >= 7) return 4 // high
  if (score >= 5) return 3 // medium
  if (score >= 3) return 2 // low
  return 1 // very low
}

function detectGroupFromCategory(categoryId) {
  // Map categories to appropriate teams
  const groupMapping = {
    1: 1, // VPN Access → Network Team
    2: 1, // Network Issues → Network Team
    3: 2, // Software Installation → Software Team
    4: 3, // Hardware Repair → Hardware Team
    5: 1, // Phone/Telecom → Network Team
    6: 2, // Permissions & Access → Software Team
    7: 2, // Database Issues → Software Team
    8: 1, // Server Issues → Network Team
    9: 2, // Security Incidents → Software Team
    10: 2, // Application Access/Onboarding → Software Team
    11: 2, // System Integration → Software Team
    12: 2 // General IT → Software Team (default)
  }
  
  return groupMapping[categoryId] || 2 // Default to Software Team
}

// ADDED MISSING FUNCTION
function getFallbackCreateRequest(userMessage, userEmail = 'user@powergrid.com', requestSource = null) {
  // Map request source string to requesttypes_id
  const requestTypeMap = {
    email: 2,
    chat: 7,
    glpi: 8
  }
  
  const normalizedSource = requestSource ? requestSource.toLowerCase() : null
  const requestTypeId = normalizedSource ? requestTypeMap[normalizedSource] : null
  
  // Determine submission text based on source
  let submissionText = 'Submitted via AI Chat Interface'
  if (normalizedSource === 'email') {
    submissionText = 'Submitted via Email'
  } else if (normalizedSource === 'chat') {
    submissionText = 'Submitted via AI Chat Interface'
  } else if (normalizedSource === 'glpi') {
    submissionText = 'Submitted via GLPI Website'
  }
  
  // Enhanced fallback with all required fields
  const fallback = {
    name: `Ticket: ${userMessage.substring(0, 80)}`,
    content: `User request: ${userMessage}\n\n${submissionText}`,
    status: 1,
    requesttypes_id: requestTypeId || 1,
    urgency: 3,
    impact: 3,
    priority: 3,
    itilcategories_id: 12,
    _users_id_requester: userEmail,
    _groups_id_assign: 2, // Default to Software Team
    type: 1,
    actiontime: 30,
    global_validation: 1
  }
  
  return fallback
}