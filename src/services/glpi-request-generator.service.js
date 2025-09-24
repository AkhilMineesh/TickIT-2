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

  const response = await openai.chat.completions.create({
    model: 'gpt-4',
    temperature: 0.1,
    messages: [{ role: 'user', content: prompt }],
    response_format: { type: 'json_object' }
  })

  return JSON.parse(response.choices[0].message.content)
}