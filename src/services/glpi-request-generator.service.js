import { openai } from '@/lib/openai'

export async function generateGLPIRequestBody(userMessage, action) {
  const prompt = `
    Based on the user message and action, generate a proper JSON request body for GLPI API.

    GLPI Ticket Fields:
    - name: Ticket title/subject (string)
    - content: Ticket description (string)
    - urgency: 1 (low), 2 (medium), 3 (high), 4 (very high), 5 (critical)
    - itilcategories_id: Category ID (number)
    - type: 1 (incident), 2 (request)

    Action: ${action}
    User message: "${userMessage}"

    For "create" action: Generate ticket creation JSON with name, content, urgency, type
    For "update" action: Generate JSON with id and fields to update
    For "list" action: Generate search criteria JSON (like: {"searchText": "keyword"})

    Respond with ONLY valid JSON that matches GLPI API format.
  `

  try {
    const response = await openai.chat.completions.create({
      model: 'gpt-3.5-turbo',
      temperature: 0.1,
      messages: [{ role: 'user', content: prompt }],
      max_tokens: 500,
    })

    const content = response.choices[0].message.content.trim()
    
    // Extract JSON from the response
    const jsonMatch = content.match(/\{[\s\S]*\}/)
    if (jsonMatch) {
      const parsed = JSON.parse(jsonMatch[0])
      
      // Add defaults for create action
      if (action === 'create') {
        return {
          name: parsed.name || `Ticket: ${userMessage.substring(0, 50)}...`,
          content: parsed.content || userMessage,
          urgency: parsed.urgency || 2, // medium
          type: parsed.type || 1, // incident
          itilcategories_id: parsed.itilcategories_id || 1, // default category
          ...parsed
        }
      }
      
      return parsed
    }
    
    // Fallback if no JSON found
    return getFallbackRequestBody(userMessage, action)
  } catch (error) {
    console.error('GLPI request generator error:', error)
    return getFallbackRequestBody(userMessage, action)
  }
}

function getFallbackRequestBody(userMessage, action) {
  switch (action) {
    case 'create':
      return {
        name: `Ticket: ${userMessage.substring(0, 80)}`,
        content: userMessage,
        urgency: 2, // medium
        type: 1, // incident
        itilcategories_id: 1
      }
    case 'update':
      // Extract ticket ID from message if possible
      const ticketIdMatch = userMessage.match(/#(\d+)/) || userMessage.match(/(\d+)/)
      return {
        id: ticketIdMatch ? parseInt(ticketIdMatch[1]) : null,
        content: userMessage
      }
    case 'list':
      return {
        searchText: userMessage,
        is_deleted: 0,
        status: 'notclosed'
      }
    default:
      return { content: userMessage }
  }
}