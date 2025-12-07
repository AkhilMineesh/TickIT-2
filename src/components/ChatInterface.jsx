"use client";

import React, { useEffect, useRef, useState, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import AzureVoiceInputButton from "@/components/AzureVoiceInputButton";
import { useLanguage } from "@/contexts/LanguageContext";
import ReactMarkdown from "react-markdown";
import { Menu, X, Bot, CheckCircle, XCircle, BookOpen, ExternalLink, ImageIcon, Loader2 } from "lucide-react";
import ChatHistorySidebar from "./ChatHistorySidebar";
import ChatFAQs from "./ChatFAQs";
import { getUser } from "@/lib/auth";
import VerificationModal from "@/components/verification/VerificationModal";
import { useVerification } from "@/components/verification/useVerification";
import CommandConfirmationModal from "@/components/CommandConfirmationModal";
import {
  getUserChatSessions,
  createChatSession,
  getChatMessages,
  addChatMessage,
  updateChatSessionTitle,
  deleteChatSession,
  deleteAllChatSessions,
  deleteChatMessages,
} from "@/lib/chatService";

// ------------------------------
// Animation presets
// ------------------------------
const bubbleSpring = {
  type: "spring",
  stiffness: 320,
  damping: 28,
};

const fadeUp = {
  hidden: { opacity: 0, y: 20 },
  show: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.6,
      ease: [0.25, 0.46, 0.45, 0.94],
    },
  },
};

// ------------------------------
// Enhanced Markdown Renderer with Theme Support
// ------------------------------
const MarkdownRenderer = ({ children, isUser = false }) => (
  <ReactMarkdown
    components={{
      h1: ({ node, ...props }) => (
        <h1
          className={`text-2xl font-bold mb-3 mt-4 ${
            isUser ? "text-primary-foreground" : "text-foreground"
          }`}
          {...props}
        />
      ),
      h2: ({ node, ...props }) => (
        <h2
          className={`text-xl font-bold mb-2 mt-3 ${
            isUser ? "text-primary-foreground" : "text-foreground"
          }`}
          {...props}
        />
      ),
      h3: ({ node, ...props }) => (
        <h3
          className={`text-lg font-semibold mb-2 mt-3 ${
            isUser ? "text-primary-foreground" : "text-foreground"
          }`}
          {...props}
        />
      ),
      p: ({ node, ...props }) => (
        <p
          className={`text-sm mb-2 leading-relaxed ${
            isUser ? "text-primary-foreground" : "text-foreground"
          }`}
          {...props}
        />
      ),
      ul: ({ node, ...props }) => (
        <ul className="list-disc ml-5 mb-3 space-y-2" {...props} />
      ),
      ol: ({ node, ...props }) => (
        <ol className="list-decimal ml-5 mb-3 space-y-2" {...props} />
      ),
      li: ({ node, ...props }) => (
        <li
          className={`text-sm ${
            isUser ? "text-primary-foreground" : "text-foreground"
          }`}
          {...props}
        />
      ),
      strong: ({ node, ...props }) => (
        <strong
          className={`font-semibold ${
            isUser ? "text-primary-foreground" : "text-foreground"
          }`}
          {...props}
        />
      ),
      em: ({ node, ...props }) => (
        <em
          className={`italic ${
            isUser ? "text-primary-foreground" : "text-foreground"
          }`}
          {...props}
        />
      ),
      code: ({ node, inline, ...props }) => (
        <code
          className={`${
            inline
              ? "px-2 py-1 rounded-md text-sm font-medium"
              : "block p-4 rounded-lg text-sm my-3"
          } ${
            isUser
              ? "bg-primary/30 border-primary/50 text-primary-foreground"
              : "bg-muted border-border text-foreground"
          } font-mono border`}
          {...props}
        />
      ),
      pre: ({ node, ...props }) => (
        <pre
          className={`${
            isUser
              ? "bg-primary/30 border-primary/50"
              : "bg-muted border-border"
          } rounded-lg p-4 my-3 overflow-x-auto border`}
          {...props}
        />
      ),
      a: ({ node, href, children, ...props }) => {
        // Check if this is a KB article link (starts with /knowledge-base/, /kb/, /employee/knowledge-base/, /support/knowledge-base/, /admin/knowledge-base/, or /dashboard/knowledge-base/)
        const isKBLink = href?.startsWith("/knowledge-base/") || 
                        href?.startsWith("/kb/") ||
                        href?.startsWith("/employee/knowledge-base/") ||
                        href?.startsWith("/support/knowledge-base/") ||
                        href?.startsWith("/admin/knowledge-base/") ||
                        href?.startsWith("/dashboard/knowledge-base/");
        return (
          <a
            className={`text-sm cursor-pointer inline-flex items-center gap-1.5 ${
              isUser
                ? "text-primary-foreground/80 hover:text-primary-foreground"
                : "text-primary hover:text-primary/80"
            } font-medium underline underline-offset-2 transition-colors`}
            href={href}
            target={isKBLink ? "_blank" : undefined}
            rel={isKBLink ? "noopener noreferrer" : undefined}
            {...props}
          >
            {isKBLink && <BookOpen className="w-3.5 h-3.5 flex-shrink-0" />}
            <span>{children}</span>
            {isKBLink && <ExternalLink className="w-3 h-3 flex-shrink-0" />}
          </a>
        );
      },
      blockquote: ({ node, ...props }) => (
        <blockquote
          className={`text-sm border-l-4 ${
            isUser
              ? "border-primary/50 text-primary-foreground bg-primary/20"
              : "border-primary text-foreground bg-muted/50"
          } pl-4 my-2 italic py-2 rounded-r-lg`}
          {...props}
        />
      ),
      table: ({ node, ...props }) => (
        <table
          className={`w-full border-collapse ${
            isUser ? "border-primary/50" : "border-border"
          } rounded-lg overflow-hidden my-4 border`}
          {...props}
        />
      ),
      th: ({ node, ...props }) => (
        <th
          className={`text-sm ${
            isUser
              ? "bg-primary/30 border-primary/50 text-primary-foreground"
              : "bg-muted border-border text-foreground"
          } px-3 py-2 text-left font-semibold border`}
          {...props}
        />
      ),
      td: ({ node, ...props }) => (
        <td
          className={`text-sm ${
            isUser
              ? "border-primary/50 text-primary-foreground"
              : "border-border text-foreground"
          } border px-3 py-2`}
          {...props}
        />
      ),
    }}
  >
    {children}
  </ReactMarkdown>
);

// ------------------------------
// OPTIMIZED PROMPT ENGINE
// ------------------------------
const optimizeUserPrompt = (userMessage) => {
  const message = userMessage.toLowerCase().trim();

  // Ticket creation patterns
  if (
    /(create|make|submit|file|open|new).*(ticket|issue|request|problem)/.test(
      message
    ) ||
    /(can't|cannot|unable|not working|broken|issue with)/.test(message)
  ) {
    return {
      optimizedPrompt: `Create a comprehensive support ticket for the following issue: "${userMessage}". 

Please analyze the issue thoroughly and:
1. Extract all relevant details (symptoms, timing, impact, affected systems)
2. Determine appropriate category, priority, and urgency based on the issue description
3. Create a detailed ticket with:
   - Clear, descriptive title
   - Comprehensive description including problem statement, symptoms, impact, and any troubleshooting already attempted
   - Proper categorization and assignment to the correct support team
   - Accurate priority and urgency assessment

The ticket should be informative enough for support staff to understand and begin working on the issue immediately.`,
      intent: "create_ticket",
      context: "urgent_support",
    };
  }

  // Ticket status inquiry
  if (
    /(status|update|progress|where).*(ticket|request)/.test(message) ||
    /ticket.*#?(\d+)/.test(message) ||
    /(check|see|view).*(my|open).*(tickets|requests)/.test(message)
  ) {
    const ticketMatch = message.match(/ticket.*#?(\d+)/);
    const ticketId = ticketMatch ? ticketMatch[1] : null;

    return {
      optimizedPrompt: ticketId
        ? `Get detailed status and updates for ticket #${ticketId}. Include current status, assignee, last update, and next steps.`
        : `List all open/active tickets for the user with their current status, priority, and last updates. Provide summary and next actions.`,
      intent: "check_status",
      context: "ticket_inquiry",
      ticketId: ticketId,
    };
  }

  // VPN/Network issues
  if (
    /(vpn|network|wifi|internet|connect).*(issue|problem|not working|can't connect)/.test(
      message
    )
  ) {
    return {
      optimizedPrompt: `User is experiencing VPN/network connectivity issues: "${userMessage}". 
      Provide troubleshooting steps, check if there are known outages, and offer to create network support ticket if needed. 
      Include immediate workarounds.`,
      intent: "network_support",
      context: "urgent_technical",
    };
  }

  // Password/Account issues
  if (
    /(password|login|account|credentials).*(reset|forgot|expired|locked|not working)/.test(
      message
    )
  ) {
    return {
      optimizedPrompt: `User needs password/account assistance: "${userMessage}". 
      Provide secure reset process, expected timeline, and alternative access methods if available.`,
      intent: "account_support",
      context: "urgent_access",
    };
  }

  // Hardware issues
  if (
    /(printer|keyboard|mouse|monitor|laptop|hardware).*(not working|broken|issue)/.test(
      message
    )
  ) {
    return {
      optimizedPrompt: `Hardware issue reported: "${userMessage}". 
      Assess if it requires on-site support, remote troubleshooting, or replacement. 
      Provide immediate workarounds and expected resolution time.`,
      intent: "hardware_support",
      context: "technical_support",
    };
  }

  // Software issues
  if (
    /(software|application|app|program).*(install|update|not working|crash|error)/.test(
      message
    )
  ) {
    return {
      optimizedPrompt: `Software-related issue: "${userMessage}". 
      Determine if it requires installation, update, or troubleshooting. 
      Check compatibility and provide step-by-step guidance.`,
      intent: "software_support",
      context: "technical_support",
    };
  }

  // General inquiry
  return {
    optimizedPrompt: `User inquiry: "${userMessage}". 

Please provide a comprehensive, well-formatted, and highly informative response. Your response should:

1. **Answer the question directly** - Start with a clear, concise answer
2. **Provide detailed explanation** - Include context, background information, and the "why" behind your answer
3. **Use proper formatting** - Structure with headers (##, ###), bullet points, numbered lists, and emphasis where appropriate
4. **Include actionable steps** - If applicable, provide step-by-step instructions
5. **Add relevant resources** - Include links, contact information, or related documentation
6. **Suggest next steps** - Proactively suggest what the user should do next or related information they might find helpful
7. **Be thorough** - Don't give short answers; provide comprehensive information that fully addresses the inquiry

If the inquiry relates to IT support that requires a ticket, clearly explain when and how to create a ticket. Format your response using Markdown for clarity and readability.`,
    intent: "general_inquiry",
    context: "information",
  };
};

// ------------------------------
// KNOWLEDGE BASE ROUTE HELPER
// ------------------------------
const getKnowledgeBaseRoute = (userRole, articleId) => {
  const role = userRole?.toLowerCase() || '';
  
  // Map user roles to their knowledge base routes
  if (role === 'employee' || role === 'support employee') {
    return `/employee/knowledge-base/${articleId}`;
  } else if (role === 'support' || role === 'support staff' || role === 'team_head') {
    return `/support/knowledge-base/${articleId}`;
  } else if (role === 'admin' || role === 'super_admin' || role === 'admin_network' || role === 'admin_software' || role === 'admin_hardware') {
    return `/admin/knowledge-base/${articleId}`;
  } else if (role === 'super admin') {
    return `/dashboard/knowledge-base/${articleId}`;
  }
  
  // Default fallback route
  return `/knowledge-base/${articleId}`;
};

// ------------------------------
// KNOWLEDGE BASE RESPONSE FORMATTER
// ------------------------------
const formatKnowledgeBaseResponse = (articles, query, userRole = null) => {
  if (!articles || articles.length === 0) {
    return "## Knowledge Base\n\nNo relevant articles found.";
  }

  let response = `# Knowledge Base Articles\n\n`;
  response += `I found **${articles.length}** article(s) that might help with: *"${query}"*\n\n`;

  articles.forEach((article, index) => {
    const relevancePercent = Math.round((article.relevance_score || 0) * 100);
    const articleUrl = getKnowledgeBaseRoute(userRole, article.id);

    response += `### ${index + 1}. [${article.title}](${articleUrl})\n\n`;

    if (article.summary) {
      response += `${article.summary}\n\n`;
    }

    response += `**Category:** ${article.category || "General"}`;
    if (relevancePercent > 0) {
      response += ` | **Relevance:** ${relevancePercent}%`;
    }
    response += `\n\n`;
  });

  response += `---\n\n`;
  response += `**Did any of these articles help resolve your issue?**\n\n`;
  response += `Use the buttons below to let me know if these articles were helpful:\n\n`;
  response += `- **Yes, this helped** - I'll record your positive feedback to improve future recommendations.\n`;
  response += `- **No, I still need help** - I'll automatically create a support ticket for you so our team can assist further.\n`;

  return response;
};

// ------------------------------
// ENHANCED RESPONSE FORMATTER
// ------------------------------
const formatEnhancedResponse = (pipeline, userMessage, optimizedPrompt) => {
  if (!pipeline) {
    return `## Assistant Response

We are processing your request: **"${userMessage}"**.

Please wait while we gather accurate information.`;
  }

  // Enhanced Ticket Creation Response
  if (pipeline.ticket) {
    const ticket = pipeline.ticket;
    const priorityText = ["Low", "Medium", "High", "Critical", "Emergency"];

    return `## Ticket Created

### Details
**Ticket ID:** #${ticket.id || "Pending"}  
**Title:** ${ticket.name || userMessage}  
**Status:** New  
**Priority:** ${priorityText[ticket.priority - 1] || "Medium"}  
**Category:** ${ticket.category || "IT Support"}  
**Created:** ${new Date().toLocaleDateString()} ${new Date().toLocaleTimeString()}

### Service Level Agreement
- Initial Response: Within 2 business hours
- Target Resolution: ${getTargetResolution(ticket.priority)}
- Support Channel: ${
      ticket.category === "Network"
        ? "24/7 Network Team"
        : "Business Hours (9 AM - 6 PM)"
    }

### Next Steps
1. Confirmation email within 5 minutes
2. Support assignment within the next hour
3. First update expected within 2 hours`;
  }

  // Enhanced Ticket Status Response
  if (pipeline.ticketStatus) {
    const status = pipeline.ticketStatus;
    return `## Ticket #${status.id} - Status

### Current
**Title:** ${status.name}  
**Status:** ${getStatusBadge(status.status)}  
**Priority:** ${getPriorityBadge(status.priority)}  
**Assignee:** ${status.assignee || "Awaiting Assignment"}  
**Last Updated:** ${status.lastUpdate || "Just now"}  
**Created:** ${status.createdDate || "Recently"}

### Progress
${getProgressTimeline(status.status)}

### Recommended Actions
${getStatusRecommendations(status.status)}

### Contacts
- Email: ${
      status.assignee
        ? status.assignee.toLowerCase().replace(" ", ".") + "@company.com"
        : "support@company.com"
    }
- Phone: Ext. 4357 (HELP)`;
  }

  // Multiple Tickets Response
  if (pipeline.multipleTickets) {
    const tickets = pipeline.multipleTickets;
    const openTickets = tickets.filter(
      (t) => t.status !== "closed" && t.status !== "solved"
    );

    return `## Your Tickets

### Overview
**Total Tickets:** ${tickets.length}  
**Active Tickets:** ${openTickets.length}  
**Requiring Attention:** ${openTickets.filter((t) => t.priority >= 4).length}

${
  openTickets.length > 0
    ? `
### Active Tickets (${openTickets.length})
${openTickets
  .map(
    (ticket, index) => `
#### ${index + 1}. #${ticket.id} - ${ticket.name}
- Status: ${getStatusBadge(ticket.status)}
- Priority: ${getPriorityBadge(ticket.priority)}
- Last Update: ${ticket.lastUpdate}
- Age: ${getTicketAge(ticket.createdDate)}
- Action: \`Check status #${ticket.id}\`
`
  )
  .join("\n")}
`
    : "### No Active Tickets"
}

### Quick Actions
- Check specific ticket: \`status #123\`
- Create new ticket: \`I need help with...\`
- Urgent support: \`Call 1-800-IT-SUPPORT\``;
  }

  // Check if there's a message from the pipeline result (e.g., general query response)
  if (pipeline?.result?.message) {
    // Return the AI-generated message directly (should already be well-formatted)
    return pipeline.result.message;
  }

  // Default AI Response with Context
  return `## Assistant Response

Request processed for: **"${userMessage}"**

### Completed
${getAccomplishmentsBasedOnIntent(optimizedPrompt.intent)}

### Next Steps
${getNextStepsBasedOnContext(optimizedPrompt.context)}

### Suggestions
${getProactiveSuggestions(optimizedPrompt.intent)}

Need more help? Reply with details.`;
};

// ------------------------------
// HELPER FUNCTIONS
// ------------------------------
const getStatusBadge = (status) => {
  const statusMap = {
    new: "New",
    pending: "Pending",
    "in progress": "In Progress",
    solved: "Solved",
    closed: "Closed",
  };
  return statusMap[status?.toLowerCase()] || String(status || "");
};

const getPriorityBadge = (priority) => {
  const priorityMap = {
    1: "Low",
    2: "Medium",
    3: "High",
    4: "Critical",
    5: "Emergency",
  };
  return priorityMap[priority] || "Medium";
};

const getTargetResolution = (priority) => {
  const resolutionMap = {
    1: "5 business days",
    2: "3 business days",
    3: "24 business hours",
    4: "8 business hours",
    5: "4 business hours",
  };
  return resolutionMap[priority] || "3 business days";
};

const getProgressTimeline = (status) => {
  const timelines = {
    new: "- Ticket logged\n- Next: Assignment within 1 hour",
    pending:
      "- Assigned to team\n- Waiting for your response\n- Next: Update upon your reply",
    "in progress":
      "- Technical analysis completed\n- Implementing solution\n- Next: Resolution expected within 24h",
    solved:
      "- Solution implemented\n- Pending your confirmation\n- Next: Auto-close in 48 hours",
  };
  return (
    timelines[status?.toLowerCase()] ||
    "- Analysis in progress\n- Next update expected soon"
  );
};

const getStatusRecommendations = (status) => {
  const recommendations = {
    new: "- Call support if urgent (Ext. 4357)\n- Monitor email for assignment notice\n- First contact expected within 2h",
    pending:
      "- Check your email for our questions\n- Reply promptly to avoid delays\n- Message if unclear",
    "in progress":
      "- No action needed\n- Next update within 24 hours\n- Contact us if situation worsens",
    solved:
      "- Test the solution\n- Reply to ticket with results\n- Ticket closes automatically in 48h",
  };
  return (
    recommendations[status?.toLowerCase()] ||
    "- Keep communication open\n- Monitor for updates\n- Escalate if urgent"
  );
};

const getTicketAge = (createdDate) => {
  if (!createdDate) return "Recent";
  return "2 days"; // Simplified - implement actual date calculation
};

const getAccomplishmentsBasedOnIntent = (intent) => {
  const accomplishments = {
    create_ticket:
      "- Analyzed issue severity and impact\n- Categorized and prioritized appropriately\n- Prepared ticket details\n- Initiated support workflow",
    check_status:
      "- Retrieved latest ticket information\n- Analyzed current progress and blockers\n- Identified next milestones\n- Prepared status summary",
    network_support:
      "- Checked network status and outages\n- Prepared troubleshooting procedures\n- Ready to escalate if needed\n- Provided workaround options",
    account_support:
      "- Verified security protocols\n- Prepared account recovery process\n- Estimated resolution timeline\n- Provided alternative access options",
    general_inquiry:
      "- Researched relevant information\n- Compiled comprehensive response\n- Prepared actionable recommendations\n- Focused on your specific needs",
  };
  return (
    accomplishments[intent] ||
    "- Processed your request\n- Gathered relevant information\n- Prepared helpful response\n- Ready to assist further"
  );
};

const getNextStepsBasedOnContext = (context) => {
  const nextSteps = {
    urgent_support:
      "1. **Immediate:** Monitor email for ticket confirmation\n2. **Within 1h:** Support team assignment\n3. **Within 2h:** First technical contact\n4. **Ongoing:** Regular updates every 4h",
    ticket_inquiry:
      "1. **Immediate:** Review status details above\n2. **Optional:** Contact assignee for clarification\n3. **Follow-up:** Check back in 4-6 hours\n4. **Escalate:** If no progress in 24h",
    urgent_technical:
      "1. **Now:** Try provided workarounds\n2. **Within 30m:** Technical team engagement\n3. **Within 2h:** Initial diagnosis complete\n4. **Ongoing:** Hourly updates",
    urgent_access:
      "1. **Immediate:** Check email for reset link\n2. **Within 15m:** Account access restored\n3. **Within 1h:** Full functionality\n4. **Follow-up:** Security review",
    technical_support:
      "1. **Now:** Review troubleshooting steps\n2. **Within 2h:** Technical assessment\n3. **Within 4h:** Solution implementation\n4. **Within 24h:** Resolution confirmation",
  };
  return (
    nextSteps[context] ||
    "1. **Review** the information provided\n2. **Implement** any recommended actions\n3. **Monitor** for updates or changes\n4. **Follow up** if needed"
  );
};

const getProactiveSuggestions = (intent) => {
  const suggestions = {
    create_ticket:
      "- Monitor ticket # for future reference\n- Set reminder to check status in 4 hours\n- Save support number: 1-800-IT-SUPPORT\n- Document similar issues",
    check_status:
      "- Schedule follow-up for tomorrow\n- Contact assignee if urgent clarification needed\n- Update your team on progress\n- Prepare any needed information",
    network_support:
      "- Bookmark network status page\n- Save mobile hotspot as backup\n- Test alternative connections\n- Know emergency contact procedures",
    account_support:
      "- Update password manager\n- Set up 2FA if not already\n- Save security team contact\n- Review account access logs",
    general_inquiry:
      "- Bookmark this information\n- Consider related training\n- Apply learnings immediately\n- Reach out for clarification",
  };
  return (
    suggestions[intent] ||
    "- Document this interaction\n- Apply insights gained\n- Follow up if needed\n- Learn more about this topic"
  );
};

// ------------------------------
// Chat History Management (Supabase Backend)
// ------------------------------

const generateChatTitle = (firstMessage) => {
  if (!firstMessage || !firstMessage.content) return "New Chat";
  const content = firstMessage.content.trim();
  // Use first 50 characters as title, or first sentence
  const title =
    content.length > 50 ? content.substring(0, 50) + "..." : content;
  return title;
};

// ------------------------------
// User Avatar Helper
// ------------------------------
const getUserInitials = (user) => {
  if (!user) return "U";
  if (user.full_name) {
    const names = user.full_name.trim().split(/\s+/);
    if (names.length >= 2) {
      return (names[0][0] + names[names.length - 1][0]).toUpperCase();
    }
    return names[0][0].toUpperCase();
  }
  if (user.email) {
    return user.email[0].toUpperCase();
  }
  return "U";
};

// ------------------------------
// Main Component
// ------------------------------
export default function ChatInterface() {
  const { language } = useLanguage();
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [assistantTyping, setAssistantTyping] = useState(false);
  // Keep isDark state for theme toggle button functionality (even though we use theme variables now)
  const [isDark, setIsDark] = useState(false);
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(() => {
    // Default to open on desktop, closed on mobile
    if (typeof window !== "undefined") {
      return window.innerWidth >= 1024;
    }
    return true;
  });
  const [chatSessions, setChatSessions] = useState([]);
  const [currentChatId, setCurrentChatId] = useState(null);
  const [loadingSessions, setLoadingSessions] = useState(true);
  const [savingMessage, setSavingMessage] = useState(false);
  const [user, setUser] = useState(null);
  const [showVerificationModal, setShowVerificationModal] = useState(false);
  const [verificationData, setVerificationData] = useState(null);
  const [showCommandConfirmation, setShowCommandConfirmation] = useState(false);
  const [commandConfirmationData, setCommandConfirmationData] = useState(null);
  const [isExecutingCommand, setIsExecutingCommand] = useState(false);
  const [lastUserMessage, setLastUserMessage] = useState(null); // Store last user message for command analysis
  const [isProcessingOCR, setIsProcessingOCR] = useState(false);
  const [uploadedImagePreview, setUploadedImagePreview] = useState(null);
  const [deletingChatId, setDeletingChatId] = useState(null);
  const [isDeletingAll, setIsDeletingAll] = useState(false);
  const [isClearingHistory, setIsClearingHistory] = useState(false);
  const [confirmDeleteChatId, setConfirmDeleteChatId] = useState(null);
  const [deletingChatId, setDeletingChatId] = useState(null);
  const [isDeletingAll, setIsDeletingAll] = useState(false);
  const [isClearingHistory, setIsClearingHistory] = useState(false);
  const [confirmDeleteChatId, setConfirmDeleteChatId] = useState(null);
  const fileInputRef = useRef(null);

  // Persist verification state to localStorage
  useEffect(() => {
    // Load verification state on mount
    const savedVerification = localStorage.getItem("pending_verification");
    if (savedVerification) {
      try {
        const data = JSON.parse(savedVerification);
        // Check if verification is still valid (not expired - 10 minutes)
        const savedTime = new Date(data.timestamp);
        const now = new Date();
        const minutesElapsed = (now - savedTime) / (1000 * 60);

        if (minutesElapsed < 10) {
          setVerificationData(data);
          setShowVerificationModal(true);
          console.log("🔄 Restored pending verification from localStorage");
        } else {
          // Expired - remove it
          localStorage.removeItem("pending_verification");
          console.log("⏰ Pending verification expired");
        }
      } catch (err) {
        console.error("Error loading verification state:", err);
        localStorage.removeItem("pending_verification");
      }
    }
  }, []);

  // Save verification state when it changes
  useEffect(() => {
    if (verificationData) {
      localStorage.setItem(
        "pending_verification",
        JSON.stringify({
          ...verificationData,
          timestamp: new Date().toISOString(),
        })
      );
    } else {
      localStorage.removeItem("pending_verification");
    }
  }, [verificationData]);

  const {
    initiateVerification,
    verifyCode,
    resendCode,
    isVerifying,
    error: verificationError,
  } = useVerification();

  const textareaRef = useRef(null);
  const messagesEndRef = useRef(null);

  // Initialize user
  useEffect(() => {
    const currentUser = getUser();
    setUser(currentUser);
  }, []);

  // Handle window resize to adjust sidebar state
  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth >= 1024) {
        // On desktop, keep sidebar open
        setSidebarOpen(true);
      }
    };

    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  // Load chat sessions from Supabase
  const loadChatSessions = useCallback(async () => {
    try {
      setLoadingSessions(true);
      const { data, error } = await getUserChatSessions();
      if (error) {
        console.error("Error loading chat sessions:", error);
        return [];
      }

      // Transform to match component format
      const sessions = (data || []).map((session) => ({
        id: session.id,
        title: session.title,
        messages: [], // Messages are loaded separately
        createdAt: session.createdAt,
        updatedAt: session.updatedAt,
      }));

      setChatSessions(sessions);

      // Set current chat ID to most recent session if none is selected
      if (!currentChatId && sessions.length > 0) {
        setCurrentChatId(sessions[0].id);
      }

      return sessions;
    } catch (error) {
      console.error("Error loading chat sessions:", error);
      return [];
    } finally {
      setLoadingSessions(false);
    }
  }, [currentChatId]);

  // Load chat sessions on mount
  useEffect(() => {
    loadChatSessions();
  }, [loadChatSessions]);

  // Load theme preference on mount
  useEffect(() => {
    const savedTheme = localStorage.getItem("chatTheme");
    if (savedTheme === "dark") {
      setIsDark(true);
    }
  }, []);

  // Save theme preference to localStorage
  useEffect(() => {
    localStorage.setItem("chatTheme", isDark ? "dark" : "light");
  }, [isDark]);

  // Track the session ID that the current messages belong to
  const messagesSessionIdRef = useRef(null);

  // Load chat messages when currentChatId changes
  useEffect(() => {
    if (!currentChatId) {
      setMessages([]);
      messagesSessionIdRef.current = null;
      return;
    }

    const loadMessages = async () => {
      try {
        // Update ref immediately to prevent title updates for wrong session
        messagesSessionIdRef.current = currentChatId;

        const { data, error } = await getChatMessages(currentChatId);
        if (error) {
          console.error("Error loading chat messages:", error);
          setMessages([]);
          return;
        }

        // Double-check we're still on the same session
        if (messagesSessionIdRef.current !== currentChatId) {
          return;
        }

        // Transform messages to match component format
        const transformedMessages = (data || []).map((msg) => {
          // Ensure content is always a string
          let content = "";
          if (typeof msg.content === "string") {
            content = msg.content;
          } else if (msg.content && typeof msg.content === "object") {
            // If content is an object, try to extract text or stringify
            content =
              msg.content.text ||
              msg.content.message ||
              JSON.stringify(msg.content);
            console.warn(
              "⚠️ Message content from DB was an object, converted to string:",
              msg.id
            );
          } else {
            content = String(msg.content || "");
          }

          return {
            id: msg.id || `msg_${Date.now()}_${Math.random()}`,
            role: msg.role,
            content: content,
            kb_articles: msg.kb_articles || null,
            kb_query: msg.kb_query || null,
          };
        });

        // Final check before setting messages
        if (messagesSessionIdRef.current === currentChatId) {
          setMessages(transformedMessages);
          setTimeout(() => {
            scrollToBottom();
          }, 100);
        }
      } catch (error) {
        console.error("Error loading chat messages:", error);
        setMessages([]);
      }
    };

    loadMessages();
  }, [currentChatId]);

  // Track if we've already set a title for the current session
  const sessionTitleSetRef = useRef(new Set());

  // Update session title when first user message is sent (only for current session and only once)
  useEffect(() => {
    if (!currentChatId || savingMessage) return;

    // Only update title if messages belong to current session
    if (messagesSessionIdRef.current !== currentChatId) return;

    // Don't update title if it's already been set for this session
    if (sessionTitleSetRef.current.has(currentChatId)) return;

    const updateTitle = async () => {
      // Triple-check that we're still on the same session
      if (messagesSessionIdRef.current !== currentChatId) return;
      if (sessionTitleSetRef.current.has(currentChatId)) return;

      if (messages.length > 0) {
        const firstUserMessage = messages.find((m) => m.role === "user");
        if (firstUserMessage) {
          const title = generateChatTitle(firstUserMessage);
          try {
            // Final check before updating
            if (
              messagesSessionIdRef.current === currentChatId &&
              !sessionTitleSetRef.current.has(currentChatId)
            ) {
              await updateChatSessionTitle(currentChatId, title);
              // Mark this session as having its title set
              sessionTitleSetRef.current.add(currentChatId);
              // Refresh sessions list to update title in sidebar
              loadChatSessions();
            }
          } catch (error) {
            console.error("Error updating session title:", error);
          }
        }
      }
    };

    // Debounce to avoid too many updates
    const timeoutId = setTimeout(updateTitle, 500);
    return () => clearTimeout(timeoutId);
  }, [messages, currentChatId, loadChatSessions, savingMessage]);

  const toggleTheme = () => {
    setIsDark(!isDark);
  };

  const handleNewChat = async () => {
    try {
      // Clear UI state first
      setMessages([]);
      setInput("");
      setIsLoading(false);
      setAssistantTyping(false);
      setShowClearConfirm(false);

      // Reset messages session ref to prevent title updates for old session
      messagesSessionIdRef.current = null;

      // Create a new chat session in Supabase
      const { data: newSession, error } = await createChatSession("New Chat");

      if (error || !newSession) {
        console.error("Error creating new chat session:", error);
        return;
      }

      // Set the new chat ID and update ref immediately
      setCurrentChatId(newSession.id);
      messagesSessionIdRef.current = newSession.id;

      // Don't mark title as set for new session - let it be set when first message is sent
      sessionTitleSetRef.current.delete(newSession.id);

      // Reload sessions list to update sidebar
      await loadChatSessions();

      setTimeout(() => {
        scrollToBottom();
      }, 100);
    } catch (error) {
      console.error("Error in handleNewChat:", error);
    }
  };

  const handleSelectChat = (chatId) => {
    // Prevent selecting a chat that's being deleted
    if (deletingChatId === chatId || isDeletingAll) {
      return;
    }

    // Clear any pending delete confirmation when selecting a different chat
    if (confirmDeleteChatId && confirmDeleteChatId !== chatId) {
      setConfirmDeleteChatId(null);
    }

    // Update ref immediately to prevent title updates for wrong session
    messagesSessionIdRef.current = chatId;
    setCurrentChatId(chatId);
    // Clear messages immediately to prevent showing wrong content
    setMessages([]);
    // Only close sidebar on mobile (screens smaller than lg breakpoint)
    if (typeof window !== "undefined" && window.innerWidth < 1024) {
      setSidebarOpen(false);
    }
  };

  const handleDeleteChat = async (chatId, e) => {
    e?.stopPropagation();

    // If this chat is already in confirmation mode, proceed with deletion
    if (confirmDeleteChatId === chatId) {
      // Prevent deletion if another operation is in progress
      if (deletingChatId || isDeletingAll || isClearingHistory) {
        return;
      }

      // Clear confirmation state
      setConfirmDeleteChatId(null);

      // Optimistic update: remove from UI immediately
      const deletedSession = chatSessions.find((s) => s.id === chatId);
      const wasCurrentChat = chatId === currentChatId;

      setChatSessions((prev) => prev.filter((s) => s.id !== chatId));
      setDeletingChatId(chatId);

      try {
        const { error } = await deleteChatSession(chatId);

        if (error) {
          // Revert optimistic update on error
          setChatSessions((prev) => {
            const updated = [...prev];
            const insertIndex = chatSessions.findIndex((s) => s.id === chatId);
            if (insertIndex >= 0 && deletedSession) {
              updated.splice(insertIndex, 0, deletedSession);
            } else if (deletedSession) {
              updated.push(deletedSession);
            }
            return updated;
          });

          console.error("Error deleting chat session:", error);
          return;
        }

        // Remove from title tracking set
        sessionTitleSetRef.current.delete(chatId);

        // Reload sessions first to get the updated list
        const remainingSessions = await loadChatSessions();

        // If we deleted the current chat, handle switching after reloading
        if (wasCurrentChat) {
          if (remainingSessions && remainingSessions.length > 0) {
            // Switch to the most recent session (first one in the list)
            const nextSessionId = remainingSessions[0].id;
            // Clear messages first to prevent showing wrong content
            setMessages([]);
            messagesSessionIdRef.current = nextSessionId;
            setCurrentChatId(nextSessionId);
            // Messages will be loaded by the useEffect hook when currentChatId changes
          } else {
            // No sessions left, create a new one
            setMessages([]);
            setCurrentChatId(null);
            messagesSessionIdRef.current = null;
            await handleNewChat();
          }
        }
      } catch (error) {
        // Revert optimistic update on error
        setChatSessions((prev) => {
          const updated = [...prev];
          const insertIndex = chatSessions.findIndex((s) => s.id === chatId);
          if (insertIndex >= 0 && deletedSession) {
            updated.splice(insertIndex, 0, deletedSession);
          } else if (deletedSession) {
            updated.push(deletedSession);
          }
          return updated;
        });
        console.error("Error in handleDeleteChat:", error);
      } finally {
        setDeletingChatId(null);
      }
    } else {
      // First click: Show confirmation (replace trash icon with checkmark)
      setConfirmDeleteChatId(chatId);
      // Auto-clear confirmation after 3 seconds if not confirmed
      setTimeout(() => {
        setConfirmDeleteChatId((prev) => (prev === chatId ? null : prev));
      }, 3000);
    }
  };

  const handleClearAllChats = async () => {
    if (showClearConfirm) {
      // Prevent if another operation is in progress
      if (deletingChatId || isDeletingAll || isClearingHistory) {
        return;
      }

      // Confirm: Clear all chats
      setIsDeletingAll(true);

      // Optimistic update: clear UI immediately
      const previousSessions = [...chatSessions];
      setChatSessions([]);
      setMessages([]);
      setInput("");

      try {
        const { error } = await deleteAllChatSessions();

        if (error) {
          // Revert optimistic update on error
          setChatSessions(previousSessions);
          console.error("Error clearing all chat sessions:", error);
          // Could add toast notification here: "Failed to clear all chat sessions"
          return;
        }

        // Clear title tracking for all sessions
        sessionTitleSetRef.current.clear();

        // Reload to ensure consistency
        await loadChatSessions();
        await handleNewChat();
        setShowClearConfirm(false);
        // Could add toast notification here: "All chat sessions cleared"
      } catch (error) {
        // Revert optimistic update on error
        setChatSessions(previousSessions);
        console.error("Error in handleClearAllChats:", error);
        // Could add toast notification here: "An error occurred while clearing chats"
      } finally {
        setIsDeletingAll(false);
      }
    } else {
      // First click: Show confirm state
      setShowClearConfirm(true);
      setTimeout(() => setShowClearConfirm(false), 3000);
    }
  };

  const handleClearHistory = async () => {
    if (showClearConfirm) {
      // Prevent if another operation is in progress
      if (deletingChatId || isDeletingAll || isClearingHistory) {
        return;
      }

      // Confirm: Clear current chat messages from backend
      if (!currentChatId) {
        setMessages([]);
        setInput("");
        setShowClearConfirm(false);
        return;
      }

      setIsClearingHistory(true);

      // Optimistic update: clear UI immediately
      const previousMessages = [...messages];
      setMessages([]);
      setInput("");

      try {
        const { error } = await deleteChatMessages(currentChatId);

        if (error) {
          // Revert optimistic update on error
          setMessages(previousMessages);
          console.error("Error clearing chat messages:", error);
          // Could add toast notification here: "Failed to clear chat history"
          return;
        }

        // Remove title flag so it can be set again when user sends a new message
        sessionTitleSetRef.current.delete(currentChatId);

        // Reload sessions to update title in sidebar
        await loadChatSessions();
        setShowClearConfirm(false);
        // Could add toast notification here: "Chat history cleared"
      } catch (error) {
        // Revert optimistic update on error
        setMessages(previousMessages);
        console.error("Error in handleClearHistory:", error);
        // Could add toast notification here: "An error occurred while clearing history"
      } finally {
        setIsClearingHistory(false);
      }
    } else {
      // First click: Show confirm state
      setShowClearConfirm(true);
      setTimeout(() => setShowClearConfirm(false), 3000);
    }
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now - date;
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return "Just now";
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return date.toLocaleDateString();
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, assistantTyping, isLoading]);

  useEffect(() => {
    if (!textareaRef.current) return;
    const el = textareaRef.current;
    el.style.height = "auto";
    el.style.height = Math.min(el.scrollHeight, 150) + "px";
  }, [input]);

  function scrollToBottom() {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }

  // Handle image upload and OCR processing
  const handleImageUpload = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith("image/")) {
      alert("Please upload an image file");
      return;
    }

    // Validate file size (max 10MB)
    if (file.size > 10 * 1024 * 1024) {
      alert("Image size must be less than 10MB");
      return;
    }

    // Show preview
    const reader = new FileReader();
    reader.onloadend = () => {
      setUploadedImagePreview(reader.result);
    };
    reader.readAsDataURL(file);

    // Process OCR client-side using Tesseract.js
    setIsProcessingOCR(true);

    let worker = null;
    try {
      console.log("🔍 Starting OCR processing...");

      // Dynamically import Tesseract.js to avoid SSR issues
      const { createWorker } = await import("tesseract.js");

      // Create Tesseract worker
      worker = await createWorker("eng");

      // Perform OCR
      const result = await worker.recognize(file);
      console.log("🔍 OCR result structure:", {
        hasResult: !!result,
        hasData: !!result?.data,
        dataKeys: result?.data ? Object.keys(result.data) : [],
        hasText: !!result?.data?.text,
        textType: typeof result?.data?.text,
        textLength: result?.data?.text?.length,
      });

      // Extract text safely - Tesseract returns { data: { text: "...", ... } }
      let extractedTextRaw = null;

      // Try multiple possible paths for the text
      if (result?.data?.text) {
        extractedTextRaw = result.data.text;
      } else if (result?.text) {
        extractedTextRaw = result.text;
      } else if (typeof result === "string") {
        extractedTextRaw = result;
      } else {
        console.error("OCR Error: Could not find text in result", result);
        // Try to extract any text from the result structure
        try {
          const resultString = JSON.stringify(result);
          if (
            resultString &&
            resultString !== "{}" &&
            resultString !== "[object Object]"
          ) {
            console.warn("⚠️ Attempting to extract text from result structure");
            extractedTextRaw = resultString;
          }
        } catch (e) {
          console.error("OCR Error: Could not stringify result", e);
        }
      }

      console.log("📝 Extracted text raw:", extractedTextRaw);
      console.log("📝 Extracted text type:", typeof extractedTextRaw);

      // Ensure it's a string and not "[object Object]"
      let extractedText = "";
      if (extractedTextRaw) {
        if (typeof extractedTextRaw === "string") {
          extractedText = extractedTextRaw.trim();
          // Check if it's the literal "[object Object]" string
          if (extractedText === "[object Object]") {
            console.error(
              "OCR Error: Received literal '[object Object]' string"
            );
            alert(
              "Failed to extract text from the image. Please try a clearer image with visible text."
            );
            setUploadedImagePreview(null);
            return;
          }
        } else if (extractedTextRaw && typeof extractedTextRaw === "object") {
          // If it's an object, try to find text property or stringify
          extractedText =
            extractedTextRaw.text ||
            extractedTextRaw.message ||
            JSON.stringify(extractedTextRaw);
          extractedText = extractedText.trim();
          console.warn("⚠️ Extracted text was an object, converted to string");
        } else {
          extractedText = String(extractedTextRaw).trim();
          if (extractedText === "[object Object]") {
            console.error(
              "OCR Error: String conversion resulted in '[object Object]'"
            );
            alert(
              "Failed to extract text from the image. Please try a clearer image with visible text."
            );
            setUploadedImagePreview(null);
            return;
          }
        }
      }

      if (
        !extractedText ||
        extractedText.length === 0 ||
        extractedText === "[object Object]"
      ) {
        console.error("OCR Error: No valid text extracted", {
          extractedText,
          result,
        });
        alert(
          "No text could be extracted from the image. Please try a different image with clearer text."
        );
        setUploadedImagePreview(null);
        return;
      }

      console.log("✅ OCR completed. Confidence:", result?.data?.confidence);
      console.log("📝 Final extracted text length:", extractedText.length);
      console.log(
        "📝 Final extracted text preview:",
        extractedText.substring(0, 200)
      );
      console.log("📝 Final extracted text (full):", extractedText);

      // Final validation - ensure we don't have "[object Object]"
      if (
        extractedText === "[object Object]" ||
        extractedText.includes("[object Object]")
      ) {
        console.error(
          "OCR Error: Detected '[object Object]' in extracted text"
        );
        console.error("OCR result structure:", JSON.stringify(result, null, 2));
        alert(
          "Failed to extract text from the image. The OCR engine returned invalid data. Please try a different image or contact support."
        );
        setUploadedImagePreview(null);
        return;
      }

      if (extractedText && extractedText.length > 0) {
        // Append extracted text to input - will flow through normal pipeline
        // (KB search → ticket creation → command execution)
        const currentInput = String(input || "").trim();
        const newInput = currentInput
          ? `${currentInput}\n\n${extractedText}`
          : extractedText;

        console.log("📝 Setting input with extracted text");
        console.log("📝 Current input length:", currentInput.length);
        console.log("📝 New input length:", newInput.length);

        // Use functional update to ensure we have latest state
        setInput((prevInput) => {
          const prev = String(prevInput || "").trim();
          const combined = prev ? `${prev}\n\n${extractedText}` : extractedText;
          console.log(
            "📝 setInput callback - prev:",
            prev.length,
            "combined:",
            combined.length
          );

          // Also directly update textarea value as a fallback
          if (textareaRef.current) {
            textareaRef.current.value = combined;
          }

          return combined;
        });

        // Wait a moment for state to update, then focus and resize
        setTimeout(() => {
          if (textareaRef.current) {
            // Get the expected value (from the state update we just did)
            const expectedValue = currentInput
              ? `${currentInput}\n\n${extractedText}`
              : extractedText;

            // Ensure textarea has the value (double-check)
            if (textareaRef.current.value !== expectedValue) {
              console.log("⚠️ Textarea value mismatch, updating...");
              textareaRef.current.value = expectedValue;
              // Manually trigger onChange to sync with React state
              setInput(expectedValue);
            }

            textareaRef.current.focus();

            // Auto-resize textarea
            textareaRef.current.style.height = "auto";
            textareaRef.current.style.height =
              Math.min(textareaRef.current.scrollHeight, 150) + "px";

            // Scroll to bottom of textarea to show the new text
            textareaRef.current.scrollTop = textareaRef.current.scrollHeight;

            console.log("✅ Textarea updated with extracted text");
          }
        }, 200);

        console.log(
          "✅ Text extracted from image and inserted. User can review and send to process through pipeline."
        );
      } else {
        alert(
          "No text found in the image. Please try a clearer image with visible text."
        );
        setUploadedImagePreview(null);
      }
    } catch (error) {
      console.error("OCR Error:", error);
      console.error("OCR Error type:", typeof error);
      console.error("OCR Error details:", error);

      // Extract error message safely
      let errorMessage = "Unknown error occurred";
      if (error instanceof Error) {
        errorMessage = error.message || error.toString();
      } else if (typeof error === "string") {
        errorMessage = error;
      } else if (error && typeof error === "object") {
        errorMessage = error.message || error.error || JSON.stringify(error);
      } else {
        errorMessage = String(error);
      }

      alert(`Failed to process image: ${errorMessage}`);
      setUploadedImagePreview(null);
    } finally {
      // Terminate worker
      if (worker) {
        await worker.terminate();
      }
      setIsProcessingOCR(false);
      // Reset file input
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  // Clear image preview
  const clearImagePreview = () => {
    setUploadedImagePreview(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleSend = async (messageToSend = null) => {
    // Use provided message or input state
    // Ensure message is always a string
    let message;
    if (messageToSend !== null) {
      message = String(messageToSend || "");
    } else {
      // Get current input value directly from textarea if available, otherwise use state
      const currentValue = textareaRef.current?.value || input || "";
      message = String(currentValue);
    }

    const trimmed = message.trim();

    if (!trimmed || isLoading) {
      if (!trimmed) {
        console.warn("⚠️ Cannot send empty message");
      }
      return;
    }

    console.log("📤 Sending message, length:", trimmed.length);
    console.log("📤 Message preview:", trimmed.substring(0, 100));

    // Clear input and image preview if we're using the state
    if (messageToSend === null) {
      setInput("");
      setUploadedImagePreview(null);
    }

    // Translate non-English input to English before processing
    let translatedMessage = trimmed;
    let detectedLanguage = "en";

    try {
      // Dynamically import Azure Translator service
      const { azureTranslator } = await import(
        "@/services/azure-translator.service"
      );

      console.log("🔄 Azure Translator: Checking configuration...");
      const isConfigured = azureTranslator.isConfigured();
      console.log(`🔄 Azure Translator configured: ${isConfigured}`);

      if (isConfigured) {
        console.log(
          "🔄 Azure Translator: Detecting language and translating if needed..."
        );
        console.log(
          `🔄 Input text (first 150 chars): ${trimmed.substring(0, 150)}`
        );

        // First, detect the language
        const detection = await azureTranslator.detectLanguage(trimmed);
        detectedLanguage = detection.language || "en";

        console.log(
          `🌐 Detected language: ${detectedLanguage} (confidence: ${
            detection.score || 0
          })`
        );

        // If the detected language is not English, translate to English
        if (detectedLanguage !== "en") {
          console.log(`🔄 Translating from ${detectedLanguage} to English...`);
          const translationResult = await azureTranslator.translate(
            trimmed,
            "en",
            detectedLanguage
          );
          translatedMessage = translationResult.translatedText;

          console.log(`✅ Translation complete:`);
          console.log(
            `   Original (${detectedLanguage}): ${trimmed.substring(0, 200)}`
          );
          console.log(
            `   Translated (en): ${translatedMessage.substring(0, 200)}`
          );
        } else {
          console.log(
            "✅ Message is already in English, no translation needed"
          );
        }
      } else {
        console.warn(
          "⚠️ Azure Translator not configured - check TRANSLATE_KEY and TRANSLATE_ENDPOINT in .env"
        );
        console.warn(
          "⚠️ Proceeding with original message (may cause issues with non-English input)"
        );
      }
    } catch (translationError) {
      console.error(
        "⚠️ Translation error (non-critical, proceeding with original message):",
        translationError
      );
      // Continue with original message if translation fails
      translatedMessage = trimmed;
    }

    // Optimize the user prompt (use translated message)
    const { optimizedPrompt, intent, context } =
      optimizeUserPrompt(translatedMessage);

    // Ensure we have a chat session
    let sessionId = currentChatId;
    if (!sessionId) {
      try {
        // Create a new session if none exists
        const { data: newSession, error: sessionError } =
          await createChatSession("New Chat");
        if (sessionError || !newSession) {
          console.error("Error creating session:", sessionError);
          return;
        }
        sessionId = newSession.id;
        setCurrentChatId(sessionId);
        await loadChatSessions();
      } catch (error) {
        console.error("Error creating session in handleSend:", error);
        return;
      }
    }

    // Ensure content is always a string
    // Store original message for display, but use translated message for processing
    const messageContent = String(trimmed || "");

    const userMessage = {
      id: `temp_${Date.now()}`,
      role: "user",
      content: messageContent, // Show original message to user
    };

    console.log("💬 Creating user message:", {
      id: userMessage.id,
      role: userMessage.role,
      contentLength: userMessage.content.length,
      contentPreview: userMessage.content.substring(0, 50),
      contentType: typeof userMessage.content,
    });

    setMessages((m) => [...m, userMessage]);

    // IMPORTANT: Store user message BEFORE making API call
    // This ensures it's available when processing the response
    // Store the translated message for command analysis and processing
    setLastUserMessage(translatedMessage); // Store translated message for processing
    console.log("💾 Stored lastUserMessage (translated):", translatedMessage);
    if (messageToSend === null) {
      setInput("");
    }
    setIsLoading(true);
    setAssistantTyping(true);
    setSavingMessage(true);

    // Save user message to Supabase
    try {
      // Ensure content is a string before saving
      const contentToSave = String(trimmed || "");
      await addChatMessage(sessionId, "user", contentToSave, {});
    } catch (error) {
      console.error("Error saving user message:", error);
    }

    try {
      const res = await fetch("/api/chatreq", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: translatedMessage, // Send translated English message to pipeline
          user_email: user?.email || null,
          intent: intent,
          context: context,
          language: language || "en", // Pass language preference for voice input processing
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data?.error || "Request failed");
      }

      // Debug: Log the response structure
      console.log("📥 API Response:", {
        action: data.pipeline?.action,
        hasKbArticles: !!data.pipeline?.kb_articles,
        kbArticlesCount: data.pipeline?.kb_articles?.length,
        resultAction: data.pipeline?.result?.action,
        fullPipeline: data.pipeline,
      });

      // Use enhanced response formatter with optimized prompt info
      let formatted;
      let kbArticles = null;

      try {
        // Check if this is a knowledge base response
        // The pipeline returns the object directly, so check data.pipeline.action (not data.pipeline.result.action)
        const isKBResponse =
          data.pipeline?.action === "knowledge_base" &&
          data.pipeline?.kb_articles;
        console.log("🔍 Checking KB response:", {
          isKBResponse,
          action: data.pipeline?.action,
          hasKbArticles: !!data.pipeline?.kb_articles,
          kbArticlesLength: data.pipeline?.kb_articles?.length,
        });

        if (isKBResponse) {
          console.log("✅ KB Response detected, formatting KB articles...");
          kbArticles = data.pipeline.kb_articles;
          formatted = formatKnowledgeBaseResponse(
            data.pipeline.kb_articles,
            data.pipeline.kb_query || trimmed,
            user?.role || null
          );
          console.log("📝 Formatted KB response length:", formatted.length);
        }
        // Check if ticket was created (and no KB found)
        else if (
          (data.pipeline?.result?.action === "create" ||
            data.pipeline?.result?.ticket_created) &&
          !data.pipeline?.prevent_ticket_creation
        ) {
          console.log(
            "✅ Ticket creation detected, formatting ticket response..."
          );
          const ticketId =
            data.pipeline?.result?.ticket_id ||
            data.pipeline?.result?.data?.id ||
            data.pipeline?.result?.glpi_response?.id ||
            "Pending";
          const assignedToName =
            data.pipeline?.result?.assigned_to_name ||
            data.pipeline?.result?.assignedToName ||
            null;

          formatted = `## Ticket Created Successfully

Your support ticket has been created:

**Ticket ID:** #${ticketId}  
**Status:** New  
${
  assignedToName
    ? `**Assigned To:** ${assignedToName} (automatically assigned based on workload)`
    : "**Assigned To:** Will be assigned shortly"
}

### What Happens Next?
1. You'll receive a confirmation email within 5 minutes
2. ${
            assignedToName
              ? `Support team member **${assignedToName}** has been automatically assigned`
              : "A support team member will be assigned"
          } based on workload
3. You'll get your first update within 2 business hours

### Need Immediate Help?
- Email: helpdesk@powergrid.com
- Phone: x5555

We'll keep you updated on the progress of your ticket.`;
        }
        // Check if this is a password reset request (requires verification)
        else if (
          data.pipeline?.action === "password_reset" &&
          data.pipeline?.requiresVerification
        ) {
          console.log(
            "🔐 Password reset detected - showing verification modal"
          );
          formatted =
            data.pipeline?.message ||
            "I've sent a verification code to your email. Please enter it to reset your password.";

          // IMPORTANT: Only store verification data - DO NOT execute password reset yet
          // Password reset will ONLY happen when user enters code in modal
          setVerificationData({
            user_id: data.pipeline?.user_id,
            email: data.pipeline?.contact,
            method: data.pipeline?.verificationMethod || "email",
            action: "password_reset",
          });

          // Show modal - user must enter code before password reset executes
          setShowVerificationModal(true);

          // CRITICAL: Do NOT execute password reset here - wait for user to enter code
          console.log(
            "⏳ Waiting for user to enter verification code before executing password reset"
          );
        }
        // Check if this is a command confirmation request
        else if (
          data.pipeline?.action === "command_confirmation_required" &&
          data.pipeline?.command
        ) {
          console.log("🔧 Command confirmation required");
          formatted =
            data.pipeline.message ||
            `I can help you with that by running: **${data.pipeline.commandDescription}**\n\nWould you like me to execute this command?`;

          // Store command data for confirmation modal
          // Use userQuery from pipeline response (most reliable - comes from backend)
          // Fallback to messages array, lastUserMessage, or trimmed if not in response
          const userQueryFromPipeline = data.pipeline.userQuery || "";
          const lastUserMsg =
            messages.length > 0 &&
            messages[messages.length - 1]?.role === "user"
              ? messages[messages.length - 1].content
              : lastUserMessage || trimmed || "";

          // Prefer userQuery from pipeline (most reliable), fallback to other sources
          const finalUserQuery = userQueryFromPipeline || lastUserMsg || "";

          console.log("🔧 Storing command confirmation data...");
          console.log("📝 userQuery from pipeline:", userQueryFromPipeline);
          console.log("📝 lastUserMsg from messages:", lastUserMsg);
          console.log("📝 Final userQuery:", finalUserQuery);

          const confirmationDataToStore = {
            command: data.pipeline.command,
            commandDescription:
              data.pipeline.commandDescription || data.pipeline.command,
            confidence: data.pipeline.confidence,
            userQuery: finalUserQuery, // Store user's original query for output analysis
          };

          console.log(
            "📦 Storing confirmationData:",
            JSON.stringify(confirmationDataToStore, null, 2)
          );
          console.log(
            "📦 userQuery being stored:",
            confirmationDataToStore.userQuery
          );
          console.log(
            "📦 userQuery length:",
            confirmationDataToStore.userQuery?.length || 0
          );
          console.log(
            "📦 userQuery truthy:",
            !!confirmationDataToStore.userQuery
          );

          // CRITICAL: Store userQuery in sessionStorage as backup
          // This ensures it's available even if React state updates are delayed
          if (confirmationDataToStore.userQuery) {
            try {
              sessionStorage.setItem(
                `command_userQuery_${confirmationDataToStore.command}`,
                confirmationDataToStore.userQuery
              );
              console.log(
                "💾 Stored userQuery in sessionStorage:",
                confirmationDataToStore.userQuery
              );
            } catch (error) {
              console.warn(
                "⚠️ Failed to store userQuery in sessionStorage:",
                error
              );
            }
          }

          setCommandConfirmationData(confirmationDataToStore);

          // Show confirmation modal
          setShowCommandConfirmation(true);
        }
        // Check if this is a command execution response (after confirmation)
        else if (
          data.pipeline?.action === "command_execution" &&
          data.pipeline?.message
        ) {
          console.log("🔧 Command execution response detected");
          formatted = data.pipeline.message;
        }
        // Check if this is a general query response (from self-service)
        else if (
          data.pipeline?.result?.action === "general" &&
          data.pipeline?.result?.message
        ) {
          // The message from self-service should already be well-formatted
          const message = data.pipeline.result.message;

          // Safety check: if the message contains the prompt text, it's an error
          if (
            message.includes(
              "Please provide a comprehensive, well-formatted"
            ) &&
            message.includes("CRITICAL FORMATTING REQUIREMENTS")
          ) {
            console.error(
              "⚠️ Received prompt text instead of response - this is an error"
            );
            formatted =
              "## Service Temporarily Unavailable\n\nI apologize, but I'm having trouble processing your request right now. Please try again or contact IT helpdesk at **helpdesk@powergrid.com** or call **x5555** for immediate assistance.";
          } else {
            formatted = message;
          }
        } else {
          formatted = formatEnhancedResponse(data.pipeline, trimmed, {
            intent,
            context,
          });
        }
      } catch (error) {
        console.error("Response formatting error:", error);
        // Fallback with proper formatting
        const fallbackResponse =
          data?.response ||
          data?.message ||
          data?.pipeline?.result?.message ||
          "I've processed your request. How can I help you further?";
        formatted = `## Assistant Response\n\n${fallbackResponse}`;
      }

      // Smart typing delay based on content and intent
      const baseDelay = intent === "create_ticket" ? 1200 : 800;
      const typingDelay = Math.min(baseDelay + formatted.length * 8, 3000);
      await new Promise((r) => setTimeout(r, typingDelay));

      // Ensure content is always a string
      const messageContent = String(formatted || "");

      const assistantMessage = {
        id: `temp_${Date.now()}`,
        role: "assistant",
        content: messageContent,
      };

      console.log("💬 Creating assistant message:", {
        id: assistantMessage.id,
        role: assistantMessage.role,
        contentLength: assistantMessage.content.length,
        contentType: typeof assistantMessage.content,
      });

      // Add KB articles metadata if available
      if (kbArticles && kbArticles.length > 0) {
        assistantMessage.kb_articles = kbArticles;
        assistantMessage.kb_query = trimmed;
      }

      setMessages((m) => [...m, assistantMessage]);

      // Save assistant message to Supabase
      try {
        const metadata = {};
        if (kbArticles && kbArticles.length > 0) {
          metadata.kb_articles = kbArticles;
          metadata.kb_query = trimmed;
        }
        // Ensure content is a string before saving
        const contentToSave = String(formatted || "");
        await addChatMessage(sessionId, "assistant", contentToSave, metadata);
      } catch (error) {
        console.error("Error saving assistant message:", error);
      } finally {
        setSavingMessage(false);
      }
    } catch (err) {
      const errMsg = `## System Connection Issue

### Temporary Service Interruption
I'm currently unable to reach our support systems. This is usually temporary.

### Immediate Actions:
1. **Check your network connection**
2. **Try refreshing in 2-3 minutes**
3. **For urgent issues, call: 1-800-IT-SUPPORT**

### Technical Details:
- **Error:** ${err.message}
- **Time:** ${new Date().toLocaleTimeString()}
- **Status:** Monitoring systems

*We're working to restore full functionality. Your patience is appreciated.*`;

      // Ensure content is always a string
      const errorContent = String(errMsg || "");

      const errorMessage = {
        id: `temp_${Date.now()}`,
        role: "assistant",
        content: errorContent,
      };

      console.log("💬 Creating error message:", {
        id: errorMessage.id,
        role: errorMessage.role,
        contentLength: errorMessage.content.length,
        contentType: typeof errorMessage.content,
      });
      setMessages((m) => [...m, errorMessage]);

      // Save error message to Supabase if we have a session
      if (sessionId) {
        try {
          // Ensure content is a string before saving
          const contentToSave = String(errMsg || "");
          await addChatMessage(sessionId, "assistant", contentToSave, {
            error: true,
          });
        } catch (error) {
          console.error("Error saving error message:", error);
        }
      }
    } finally {
      setIsLoading(false);
      setAssistantTyping(false);
      setSavingMessage(false);
    }
  };

  const handleKBHelpful = async (articles, query) => {
    try {
      // Record helpful feedback for all shown articles
      for (const article of articles) {
        await fetch(`/api/knowledge-base/articles/${article.id}/feedback`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            was_helpful: true,
            query: query,
          }),
        }).catch((err) => console.error("Failed to record KB feedback:", err));
      }

      // Add confirmation message
      const confirmation = {
        id: `temp_${Date.now()}`,
        role: "assistant",
        content:
          "## Great!\n\nI'm glad the articles helped resolve your issue. If you need any further assistance, feel free to ask!",
      };
      setMessages((m) => [...m, confirmation]);

      // Save confirmation message to Supabase
      if (currentChatId) {
        try {
          await addChatMessage(
            currentChatId,
            "assistant",
            confirmation.content,
            {}
          );
        } catch (error) {
          console.error("Error saving confirmation message:", error);
        }
      }
    } catch (error) {
      console.error("Error recording KB feedback:", error);
    }
  };

  const handleKBNotHelpful = async (query) => {
    // Create a ticket automatically when user says KB articles didn't help
    try {
      setIsLoading(true);
      setAssistantTyping(true);

      // Ensure we have a chat session
      if (!currentChatId) {
        const { data: newSession, error: sessionError } =
          await createChatSession("New Chat");
        if (sessionError || !newSession) {
          console.error("Error creating session:", sessionError);
          return;
        }
        setCurrentChatId(newSession.id);
        await loadChatSessions();
      }

      // Add a user message indicating they need help
      const userMessage = {
        id: `temp_${Date.now()}`,
        role: "user",
        content: `I still need help with: ${query}`,
      };
      setMessages((m) => [...m, userMessage]);

      // Save user message to Supabase
      try {
        await addChatMessage(currentChatId, "user", userMessage.content, {});
      } catch (error) {
        console.error("Error saving user message:", error);
      }

      // Call the API to create a ticket
      // Use explicit ticket creation language to ensure it's treated as "create" action
      // The LLM router looks for negative sentiment and technical issues to determine "create" action
      const ticketRequestMessage = `${query} - I need help creating a support ticket for this issue`;

      console.log(
        "🎫 Creating ticket from KB 'Not Helpful' button:",
        ticketRequestMessage
      );

      const res = await fetch("/api/chatreq", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: ticketRequestMessage, // Explicit ticket creation request
          user_email: 8,
          skip_kb_search: true, // Skip KB search since user already viewed articles and still needs help
        }),
      });

      const data = await res.json();

      // Check for rate limiting (status 429 or rate_limited action)
      if (res.status === 429 || data.pipeline?.action === "rate_limited") {
        const rateLimitInfo = data.pipeline?.rateLimitInfo || {};
        const limitType = rateLimitInfo.limitType || "time";

        // Format wait message based on limit type
        let waitMessage = "";
        if (limitType === "daily") {
          // For daily limit, show hours until midnight
          const waitTimeHours =
            rateLimitInfo.waitTimeHours ||
            (rateLimitInfo.waitTimeMinutes
              ? Math.ceil(rateLimitInfo.waitTimeMinutes / 60)
              : null);
          if (waitTimeHours) {
            waitMessage = ` You can create tickets again in approximately ${waitTimeHours} hour(s) (at midnight).`;
          } else {
            waitMessage = ` You can create tickets again tomorrow.`;
          }
        } else if (limitType === "time") {
          // For time-based limit, show minutes
          const waitTimeMinutes =
            rateLimitInfo.waitTimeMinutes ||
            (rateLimitInfo.waitTime
              ? Math.ceil(rateLimitInfo.waitTime / 60)
              : null);
          if (waitTimeMinutes) {
            waitMessage = ` Please wait ${waitTimeMinutes} minute(s) before trying again.`;
          }
        }

        const formatted = `## Rate Limit Exceeded

${
  data.pipeline?.message || "You have reached the ticket creation limit."
}${waitMessage}

**Current Limits:**
- Maximum 20 tickets per day
- Minimum 2 minutes between tickets

If you need urgent assistance, please contact support directly.`;

        const assistantMessage = {
          id: `temp_${Date.now()}`,
          role: "assistant",
          content: formatted,
        };
        setMessages((m) => [...m, assistantMessage]);

        // Save message to Supabase
        if (currentChatId) {
          try {
            // Ensure content is a string before saving
            const contentToSave = String(formatted || "");
            await addChatMessage(currentChatId, "assistant", contentToSave, {});
          } catch (error) {
            console.error("Error saving rate limit message:", error);
          }
        }

        setIsLoading(false);
        setAssistantTyping(false);
        return;
      }

      // Format the ticket creation response
      let formatted;

      // Check different possible response structures
      const ticketData =
        data.pipeline?.result?.data ||
        data.pipeline?.result?.glpi_response ||
        data.pipeline?.result?.data?.id
          ? data.pipeline.result.data
          : null;

      if (data.pipeline?.result?.action === "create" && ticketData) {
        const ticket = ticketData;
        const ticketId = ticket.id || ticket.ticket_id || "Pending";
        const assignedToName = data.pipeline?.result?.assignedToName || null;

        formatted = `## Ticket Created Successfully

Your support ticket has been created:

**Ticket ID:** #${ticketId}  
**Title:** ${query}  
**Status:** New  
**Priority:** ${
          ticket.priority
            ? ["Low", "Medium", "High", "Critical"][ticket.priority - 1] ||
              "Medium"
            : "Medium"
        }${
          assignedToName
            ? `  
**Assigned To:** ${assignedToName} (automatically assigned based on workload)`
            : ""
        }

### What Happens Next?
1. You'll receive a confirmation email within 5 minutes
2. ${
          assignedToName
            ? `Support team member **${assignedToName}** has been automatically assigned`
            : "A support team member will be assigned"
        } based on workload
3. You'll get your first update within 2 business hours

### Need Immediate Help?
- Email: helpdesk@powergrid.com
- Phone: x5555

We'll keep you updated on the progress of your ticket.`;
      } else if (data.pipeline?.action === "create") {
        // Alternative structure where action is at pipeline level
        formatted = `## Ticket Created Successfully

Your support ticket has been created for: "${query}"

### What Happens Next?
1. You'll receive a confirmation email within 5 minutes
2. A support team member has been automatically assigned based on workload
3. You'll get your first update within 2 business hours

### Need Immediate Help?
- Email: helpdesk@powergrid.com
- Phone: x5555`;
      } else {
        // Fallback if ticket structure is different
        formatted = `## Ticket Request Submitted

Your request for help with "${query}" has been submitted. Our support team will review it and create a ticket for you.

### Next Steps
- You'll receive confirmation shortly
- A support team member will contact you within 2 business hours

### Need Immediate Help?
- Email: helpdesk@powergrid.com
- Phone: x5555`;
      }

      // Add assistant response
      const assistantMessage = {
        id: `temp_${Date.now() + 1}`,
        role: "assistant",
        content: formatted,
      };

      setMessages((m) => [...m, assistantMessage]);

      // Save assistant message to Supabase
      if (currentChatId) {
        try {
          // Ensure content is a string before saving
          const contentToSave = String(formatted || "");
          await addChatMessage(currentChatId, "assistant", contentToSave, {});
        } catch (error) {
          console.error("Error saving assistant message:", error);
        }
      }
    } catch (err) {
      console.error("Error creating ticket:", err);
      const errorMsg = `## Error Creating Ticket

I encountered an issue while creating your ticket. Please try again or contact support directly:

- Email: helpdesk@powergrid.com
- Phone: x5555

Error: ${err.message || "Unknown error"}`;

      const errorMessage = {
        id: `temp_${Date.now() + 1}`,
        role: "assistant",
        content: errorMsg,
      };
      setMessages((m) => [...m, errorMessage]);

      // Save error message to Supabase
      if (currentChatId) {
        try {
          // Ensure content is a string before saving
          const contentToSave = String(errorMsg || "");
          await addChatMessage(currentChatId, "assistant", contentToSave, {
            error: true,
          });
        } catch (error) {
          console.error("Error saving error message:", error);
        }
      }
    } finally {
      setIsLoading(false);
      setAssistantTyping(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="relative w-full h-full flex flex-row overflow-hidden transition-colors duration-300 bg-background">
      {/* Chat History Sidebar */}
      <ChatHistorySidebar
        sidebarOpen={sidebarOpen}
        setSidebarOpen={setSidebarOpen}
        chatSessions={chatSessions}
        loadingSessions={loadingSessions}
        currentChatId={currentChatId}
        showClearConfirm={showClearConfirm}
        onNewChat={handleNewChat}
        onSelectChat={handleSelectChat}
        onDeleteChat={handleDeleteChat}
        onClearHistory={handleClearHistory}
        onClearAllChats={handleClearAllChats}
        formatDate={formatDate}
        deletingChatId={deletingChatId}
        isDeletingAll={isDeletingAll}
        isClearingHistory={isClearingHistory}
        confirmDeleteChatId={confirmDeleteChatId}
      />

      {/* Chat Area with Fixed Input */}
      <div className="relative flex-1 flex flex-col overflow-hidden h-screen min-w-0">
        {/* Sidebar Toggle Button - Positioned based on messages state */}
        {messages.length === 0 ? (
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="cursor-pointer absolute top-4 left-4 z-50 p-2 rounded-lg bg-card border border-border shadow-lg hover:bg-muted transition-colors lg:hidden"
            aria-label="Toggle sidebar"
          >
            {sidebarOpen ? (
              <X className="w-5 h-5 text-foreground" />
            ) : (
              <Menu className="w-5 h-5 text-foreground" />
            )}
          </button>
        ) : null}

        {/* Chat Title - Show when chat is initiated, fixed at top */}
        {messages.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
            className="flex-shrink-0 border-b border-border bg-background pl-3 sm:pl-4 md:px-6 pr-4 md:pr-6 py-3 sm:py-4 flex items-center gap-2 sm:gap-3"
          >
            {/* Burger icon beside title on mobile */}
            <button
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="cursor-pointer lg:hidden p-2 rounded-lg hover:bg-muted transition-colors flex-shrink-0"
              aria-label="Toggle sidebar"
            >
              {sidebarOpen ? (
                <X className="w-5 h-5 text-foreground" />
              ) : (
                <Menu className="w-5 h-5 text-foreground" />
              )}
            </button>
            <h2 className="text-xl font-semibold text-foreground truncate flex-1 min-w-0">
              {chatSessions.find((s) => s.id === currentChatId)?.title ||
                "New Chat"}
            </h2>
          </motion.div>
        )}

        {/* Messages Container */}
        <main
          className="flex-1 overflow-y-auto px-3 sm:px-4 md:px-6 py-4 sm:py-6 pb-4"
          style={{ minHeight: 0 }}
          aria-live="polite"
        >
          <div className="w-full space-y-6">
            {/* Empty State with FAQs */}
            {messages.length === 0 && (
              <>
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.7 }}
                  className="text-center mt-8 md:mt-16 mb-8"
                >
                  <h1 className="text-4xl md:text-5xl font-black mb-4 text-foreground">
                    Chat
                  </h1>
                  <p className="text-lg max-w-xl mx-auto mb-8 leading-relaxed text-muted-foreground">
                    Start a conversation.
                  </p>
                </motion.div>

                {/* FAQ Suggestions - Only show when chat is empty */}
                <div className="w-full">
                  <ChatFAQs
                    userId={user?.user_id}
                    userGlpiId={user?.glpi_id}
                    showOnlyWhenEmpty={true}
                    onFAQClick={(question, sendImmediately = false) => {
                      if (sendImmediately) {
                        // Send the question as a user message immediately
                        handleSend(question);
                      } else {
                        // Just insert into input
                        setInput(question);
                        textareaRef.current?.focus();
                      }
                    }}
                  />
                </div>
              </>
            )}

            {/* Messages */}
            <div className="space-y-4 pb-4">
              <AnimatePresence initial={false}>
                {messages.map((msg) => {
                  const isUser = msg.role === "user";

                  // Ensure content is always a string
                  let messageContent = "";
                  if (typeof msg.content === "string") {
                    messageContent = msg.content;
                  } else if (msg.content && typeof msg.content === "object") {
                    // If content is an object, try to extract text or stringify
                    messageContent =
                      msg.content.text ||
                      msg.content.message ||
                      JSON.stringify(msg.content);
                    console.warn(
                      "⚠️ Message content was an object, converted to string:",
                      msg.id
                    );
                  } else {
                    messageContent = String(msg.content || "");
                  }

                  return (
                    <motion.div
                      key={msg.id}
                      initial={{ opacity: 0, y: 20, scale: 0.95 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: -10, scale: 0.95 }}
                      transition={{
                        duration: 0.4,
                        ease: [0.25, 0.46, 0.45, 0.94],
                      }}
                      className={`flex items-start gap-3 w-full ${
                        isUser ? "justify-end" : "justify-start"
                      }`}
                    >
                      {/* Assistant Avatar - Left Side */}
                      {!isUser && (
                        <div className="flex-shrink-0 flex items-center justify-center w-10 h-10 rounded-2xl border border-border shadow-sm bg-primary/10 text-primary">
                          <Bot className="w-5 h-5" />
                        </div>
                      )}

                      {/* Message Bubble */}
                      <motion.div
                        className={`relative break-words px-6 py-4 rounded-3xl shadow-lg max-w-[85%] md:max-w-[70%] ${
                          isUser
                            ? "bg-primary text-primary-foreground rounded-br-xl"
                            : "bg-card border border-border text-foreground rounded-bl-xl shadow-sm"
                        }`}
                      >
                        <div className="prose prose-sm max-w-none">
                          <MarkdownRenderer isUser={isUser}>
                            {messageContent}
                          </MarkdownRenderer>
                        </div>

                        {/* KB Article Action Buttons */}
                        {!isUser &&
                          msg.kb_articles &&
                          msg.kb_articles.length > 0 && (
                            <div className="mt-4 space-y-2 pt-4 border-t border-border/50">
                              <div className="flex flex-wrap gap-2">
                                <button
                                  onClick={() =>
                                    handleKBHelpful(
                                      msg.kb_articles,
                                      msg.kb_query
                                    )
                                  }
                                  className="cursor-pointer px-4 py-2 bg-primary/10 hover:bg-primary/20 text-primary border border-primary/20 rounded-lg text-sm font-medium transition-colors flex items-center gap-2"
                                >
                                  <CheckCircle className="w-4 h-4" />
                                  Yes, this helped
                                </button>
                                <button
                                  onClick={() =>
                                    handleKBNotHelpful(msg.kb_query)
                                  }
                                  className="cursor-pointer px-4 py-2 bg-muted hover:bg-muted/80 text-foreground border border-border rounded-lg text-sm font-medium transition-colors flex items-center gap-2"
                                >
                                  <XCircle className="w-4 h-4" />
                                  No, I still need help
                                </button>
                              </div>
                            </div>
                          )}

                        <div
                          className={`text-xs mt-3 flex items-center gap-2 ${
                            isUser
                              ? "text-primary-foreground/70"
                              : "text-muted-foreground"
                          }`}
                        >
                          <span>{isUser ? "You" : "AI Assistant"}</span>
                          <span>•</span>
                          <span>
                            {new Date().toLocaleTimeString([], {
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </span>
                        </div>

                        {/* Tail for message bubble */}
                        <div
                          className={`absolute bottom-0 ${
                            isUser ? "-right-1" : "-left-1"
                          } w-4 h-4 ${
                            isUser
                              ? "bg-primary"
                              : "bg-card border-l border-b border-border"
                          } rounded-br-lg transform rotate-45`}
                        />
                      </motion.div>

                      {/* User Avatar - Right Side */}
                      {isUser && (
                        <div className="flex-shrink-0 flex items-center justify-center w-10 h-10 rounded-2xl border border-border shadow-sm bg-primary/20 text-primary font-semibold text-sm overflow-hidden">
                          {user?.profile_pic ? (
                            <img
                              src={user.profile_pic}
                              alt={user?.full_name || "User"}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <span className="text-primary">
                              {getUserInitials(user)}
                            </span>
                          )}
                        </div>
                      )}
                    </motion.div>
                  );
                })}
              </AnimatePresence>

              {/* Typing Indicator */}
              {assistantTyping && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3 }}
                  className="flex items-start gap-3 justify-start"
                >
                  <div className="hidden sm:flex items-center justify-center w-10 h-10 rounded-2xl border border-border shadow-sm bg-primary/10 text-primary">
                    <Bot className="w-5 h-5" />
                  </div>

                  <motion.div
                    initial={{ scale: 0.9 }}
                    animate={{ scale: 1 }}
                    className="bg-card border border-border px-6 py-4 rounded-3xl rounded-bl-xl shadow-sm"
                  >
                    <div className="flex items-center gap-2 text-foreground">
                      <span className="w-2 h-2 rounded-full bg-muted-foreground" />
                      <span className="w-2 h-2 rounded-full bg-muted-foreground" />
                      <span className="w-2 h-2 rounded-full bg-muted-foreground" />
                      <span className="text-sm font-medium ml-2 text-muted-foreground">
                        Typing...
                      </span>
                    </div>
                  </motion.div>
                </motion.div>
              )}
            </div>

            <div ref={messagesEndRef} />
          </div>
        </main>

        {/* Fixed Input Bar */}
        <div className="flex-shrink-0 backdrop-blur-xl border-t border-border z-40 shadow-lg bg-background/95">
          <div className="max-w-4xl mx-auto px-3 sm:px-4 md:px-6 py-3 sm:py-4">
            <motion.div
              layout
              className="flex items-end gap-2 sm:gap-3 backdrop-blur-sm border border-border rounded-2xl p-2 sm:p-3 shadow-lg bg-card/80"
            >
              <div className="flex-1 flex flex-col min-w-0">
                {uploadedImagePreview && (
                  <div className="relative mb-2 inline-block">
                    <img
                      src={uploadedImagePreview}
                      alt="Uploaded preview"
                      className="max-w-[200px] max-h-[100px] object-contain rounded-lg border border-border"
                    />
                    <button
                      onClick={clearImagePreview}
                      className="absolute -top-2 -right-2 bg-destructive text-destructive-foreground rounded-full p-1 hover:bg-destructive/90 transition-colors"
                      title="Remove image"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                )}
                <textarea
                  ref={textareaRef}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder={
                    isProcessingOCR
                      ? "Processing image..."
                      : "Type a message and press Enter to send"
                  }
                  rows={1}
                  disabled={isProcessingOCR}
                  className="flex-1 min-h-[50px] max-h-[150px] resize-none px-4 py-3 bg-transparent border-0 focus:outline-none focus:ring-0 text-base leading-relaxed text-foreground placeholder:text-muted-foreground disabled:opacity-50"
                />
              </div>

              <div className="flex items-center gap-2 flex-shrink-0">
                {/* Image Upload Button */}
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleImageUpload}
                  className="hidden"
                  id="image-upload-input"
                  disabled={isProcessingOCR || isLoading}
                />
                <label
                  htmlFor="image-upload-input"
                  className={`cursor-pointer p-2 rounded-lg transition-colors ${
                    isProcessingOCR || isLoading
                      ? "opacity-50 cursor-not-allowed"
                      : "hover:bg-muted/80 active:bg-muted"
                  }`}
                  title="Upload image for OCR (Extract text from image)"
                >
                  {isProcessingOCR ? (
                    <Loader2 className="h-5 w-5 text-primary animate-spin" />
                  ) : (
                    <ImageIcon className="h-5 w-5 text-muted-foreground hover:text-foreground transition-colors" />
                  )}
                </label>

                {/* Azure Voice Input Button */}
                <AzureVoiceInputButton
                  language={
                    language === "hi" || language === "hinglish"
                      ? "hi-IN"
                      : "en-US"
                  }
                  onTranscript={async (text) => {
                    if (text && text.trim()) {
                      const trimmedText = text.trim();
                      console.log(
                        "🎤 Azure Voice: Transcript received:",
                        trimmedText
                      );
                      console.log(
                        "🎤 Azure Voice: Language:",
                        language || "en"
                      );
                      console.log(
                        "🎤 Azure Voice: Message will be processed through full chatbot pipeline:"
                      );
                      console.log(
                        "   1. Translation (if non-English) - converts to English"
                      );
                      console.log(
                        "   2. optimizeUserPrompt() - analyzes intent"
                      );
                      console.log(
                        "   3. /api/chatreq - processes through pipeline"
                      );
                      console.log("   4. Knowledge Base search");
                      console.log("   5. Ticket creation (if needed)");
                      console.log("   6. Command execution (if needed)");

                      // Set input for visual feedback
                      setInput(trimmedText);

                      // Process through full chatbot pipeline
                      // handleSend will:
                      // - Detect and translate to English if needed
                      // - Optimize the prompt
                      // - Send to /api/chatreq with language parameter
                      // - Process through KB search → ticket creation → command execution
                      setTimeout(() => {
                        handleSend(trimmedText);
                      }, 200);
                    }
                  }}
                  disabled={isLoading}
                  className="shrink-0"
                />

                <motion.button
                  onClick={() => setInput("")}
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  className="cursor-pointer hidden sm:inline-flex px-3 sm:px-4 py-1.5 sm:py-2 text-sm font-medium rounded-xl transition-colors text-muted-foreground hover:text-foreground hover:bg-muted"
                >
                  Clear
                </motion.button>

                <motion.button
                  onClick={handleSend}
                  whileHover={{
                    scale: 1.05,
                    boxShadow: "0 10px 25px -5px rgba(59, 130, 246, 0.4)",
                  }}
                  whileTap={{ scale: 0.95 }}
                  disabled={!input.trim() || isLoading}
                  className="cursor-pointer bg-primary text-primary-foreground p-2.5 sm:p-3 rounded-xl shadow-lg disabled:opacity-40 disabled:cursor-not-allowed transition-all duration-200 relative overflow-hidden min-w-[44px] min-h-[44px] flex items-center justify-center"
                  aria-label="Send message"
                >
                  <div className="relative z-10">
                    {isLoading ? (
                      <motion.div
                        animate={{ rotate: 360 }}
                        transition={{
                          duration: 1,
                          repeat: Infinity,
                          ease: "linear",
                        }}
                        className="w-4 h-4 sm:w-5 sm:h-5 border-2 border-white border-t-transparent rounded-full"
                      />
                    ) : (
                      <motion.span
                        initial={{ scale: 0.8 }}
                        animate={{ scale: 1 }}
                        className="text-base sm:text-lg font-semibold"
                      >
                        ↗
                      </motion.span>
                    )}
                  </div>

                  <motion.div
                    initial={{ x: -20, opacity: 0 }}
                    whileHover={{ x: 0, opacity: 1 }}
                    className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent transform -skew-x-12"
                  />
                </motion.button>
              </div>
            </motion.div>
          </div>
        </div>
      </div>

      {/* Command Confirmation Modal */}
      {showCommandConfirmation && commandConfirmationData && (
        <CommandConfirmationModal
          isOpen={showCommandConfirmation}
          onClose={() => {
            setShowCommandConfirmation(false);
            setCommandConfirmationData(null);
          }}
          onConfirm={async () => {
            setIsExecutingCommand(true);
            try {
              console.log("🔧 Starting command execution...");

              // Add timeout to prevent hanging (90 seconds total)
              const timeoutPromise = new Promise((_, reject) => {
                setTimeout(() => {
                  reject(
                    new Error("Command execution timed out after 90 seconds")
                  );
                }, 90000);
              });

              // Execute the confirmed command with timeout
              // Get userQuery from multiple sources to ensure we have it
              console.log("🔧 Preparing to execute command...");
              console.log(
                "📦 commandConfirmationData object:",
                commandConfirmationData
              );
              console.log(
                "📦 commandConfirmationData.userQuery:",
                commandConfirmationData?.userQuery
              );
              console.log("📦 lastUserMessage state:", lastUserMessage);

              // Try multiple sources for userQuery - ensure we always have a value
              let userQueryToSend = null;
              const commandKey = commandConfirmationData?.command || "";

              // PRIORITY 1: Check sessionStorage (most reliable - persisted)
              try {
                const storedQuery = sessionStorage.getItem(
                  `command_userQuery_${commandKey}`
                );
                if (storedQuery && storedQuery.trim()) {
                  userQueryToSend = storedQuery.trim();
                  console.log(
                    "✅ Using userQuery from sessionStorage:",
                    userQueryToSend
                  );
                  // Clean up after retrieving
                  sessionStorage.removeItem(`command_userQuery_${commandKey}`);
                }
              } catch (error) {
                console.warn("⚠️ Failed to read from sessionStorage:", error);
              }

              // PRIORITY 2: Check commandConfirmationData
              if (!userQueryToSend && commandConfirmationData?.userQuery) {
                const query = String(commandConfirmationData.userQuery).trim();
                if (query) {
                  userQueryToSend = query;
                  console.log(
                    "✅ Using userQuery from commandConfirmationData:",
                    userQueryToSend
                  );
                }
              }

              // PRIORITY 3: Fallback to lastUserMessage
              if (!userQueryToSend && lastUserMessage) {
                const query = String(lastUserMessage).trim();
                if (query) {
                  userQueryToSend = query;
                  console.log(
                    "✅ Using userQuery from lastUserMessage:",
                    userQueryToSend
                  );
                }
              }

              // PRIORITY 4: Fallback to messages array
              if (!userQueryToSend && messages.length > 0) {
                const lastMsg = messages[messages.length - 1];
                if (lastMsg?.role === "user" && lastMsg?.content) {
                  const query = String(lastMsg.content).trim();
                  if (query) {
                    userQueryToSend = query;
                    console.log(
                      "✅ Using userQuery from messages array:",
                      userQueryToSend
                    );
                  }
                }
              }

              if (!userQueryToSend) {
                console.warn("⚠️ No userQuery found in any source!");
                console.warn(
                  "⚠️ commandConfirmationData:",
                  commandConfirmationData
                );
                console.warn("⚠️ lastUserMessage:", lastUserMessage);
                console.warn("⚠️ messages length:", messages.length);
                console.warn("⚠️ sessionStorage check failed or empty");
              } else {
                console.log("✅ Final userQuery to send:", userQueryToSend);
              }

              // Ensure it's never undefined - always null or string
              userQueryToSend = userQueryToSend || null;

              console.log("📦 Final userQueryToSend:", userQueryToSend);
              console.log("📦 userQueryToSend type:", typeof userQueryToSend);
              console.log(
                "📦 userQueryToSend value:",
                JSON.stringify(userQueryToSend)
              );

              // Build request payload - ALWAYS include userQuery field
              // CRITICAL: Only include userQuery if it's not null/empty
              const requestPayload = {
                command: commandConfirmationData.command,
                commandDescription:
                  commandConfirmationData.commandDescription ||
                  commandConfirmationData.command,
              };

              // Only add userQuery if we have a valid value
              if (userQueryToSend && userQueryToSend.trim()) {
                requestPayload.userQuery = String(userQueryToSend).trim();
              } else {
                // Even if null, include it for debugging
                requestPayload.userQuery = null;
                console.error(
                  "❌ ERROR: userQueryToSend is null/empty - this should not happen!"
                );
                console.error(
                  "❌ All sources checked and none provided userQuery"
                );
              }

              console.log(
                "📤 Request payload before stringify:",
                requestPayload
              );
              console.log("📤 userQuery in payload:", requestPayload.userQuery);
              console.log(
                "📤 userQuery type:",
                typeof requestPayload.userQuery
              );
              console.log("📤 userQuery truthy:", !!requestPayload.userQuery);

              // Build final payload - use requestPayload directly
              const finalPayload = requestPayload;

              // Verify the payload before sending
              console.log("📤 FINAL payload object:", finalPayload);
              console.log("📤 FINAL payload keys:", Object.keys(finalPayload));
              console.log(
                "📤 userQuery in finalPayload:",
                finalPayload.userQuery
              );
              console.log("📤 userQuery type:", typeof finalPayload.userQuery);
              console.log(
                "📤 userQuery exists check:",
                "userQuery" in finalPayload
              );

              // Stringify the payload
              const stringifiedPayload = JSON.stringify(finalPayload);
              console.log("📤 Stringified payload:", stringifiedPayload);

              // Verify the stringified version
              const parsedCheck = JSON.parse(stringifiedPayload);
              console.log(
                "📤 Parsed check - userQuery:",
                parsedCheck.userQuery
              );
              console.log(
                "📤 Parsed check - all keys:",
                Object.keys(parsedCheck)
              );

              // CRITICAL: Verify userQuery is in the payload before sending
              let payloadToSend = stringifiedPayload;
              if (!("userQuery" in parsedCheck) || !parsedCheck.userQuery) {
                console.error(
                  "❌ ERROR: userQuery is missing or null in payload!"
                );
                console.error(
                  "❌ Adding userQuery from userQueryToSend:",
                  userQueryToSend
                );
                parsedCheck.userQuery = userQueryToSend || null;
                payloadToSend = JSON.stringify(parsedCheck);
                console.log("✅ Corrected payload:", payloadToSend);
              } else {
                console.log(
                  "✅ userQuery is present in payload:",
                  parsedCheck.userQuery
                );
              }

              // Final verification log
              console.log("🚀 FINAL REQUEST - About to send:");
              console.log("🚀 Body:", payloadToSend);
              const finalCheck = JSON.parse(payloadToSend);
              console.log("🚀 Final check - userQuery:", finalCheck.userQuery);
              console.log("🚀 Final check - keys:", Object.keys(finalCheck));

              // Use the verified payload
              const fetchPromise = fetch("/api/command/execute", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: payloadToSend,
              });

              const res = await Promise.race([fetchPromise, timeoutPromise]);

              if (!res.ok) {
                const errorData = await res.json();
                throw new Error(
                  errorData?.error ||
                    errorData?.details ||
                    "Command execution failed"
                );
              }

              const data = await res.json();
              console.log("✅ Command execution completed:", data);

              // Close modal first
              setShowCommandConfirmation(false);
              setIsExecutingCommand(false);
              setCommandConfirmationData(null);

              // Add execution result as assistant message
              const executionMessage = {
                id: `temp_${Date.now()}`,
                role: "assistant",
                content: data.message || "Command executed successfully.",
              };

              setMessages((m) => [...m, executionMessage]);

              // Save to chat history
              if (currentChatId) {
                try {
                  await addChatMessage(
                    currentChatId,
                    "assistant",
                    executionMessage.content,
                    { command_execution: true }
                  );
                } catch (error) {
                  console.error(
                    "Error saving command execution message:",
                    error
                  );
                }
              }
            } catch (error) {
              console.error("Error executing command:", error);

              // Always reset loading state and close modal
              setIsExecutingCommand(false);
              setShowCommandConfirmation(false);
              setCommandConfirmationData(null);

              // Show error message
              const errorMessage = {
                id: `temp_${Date.now()}`,
                role: "assistant",
                content: `## Command Execution Failed\n\n**Error:** ${
                  error.message || "Unknown error"
                }\n\nPlease try again or contact IT helpdesk at **helpdesk@powergrid.com** or call **x5555**.`,
              };

              setMessages((m) => [...m, errorMessage]);

              // Save error to chat history
              if (currentChatId) {
                try {
                  await addChatMessage(
                    currentChatId,
                    "assistant",
                    errorMessage.content,
                    { error: true }
                  );
                } catch (err) {
                  console.error("Error saving error message:", err);
                }
              }
            }
          }}
          command={commandConfirmationData.command}
          commandDescription={commandConfirmationData.commandDescription}
          isLoading={isExecutingCommand}
        />
      )}

      {/* Password Reset Verification Modal */}
      {showVerificationModal && verificationData && (
        <VerificationModal
          isOpen={showVerificationModal}
          onClose={() => {
            // Only allow closing if verification is successful
            // For password reset, modal should stay open until code is verified
            if (verificationData.action === "password_reset") {
              console.log(
                "⚠️ Cannot close password reset modal - verification required"
              );
              return; // Don't close
            }
            setShowVerificationModal(false);
            setVerificationData(null);
            localStorage.removeItem("pending_verification");
          }}
          allowClose={verificationData.action !== "password_reset"} // Disable close for password reset
          onVerify={async (code) => {
            try {
              console.log(
                "🔐 User entered verification code - executing password reset..."
              );

              // ONLY execute password reset AFTER user enters code
              const response = await fetch(
                "/api/verification/execute-password-reset",
                {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({
                    user_id: verificationData.user_id,
                    code: code,
                    email: verificationData.email,
                  }),
                }
              );

              const result = await response.json();
              console.log("🔐 Password reset API response:", result);

              if (result.success && result.passwordReset) {
                console.log(
                  "✅ Password reset successful - closing modal and adding success message"
                );

                // Close modal FIRST (only after successful verification)
                setShowVerificationModal(false);
                setVerificationData(null);
                // Clear from localStorage
                localStorage.removeItem("pending_verification");

                // THEN add success message to chat
                const successMessage = {
                  id: `temp_${Date.now()}`,
                  role: "assistant",
                  content: `## Password Reset Successful!\n\n${
                    result.message ||
                    "Your password has been reset successfully! Check your email for the new password."
                  }`,
                };
                setMessages((m) => [...m, successMessage]);

                // Save to chat history
                if (currentChatId) {
                  try {
                    await addChatMessage(
                      currentChatId,
                      "assistant",
                      successMessage.content,
                      {}
                    );
                  } catch (err) {
                    console.error("Error saving success message:", err);
                  }
                }

                return { success: true, message: result.message };
              } else {
                return {
                  success: false,
                  error: result.error || "Password reset failed",
                };
              }
            } catch (err) {
              console.error("Error verifying code:", err);
              return { success: false, error: err.message };
            }
          }}
          method={verificationData.method}
          email={verificationData.email}
          expiresIn={600} // 10 minutes
          onResend={async () => {
            try {
              await resendCode(
                {
                  user_id: verificationData.user_id,
                  email: verificationData.email,
                  full_name: user?.full_name || "",
                },
                verificationData.action,
                verificationData.method
              );
            } catch (err) {
              console.error("Error resending code:", err);
            }
          }}
          isLoading={isVerifying}
          error={verificationError}
        />
      )}
    </div>
  );
}
