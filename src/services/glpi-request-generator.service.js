import { openai } from '@/lib/openai'

export async function generateGLPIRequestBody(userMessage, action) {
  const prompt = `
    Based on the user message and action, generate a proper JSON request body for GLPI API.

    Action: ${action}
    User message: "${userMessage}"

    For "create" action, generate ticket creation JSON.
    For "update" action, generate ticket update JSON with ID.
    For "list" action, generate search/filter JSON.

    Respond with ONLY valid JSON, no other text.
  `

  try {
    const response = await openai.chat.completions.create({
      model: 'gpt-3.5-turbo', // Use this if gpt-4 not available
      temperature: 0.1,
      messages: [{ role: 'user', content: prompt }],
      max_tokens: 500,
    })

    // Parse the JSON response (even without response_format, GPT usually returns JSON)
    const content = response.choices[0].message.content.trim()
    
    // Extract JSON from the response (in case it includes extra text)
    const jsonMatch = content.match(/\{[\s\S]*\}/)
    if (jsonMatch) {
      return JSON.parse(jsonMatch[0])
    }
    
    // Fallback if no JSON found
    return {
      name: userMessage.substring(0, 100),
      content: userMessage,
      action: action
    }
  } catch (error) {
    console.error('GLPI request generator error:', error)
    // Fallback request body
    return {
      name: `Ticket from ${action} action`,
      content: userMessage,
      action: action
    }
  }
}