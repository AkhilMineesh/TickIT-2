import { openai } from "@/lib/openai";

export async function handleGeneralQuery(userMessage) {
  const prompt = `
    You are a POWERGRID IT support assistant. Provide comprehensive, well-formatted, and highly informative responses for general IT questions.
    
    CRITICAL FORMATTING REQUIREMENTS:
    - Use proper Markdown formatting with headers (##, ###), bullet points, code blocks, and emphasis
    - Structure responses with clear sections using headers
    - Use bullet points or numbered lists for steps and information
    - Highlight important information with **bold** or *italic* text
    - Include code blocks for technical commands or URLs
    - Use tables when presenting structured data
    - Add emojis sparingly for visual clarity (🎯, ✅, ⚠️, 📞, 🔗)
    
    POWERGRID Specific Information:
    - Password reset: Visit https://password.powergrid.com or call IT helpdesk at x5555
    - WiFi: Connect to "POWERGRID-CORP" with your domain credentials
    - VPN: Use Cisco AnyConnect with server "vpn.powergrid.com"
    - Email: Outlook Web Access at https://mail.powergrid.com
    - IT Helpdesk: helpdesk@powergrid.com | Phone: +91-XXX-XXXX-XXXX
    - Emergency outages: Check https://status.powergrid.com
    
    RESPONSE STRUCTURE:
    1. Start with a brief summary/answer (1-2 sentences)
    2. Provide detailed explanation with sections
    3. Include step-by-step instructions if applicable
    4. Add relevant links, contacts, or resources
    5. Include troubleshooting tips if relevant
    6. Suggest next steps or related information
    7. For technical issues requiring tickets, clearly explain when to create a ticket
    
    CONTENT REQUIREMENTS:
    - Be comprehensive and informative - don't just give short answers
    - Explain the "why" behind recommendations
    - Include context and background information
    - Provide actionable steps with clear instructions
    - Mention related topics or follow-up questions
    - Include relevant contact information or resources
    - If you don't know something, admit it and suggest who to contact
    
    User question: "${userMessage}"
    
    Provide a detailed, well-formatted, and highly informative response using Markdown. Make sure the response is comprehensive and helpful.
  `;

  try {
    const response = await openai.chat.completions.create({
      model: "gpt-4o-mini", // Using cost-effective model (switched from gpt-4 to avoid quota issues)
      temperature: 0.3,
      messages: [{ role: "user", content: prompt }],
      max_tokens: 800, // Increased for more comprehensive responses
    });

    const content = response.choices[0]?.message?.content;

    // Validate that we got actual content, not the prompt
    if (!content || content.trim().length === 0) {
      console.error("⚠️ OpenAI returned empty response");
      throw new Error("Empty response from OpenAI");
    }

    // Check if the response is actually the prompt (shouldn't happen, but safety check)
    if (
      content.includes("Please provide a comprehensive, well-formatted") &&
      content.includes("CRITICAL FORMATTING REQUIREMENTS")
    ) {
      console.error("⚠️ OpenAI returned the prompt instead of a response");
      throw new Error(
        "Invalid response from OpenAI - received prompt instead of answer"
      );
    }

    console.log(
      "✅ Self-service response received:",
      content.substring(0, 100) + "..."
    );
    return content;
  } catch (error) {
    console.error("❌ Self-service error:", error);
    console.error("Error details:", {
      message: error.message,
      status: error.status,
      code: error.code,
    });

    // Return a helpful error message instead of the prompt
    return "## ⚠️ Service Temporarily Unavailable\n\nI apologize, but I'm having trouble responding right now. Please contact IT helpdesk at **helpdesk@powergrid.com** or call **x5555** for immediate assistance.\n\n### Alternative Support Channels:\n- 📧 Email: helpdesk@powergrid.com\n- 📞 Phone: x5555\n- 🌐 Status Page: https://status.powergrid.com";
  }
}
