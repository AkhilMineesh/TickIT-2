import { openai } from "@/lib/openai";

export async function determineGLPIAction(userMessage) {
  try {
    const prompt = `
      You are a POWERGRID IT support assistant. Analyze the user's intent and determine the appropriate action.

      Available actions:
      - "create" - User wants to create a new support ticket (specific technical issues) (Generally provided in a negative sentiment)
      - "update" - User wants to update an existing ticket 
      - "list" - User wants to view/search tickets
      - "general" - General questions, FAQs, self-service, password resets, how-to guides

      Examples:
      - "VPN not working" → create
      - "Update ticket #123" → update  
      - "Show my tickets" → list
      - "How to reset password?" → general
      - "What's the WiFi password?" → general
      - "System maintenance schedule?" → general

      User message: "${userMessage}"

      Respond with ONLY one word: "create", "update", "list", or "general".
    `;

    const response = await openai.chat.completions.create({
      model: "gpt-4o-mini", // Using cost-effective model (cheaper than gpt-3.5-turbo)
      temperature: 0.1,
      messages: [{ role: "user", content: prompt }],
      max_tokens: 10,
    });

    const action = response.choices[0].message.content.trim().toLowerCase();

    // Validate the response
    if (!["create", "update", "list", "general"].includes(action)) {
      console.warn(
        'LLM returned invalid action, defaulting to "general":',
        action
      );
      return "general";
    }

    return action;
  } catch (error) {
    console.error("OpenAI API error:", error);
    return "general"; // Default to general if API fails
  }
}
