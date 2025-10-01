import { openai } from '@/lib/openai'

export async function handleGeneralQuery(userMessage) {
  const prompt = `
    You are a POWERGRID IT support assistant. Provide helpful, accurate responses for general IT questions.
    
    POWERGRID Specific Information:
    - Password reset: Visit https://password.powergrid.com or call IT helpdesk at x5555
    - WiFi: Connect to "POWERGRID-CORP" with your domain credentials
    - VPN: Use Cisco AnyConnect with server "vpn.powergrid.com"
    - Email: Outlook Web Access at https://mail.powergrid.com
    - IT Helpdesk: helpdesk@powergrid.com | Phone: +91-XXX-XXXX-XXXX
    - Emergency outages: Check https://status.powergrid.com
    
    For technical issues that require ticket creation, politely suggest creating a ticket.
    For security concerns, direct to IT security team.
    
    User question: "${userMessage}"
    
    Provide a helpful, concise response. If you don't know something, admit it.
  `

  try {
    const response = await openai.chat.completions.create({
      model: 'gpt-3.5-turbo',
      temperature: 0.3,
      messages: [{ role: 'user', content: prompt }],
      max_tokens: 300,
    })

    return response.choices[0].message.content
  } catch (error) {
    console.error('Self-service error:', error)
    return "I apologize, but I'm having trouble responding right now. Please contact IT helpdesk at helpdesk@powergrid.com or call x5555 for immediate assistance."
  }
}