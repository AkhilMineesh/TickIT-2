import { openai } from '@/lib/openai'

export async function determineGLPIAction(userMessage, existingContext = null) {
  const prompt = `
    You are a GLPI API router. Analyze the user's intent and determine which GLPI API action to perform.

    Available actions:
    - "create" - User wants to create a new ticket
    - "update" - User wants to update an existing ticket  
    - "list" - User wants to view/search tickets

    User message: "${userMessage}"
    ${existingContext ? `Context: ${JSON.stringify(existingContext)}` : ''}

    Respond with ONLY one word: "create", "update", or "list".
    Do not include any other text or explanation.
  `

  const response = await openai.chat.completions.create({
    model: 'gpt-4',
    temperature: 0.1,
    messages: [{ role: 'user', content: prompt }],
    max_tokens: 10
  })

  const action = response.choices[0].message.content.trim().toLowerCase()
  return action
}