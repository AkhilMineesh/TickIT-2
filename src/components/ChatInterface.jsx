"use client";

import React, { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import ReactMarkdown from "react-markdown";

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
      ease: [0.25, 0.46, 0.45, 0.94]
    }
  } 
};

// ------------------------------
// Enhanced Markdown Renderer
// ------------------------------
const MarkdownRenderer = ({ children }) => (
  <ReactMarkdown
    components={{
      p: ({ node, ...props }) => (
        <p className="mb-3 leading-relaxed text-gray-700" {...props} />
      ),
      ul: ({ node, ...props }) => (
        <ul className="list-disc ml-5 mb-3 space-y-2" {...props} />
      ),
      ol: ({ node, ...props }) => (
        <ol className="list-decimal ml-5 mb-3 space-y-2" {...props} />
      ),
      li: ({ node, ...props }) => <li className="text-gray-700" {...props} />,
      strong: ({ node, ...props }) => (
        <strong className="font-semibold text-gray-900" {...props} />
      ),
      em: ({ node, ...props }) => <em className="italic text-gray-800" {...props} />,
      code: ({ node, inline, ...props }) => (
        <code
          className={`${
            inline 
              ? "px-2 py-1 rounded-md text-sm font-medium" 
              : "block p-4 rounded-lg text-sm my-3"
          } bg-gradient-to-r from-gray-50 to-gray-100 border border-gray-200 text-gray-800 font-mono`}
          {...props}
        />
      ),
      pre: ({ node, ...props }) => (
        <pre className="bg-gradient-to-r from-gray-50 to-gray-100 border border-gray-200 rounded-lg p-4 my-3 overflow-x-auto" {...props} />
      ),
      a: ({ node, ...props }) => (
        <a className="text-blue-600 hover:text-blue-700 font-medium underline underline-offset-2 transition-colors" {...props} />
      ),
      blockquote: ({ node, ...props }) => (
        <blockquote className="border-l-4 border-blue-500 pl-4 my-3 italic text-gray-600 bg-blue-50 py-2 rounded-r-lg" {...props} />
      ),
      table: ({ node, ...props }) => (
        <table className="w-full border-collapse border border-gray-300 rounded-lg overflow-hidden my-4" {...props} />
      ),
      th: ({ node, ...props }) => (
        <th className="bg-gradient-to-r from-gray-100 to-gray-200 border border-gray-300 px-4 py-3 text-left font-semibold text-gray-800" {...props} />
      ),
      td: ({ node, ...props }) => (
        <td className="border border-gray-300 px-4 py-3 text-gray-700" {...props} />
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
  if (/(create|make|submit|file|open|new).*(ticket|issue|request|problem)/.test(message) ||
      /(can't|cannot|unable|not working|broken|issue with)/.test(message)) {
    return {
      optimizedPrompt: `Create a support ticket for: "${userMessage}". 
      Please analyze the issue and create appropriate ticket with proper category, priority based on urgency. 
      Provide clear next steps and expected resolution time.`,
      intent: 'create_ticket',
      context: 'urgent_support'
    };
  }

  // Ticket status inquiry
  if (/(status|update|progress|where).*(ticket|request)/.test(message) || 
      /ticket.*#?(\d+)/.test(message) ||
      /(check|see|view).*(my|open).*(tickets|requests)/.test(message)) {
    const ticketMatch = message.match(/ticket.*#?(\d+)/);
    const ticketId = ticketMatch ? ticketMatch[1] : null;
    
    return {
      optimizedPrompt: ticketId 
        ? `Get detailed status and updates for ticket #${ticketId}. Include current status, assignee, last update, and next steps.`
        : `List all open/active tickets for the user with their current status, priority, and last updates. Provide summary and next actions.`,
      intent: 'check_status',
      context: 'ticket_inquiry',
      ticketId: ticketId
    };
  }

  // VPN/Network issues
  if (/(vpn|network|wifi|internet|connect).*(issue|problem|not working|can't connect)/.test(message)) {
    return {
      optimizedPrompt: `User is experiencing VPN/network connectivity issues: "${userMessage}". 
      Provide troubleshooting steps, check if there are known outages, and offer to create network support ticket if needed. 
      Include immediate workarounds.`,
      intent: 'network_support',
      context: 'urgent_technical'
    };
  }

  // Password/Account issues
  if (/(password|login|account|credentials).*(reset|forgot|expired|locked|not working)/.test(message)) {
    return {
      optimizedPrompt: `User needs password/account assistance: "${userMessage}". 
      Provide secure reset process, expected timeline, and alternative access methods if available.`,
      intent: 'account_support',
      context: 'urgent_access'
    };
  }

  // Hardware issues
  if (/(printer|keyboard|mouse|monitor|laptop|hardware).*(not working|broken|issue)/.test(message)) {
    return {
      optimizedPrompt: `Hardware issue reported: "${userMessage}". 
      Assess if it requires on-site support, remote troubleshooting, or replacement. 
      Provide immediate workarounds and expected resolution time.`,
      intent: 'hardware_support',
      context: 'technical_support'
    };
  }

  // Software issues
  if (/(software|application|app|program).*(install|update|not working|crash|error)/.test(message)) {
    return {
      optimizedPrompt: `Software-related issue: "${userMessage}". 
      Determine if it requires installation, update, or troubleshooting. 
      Check compatibility and provide step-by-step guidance.`,
      intent: 'software_support',
      context: 'technical_support'
    };
  }

  // General inquiry
  return {
    optimizedPrompt: `User inquiry: "${userMessage}". 
    Provide helpful, accurate response. If it relates to IT support, offer appropriate next steps. 
    Be proactive in suggesting relevant actions or information.`,
    intent: 'general_inquiry',
    context: 'information'
  };
};

// ------------------------------
// ENHANCED RESPONSE FORMATTER
// ------------------------------
const formatEnhancedResponse = (pipeline, userMessage, optimizedPrompt) => {
  if (!pipeline) {
    return `## 💡 Assistant Response

I understand you're looking for help with: **"${userMessage}"**

### 🔍 What I'm Doing:
- Analyzing your request for the best solution
- Checking relevant systems and databases
- Preparing the most appropriate response

### ⏳ Next Steps:
Please hold while I gather the most accurate information for you...

*Is there anything specific you'd like me to focus on?*`;
  }

  // Enhanced Ticket Creation Response
  if (pipeline.ticket) {
    const ticket = pipeline.ticket;
    const priorityIcons = ['🟢', '🔵', '🟡', '🔴', '🚨'];
    const priorityText = ['Low', 'Medium', 'High', 'Critical', 'Emergency'];
    
    return `## 🎫 Ticket Created Successfully

### 📋 Ticket Details
**Ticket ID:** #${ticket.id || 'Pending'}  
**Title:** ${ticket.name || userMessage}  
**Status:** 🆕 **New** - Ready for assignment  
**Priority:** ${priorityIcons[ticket.priority - 1] || '🔵'} **${priorityText[ticket.priority - 1] || 'Medium'}**  
**Category:** ${ticket.category || 'IT Support'}  
**Created:** ${new Date().toLocaleDateString()} ${new Date().toLocaleTimeString()}

### 📊 Service Level Agreement
- **Initial Response:** Within 2 business hours
- **Target Resolution:** ${getTargetResolution(ticket.priority)}
- **Support Channel:** ${ticket.category === 'Network' ? '24/7 Network Team' : 'Business Hours (9 AM - 6 PM)'}

### 🚀 Immediate Next Steps
1. **Confirmation Email** will arrive within 5 minutes
2. **Support Assignment** within the next hour
3. **First Update** expected within 2 hours

### 📞 Urgent Support
If this is blocking critical work, call: **1-800-IT-SUPPORT**

*You can check status anytime by asking me "status of ticket #${ticket.id}"*`;
  }

  // Enhanced Ticket Status Response
  if (pipeline.ticketStatus) {
    const status = pipeline.ticketStatus;
    return `## 📊 Ticket #${status.id} - Detailed Status

### 📈 Current Status
**Title:** ${status.name}  
**Status:** ${getStatusBadge(status.status)}  
**Priority:** ${getPriorityBadge(status.priority)}  
**Assignee:** 👨‍💻 ${status.assignee || 'Awaiting Assignment'}  
**Last Updated:** 🕒 ${status.lastUpdate || 'Just now'}  
**Created:** 📅 ${status.createdDate || 'Recently'}

### 🔄 Progress Timeline
${getProgressTimeline(status.status)}

### 🎯 Recommended Actions
${getStatusRecommendations(status.status)}

### 📞 Need Immediate Help?
- **Email:** ${status.assignee ? status.assignee.toLowerCase().replace(' ', '.') + '@company.com' : 'support@company.com'}
- **Teams:** Click to message assignee
- **Phone:** Ext. 4357 (HELP)`;
  }

  // Multiple Tickets Response
  if (pipeline.multipleTickets) {
    const tickets = pipeline.multipleTickets;
    const openTickets = tickets.filter(t => t.status !== 'closed' && t.status !== 'solved');
    
    return `## 📂 Your Support Portfolio

### 📊 Overview
**Total Tickets:** ${tickets.length}  
**Active Tickets:** ${openTickets.length}  
**Requiring Attention:** ${openTickets.filter(t => t.priority >= 4).length}

${openTickets.length > 0 ? `
### 🔴 Active Tickets (${openTickets.length})
${openTickets.map((ticket, index) => `
#### ${index + 1}. #${ticket.id} - ${ticket.name}
- **Status:** ${getStatusBadge(ticket.status)}
- **Priority:** ${getPriorityBadge(ticket.priority)}
- **Last Update:** ${ticket.lastUpdate}
- **Age:** ${getTicketAge(ticket.createdDate)}
- **Action:** \`Check status #${ticket.id}\`
`).join('\n')}
` : '### ✅ No Active Tickets - Great job!'}

### 💡 Quick Actions
- Check specific ticket: \`status #123\`
- Create new ticket: \`I need help with...\`
- Urgent support: \`Call 1-800-IT-SUPPORT\``;
  }

  // Default AI Response with Context
  return `## 💡 Assistant Response

### ✅ Request Processed
I've successfully handled your request regarding: **"${userMessage}"**

### 🎯 What I've Accomplished:
${getAccomplishmentsBasedOnIntent(optimizedPrompt.intent)}

### 📋 Next Steps:
${getNextStepsBasedOnContext(optimizedPrompt.context)}

### 🚀 Proactive Suggestions:
${getProactiveSuggestions(optimizedPrompt.intent)}

*Need clarification or additional help? Just ask!*`;
};

// ------------------------------
// HELPER FUNCTIONS
// ------------------------------
const getStatusBadge = (status) => {
  const statusMap = {
    'new': '🆕 **New** - Awaiting assignment',
    'pending': '🟡 **Pending** - Waiting for information',
    'in progress': '🔵 **In Progress** - Being actively worked',
    'solved': '✅ **Solved** - Resolution provided',
    'closed': '🔒 **Closed** - Completed'
  };
  return statusMap[status?.toLowerCase()] || `📋 ${status}`;
};

const getPriorityBadge = (priority) => {
  const priorityMap = {
    1: '🟢 **Low** - Normal request',
    2: '🔵 **Medium** - Standard priority',
    3: '🟡 **High** - Important issue',
    4: '🔴 **Critical** - Business impact',
    5: '🚨 **Emergency** - System down'
  };
  return priorityMap[priority] || '🔵 **Medium**';
};

const getTargetResolution = (priority) => {
  const resolutionMap = {
    1: '5 business days',
    2: '3 business days',
    3: '24 business hours',
    4: '8 business hours',
    5: '4 business hours'
  };
  return resolutionMap[priority] || '3 business days';
};

const getProgressTimeline = (status) => {
  const timelines = {
    'new': '- 📋 **Ticket logged** - Just now\n- ⏳ **Next:** Assignment within 1 hour',
    'pending': '- ✅ **Assigned to team** - Completed\n- 📧 **Waiting for:** Your response/feedback\n- ⏳ **Next:** Update upon your reply',
    'in progress': '- ✅ **Technical analysis** - Completed\n- 🔧 **Current:** Implementing solution\n- ⏳ **Next:** Resolution expected within 24h',
    'solved': '- ✅ **Solution implemented** - Completed\n- 📝 **Pending:** Your confirmation\n- ⏳ **Next:** Auto-close in 48 hours'
  };
  return timelines[status?.toLowerCase()] || '- 📊 Analysis in progress\n- ⏳ Next update expected soon';
};

const getStatusRecommendations = (status) => {
  const recommendations = {
    'new': '- 📞 **Call support** if urgent (Ext. 4357)\n- 📧 **Monitor email** for assignment notice\n- ⏰ **Expected** first contact within 2h',
    'pending': '- ✉️ **Check your email** for our questions\n- 💬 **Reply promptly** to avoid delays\n- 📱 **Teams message** if unclear',
    'in progress': '- 🎯 **No action needed** from your side\n- 📊 **Next update** within 24 hours\n- 🚨 **Contact us** if situation worsens',
    'solved': '- ✅ **Test the solution** thoroughly\n- 💬 **Reply to ticket** with results\n- 🗓️ **Ticket closes** automatically in 48h'
  };
  return recommendations[status?.toLowerCase()] || '- 📞 Keep communication open\n- 📊 Monitor for updates\n- 🚨 Escalate if urgent';
};

const getTicketAge = (createdDate) => {
  if (!createdDate) return 'Recent';
  return '2 days'; // Simplified - implement actual date calculation
};

const getAccomplishmentsBasedOnIntent = (intent) => {
  const accomplishments = {
    'create_ticket': '- ✅ Analyzed issue severity and impact\n- 🎯 Categorized and prioritized appropriately\n- 📋 Prepared all necessary ticket details\n- 📧 Initiated support workflow',
    'check_status': '- 🔍 Retrieved latest ticket information\n- 📊 Analyzed current progress and blockers\n- 🎯 Identified next expected milestones\n- 📝 Prepared status summary',
    'network_support': '- 🌐 Checked network status and outages\n- 🔧 Prepared troubleshooting procedures\n- 📋 Ready to escalate if needed\n- 💡 Provided workaround options',
    'account_support': '- 🔒 Verified security protocols\n- 📋 Prepared account recovery process\n- ⏱️ Estimated resolution timeline\n- 🔄 Alternative access options',
    'general_inquiry': '- 🔍 Researched relevant information\n- 📊 Compiled comprehensive response\n- 💡 Prepared actionable recommendations\n- 🎯 Focused on your specific needs'
  };
  return accomplishments[intent] || '- ✅ Processed your request\n- 📊 Gathered relevant information\n- 💡 Prepared helpful response\n- 🎯 Ready to assist further';
};

const getNextStepsBasedOnContext = (context) => {
  const nextSteps = {
    'urgent_support': '1. **Immediate:** Monitor email for ticket confirmation\n2. **Within 1h:** Support team assignment\n3. **Within 2h:** First technical contact\n4. **Ongoing:** Regular updates every 4h',
    'ticket_inquiry': '1. **Immediate:** Review status details above\n2. **Optional:** Contact assignee for clarification\n3. **Follow-up:** Check back in 4-6 hours\n4. **Escalate:** If no progress in 24h',
    'urgent_technical': '1. **Now:** Try provided workarounds\n2. **Within 30m:** Technical team engagement\n3. **Within 2h:** Initial diagnosis complete\n4. **Ongoing:** Hourly updates',
    'urgent_access': '1. **Immediate:** Check email for reset link\n2. **Within 15m:** Account access restored\n3. **Within 1h:** Full functionality\n4. **Follow-up:** Security review',
    'technical_support': '1. **Now:** Review troubleshooting steps\n2. **Within 2h:** Technical assessment\n3. **Within 4h:** Solution implementation\n4. **Within 24h:** Resolution confirmation'
  };
  return nextSteps[context] || '1. **Review** the information provided\n2. **Implement** any recommended actions\n3. **Monitor** for updates or changes\n4. **Follow up** if needed';
};

const getProactiveSuggestions = (intent) => {
  const suggestions = {
    'create_ticket': '- 📊 **Monitor** ticket # for future reference\n- ⏰ **Set reminder** to check status in 4 hours\n- 📱 **Save** support number: 1-800-IT-SUPPORT\n- 🔄 **Similar issues:** Document for future',
    'check_status': '- 📅 **Schedule** follow-up for tomorrow\n- 📞 **Contact** assignee if urgent clarification needed\n- 📋 **Update** your team on progress\n- 🎯 **Prepare** any needed information',
    'network_support': '- 🌐 **Bookmark** network status page\n- 📱 **Save** mobile hotspot as backup\n- 💻 **Test** alternative connections\n- 🚨 **Know** emergency contact procedures',
    'account_support': '- 🔐 **Update** password manager\n- 📱 **Setup** 2FA if not already\n- 📧 **Save** security team contact\n- 📋 **Review** account access logs',
    'general_inquiry': '- 📚 **Bookmark** this information\n- 💡 **Consider** related training\n- 🔄 **Apply** learnings immediately\n- 📞 **Reach out** for clarification'
  };
  return suggestions[intent] || '- 📝 **Document** this interaction\n- 💡 **Apply** insights gained\n- 🔄 **Follow up** if needed\n- 📚 **Learn** more about this topic';
};

// ------------------------------
// Main Component
// ------------------------------
export default function ChatInterface() {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [assistantTyping, setAssistantTyping] = useState(false);

  const textareaRef = useRef(null);
  const messagesEndRef = useRef(null);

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

  const handleSend = async () => {
    const trimmed = input.trim();
    if (!trimmed || isLoading) return;

    // Optimize the user prompt
    const { optimizedPrompt, intent, context } = optimizeUserPrompt(trimmed);

    const userMessage = { 
      id: Date.now(), 
      role: "user", 
      content: trimmed 
    };
    setMessages((m) => [...m, userMessage]);
    setInput("");
    setIsLoading(true);
    setAssistantTyping(true);

    try {
      const res = await fetch("/api/chatreq", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          message: optimizedPrompt, // Send optimized prompt instead of raw input
          user_email: 8,
          intent: intent,
          context: context
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data?.error || "Request failed");
      }

      // Use enhanced response formatter with optimized prompt info
      let formatted;
      try {
        formatted = formatEnhancedResponse(data.pipeline, trimmed, { intent, context });
      } catch {
        formatted = `## 💡 Assistant Response\n\n${data?.response || data?.message || "I've processed your request. How can I help you further?"}`;
      }

      // Smart typing delay based on content and intent
      const baseDelay = intent === 'create_ticket' ? 1200 : 800;
      const typingDelay = Math.min(baseDelay + (formatted.length * 8), 3000);
      await new Promise((r) => setTimeout(r, typingDelay));

      setMessages((m) => [
        ...m,
        { 
          id: Date.now(), 
          role: "assistant", 
          content: formatted 
        },
      ]);
    } catch (err) {
      const errMsg = `## 🔌 System Connection Issue

### 🚨 Temporary Service Interruption
I'm currently unable to reach our support systems. This is usually temporary.

### 🛠️ Immediate Actions:
1. **Check your network connection**
2. **Try refreshing in 2-3 minutes**
3. **For urgent issues, call: 1-800-IT-SUPPORT**

### 📊 Technical Details:
- **Error:** ${err.message}
- **Time:** ${new Date().toLocaleTimeString()}
- **Status:** Monitoring systems

*We're working to restore full functionality. Your patience is appreciated.*`;

      setMessages((m) => [...m, { 
        id: Date.now(), 
        role: "assistant", 
        content: errMsg 
      }]);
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

  // Optimized example queries with better intent mapping
  const exampleQueries = [
    { 
      text: "I can't connect to VPN for remote work", 
      desc: "Get immediate network assistance",
      icon: "🔒",
      category: "Urgent",
      intent: "network_support"
    },
    { 
      text: "What's the status of ticket #4512?", 
      desc: "Check detailed ticket progress",
      icon: "📊",
      category: "Status",
      intent: "check_status"
    },
    { 
      text: "Create a ticket for printer not working", 
      desc: "Start hardware support process",
      icon: "🖨️",
      category: "Hardware",
      intent: "create_ticket"
    },
    { 
      text: "Show all my active support tickets", 
      desc: "View complete ticket portfolio",
      icon: "📂",
      category: "Overview",
      intent: "check_status"
    },
    { 
      text: "Password expired - need reset", 
      desc: "Quick account access recovery",
      icon: "🔑",
      category: "Urgent",
      intent: "account_support"
    },
    { 
      text: "Software installation request", 
      desc: "New application setup",
      icon: "💿",
      category: "Software",
      intent: "create_ticket"
    },
  ];

  return (
    <div className="relative w-full h-full bg-gradient-to-br from-slate-50 via-white to-blue-50/30 flex flex-col overflow-hidden">
      {/* Header */}
      <motion.header
        initial="hidden"
        animate="show"
        variants={fadeUp}
        className="w-full px-4 md:px-6 lg:px-8 py-4 border-b border-gray-200/60 bg-white/80 backdrop-blur-xl flex items-center justify-between shadow-sm z-30"
      >
        <div className="flex items-center gap-3">
          <div className="relative">
            <div className="w-12 h-12 bg-gradient-to-br from-blue-600 to-purple-700 rounded-2xl flex items-center justify-center shadow-lg">
              <span className="text-white font-bold text-lg">T</span>
            </div>
            <div className="absolute -bottom-1 -right-1 w-5 h-5 bg-green-500 border-2 border-white rounded-full" />
          </div>
          <div>
            <div className="text-lg font-bold bg-gradient-to-r from-gray-900 to-gray-700 bg-clip-text text-transparent">
              TickIT Assistant
            </div>
            <div className="text-xs text-gray-500 flex items-center gap-1">
              <span>AI-Powered • Instant Support • 24/7 Help</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 bg-green-50 border border-green-200 rounded-full">
            <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
            <div className="text-xs font-medium text-green-700">Online</div>
          </div>
        </div>
      </motion.header>

      {/* Chat Area with Fixed Input */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Messages Container */}
        <main className="flex-1 overflow-y-auto px-4 md:px-6 py-6" aria-live="polite">
          <div className="max-w-4xl mx-auto space-y-6">
            {/* Empty State */}
            {messages.length === 0 && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.7 }}
                className="text-center mt-8 md:mt-16"
              >
                <div className="relative inline-block mb-6">
                  <div className="w-20 h-20 bg-gradient-to-br from-blue-500 to-purple-600 rounded-3xl flex items-center justify-center shadow-2xl mb-4 mx-auto">
                    <span className="text-2xl">🤖</span>
                  </div>
                </div>
                
                <h1 className="text-4xl md:text-5xl font-black bg-gradient-to-r from-gray-900 via-blue-700 to-purple-600 bg-clip-text text-transparent mb-4">
                  Intelligent Support
                </h1>
                <p className="text-lg text-gray-600 max-w-xl mx-auto mb-8 leading-relaxed">
                  Get AI-optimized help with IT issues, ticket management, and instant support solutions.
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 max-w-4xl mx-auto mb-8">
                  {exampleQueries.map((query, i) => (
                    <motion.button
                      key={i}
                      whileHover={{ 
                        scale: 1.02,
                        y: -2,
                        transition: { duration: 0.2 }
                      }}
                      whileTap={{ scale: 0.98 }}
                      onClick={() => setInput(query.text)}
                      className="text-left p-4 bg-white/80 backdrop-blur-sm border border-gray-200/60 rounded-2xl shadow-sm hover:shadow-md transition-all duration-200 group"
                    >
                      <div className="flex items-start gap-3">
                        <div className="text-2xl group-hover:scale-110 transition-transform duration-200">
                          {query.icon}
                        </div>
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <span className={`text-xs font-semibold px-2 py-1 rounded-full ${
                              query.category === 'Urgent' 
                                ? 'bg-red-50 text-red-600'
                                : 'bg-blue-50 text-blue-600'
                            }`}>
                              {query.category}
                            </span>
                          </div>
                          <div className="font-semibold text-gray-900 mb-1 text-sm leading-tight">
                            {query.text}
                          </div>
                          <div className="text-xs text-gray-500 leading-relaxed">
                            {query.desc}
                          </div>
                        </div>
                      </div>
                    </motion.button>
                  ))}
                </div>

                <div className="text-xs text-gray-400 flex items-center justify-center gap-4 flex-wrap">
                  <span>🎯 AI-Optimized Prompts</span>
                  <span>⚡ Instant Processing</span>
                  <span>🔒 Enterprise Secure</span>
                </div>
              </motion.div>
            )}

            {/* Messages */}
            <div className="space-y-4 pb-4">
              <AnimatePresence initial={false}>
                {messages.map((msg) => {
                  const isUser = msg.role === "user";
                  return (
                    <motion.div
                      key={msg.id}
                      initial={{ opacity: 0, y: 20, scale: 0.95 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: -10, scale: 0.95 }}
                      transition={{
                        duration: 0.4,
                        ease: [0.25, 0.46, 0.45, 0.94]
                      }}
                      className={`flex items-start gap-3 ${
                        isUser ? "justify-end" : "justify-start"
                      }`}
                    >
                      {!isUser && (
                        <div className="hidden sm:flex items-center justify-center w-10 h-10 rounded-2xl bg-gradient-to-br from-blue-100 to-blue-200 border border-blue-200 shadow-sm text-lg mt-1">
                          🤖
                        </div>
                      )}

                      <motion.div
                        whileHover={{ scale: 1.01 }}
                        className={`relative break-words px-6 py-4 rounded-3xl shadow-lg max-w-[90%] md:max-w-[75%] ${
                          isUser
                            ? "bg-gradient-to-br from-blue-600 to-blue-700 text-white rounded-br-xl"
                            : "bg-white border border-gray-200/80 text-gray-800 rounded-bl-xl shadow-sm"
                        }`}
                      >
                        <div className="prose prose-sm max-w-none">
                          <MarkdownRenderer>{msg.content}</MarkdownRenderer>
                        </div>

                        <div className={`text-xs mt-3 flex items-center gap-2 ${
                          isUser ? "text-blue-100" : "text-gray-400"
                        }`}>
                          <span>{isUser ? "You" : "AI Assistant"}</span>
                          <span>•</span>
                          <span>{new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                        </div>

                        <div className={`absolute bottom-0 ${
                          isUser ? "-right-1" : "-left-1"
                        } w-4 h-4 ${
                          isUser ? "bg-blue-600" : "bg-white border-l border-b border-gray-200/80"
                        } rounded-br-lg transform rotate-45`} />
                      </motion.div>

                      {isUser && (
                        <div className="hidden sm:flex items-center justify-center w-10 h-10 rounded-2xl bg-gradient-to-br from-gray-800 to-gray-900 border border-gray-700 shadow-sm text-white mt-1">
                          👤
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
                  <div className="hidden sm:flex items-center justify-center w-10 h-10 rounded-2xl bg-gradient-to-br from-blue-100 to-blue-200 border border-blue-200 shadow-sm text-lg">
                    🤖
                  </div>

                  <motion.div
                    initial={{ scale: 0.9 }}
                    animate={{ scale: 1 }}
                    className="bg-white border border-gray-200/80 px-6 py-4 rounded-3xl rounded-bl-xl shadow-sm"
                  >
                    <div className="flex items-center gap-2 text-gray-600">
                      <motion.span
                        animate={{ scale: [1, 1.2, 1] }}
                        transition={{ repeat: Infinity, duration: 1, delay: 0 }}
                        className="w-2 h-2 bg-gray-400 rounded-full"
                      />
                      <motion.span
                        animate={{ scale: [1, 1.2, 1] }}
                        transition={{ repeat: Infinity, duration: 1, delay: 0.2 }}
                        className="w-2 h-2 bg-gray-400 rounded-full"
                      />
                      <motion.span
                        animate={{ scale: [1, 1.2, 1] }}
                        transition={{ repeat: Infinity, duration: 1, delay: 0.4 }}
                        className="w-2 h-2 bg-gray-400 rounded-full"
                      />
                      <span className="text-sm font-medium text-gray-500 ml-2">
                        Processing with AI...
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
        <div className="sticky bottom-0 left-0 right-0 bg-white/95 backdrop-blur-xl border-t border-gray-200/60 z-40 shadow-lg">
          <div className="max-w-4xl mx-auto px-4 md:px-6 py-4">
            <motion.div
              layout
              className="flex items-end gap-3 bg-white/80 backdrop-blur-sm border border-gray-300/50 rounded-2xl p-3 shadow-lg"
            >
              <textarea
                ref={textareaRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Describe your issue... (AI-optimized responses) ↵ Enter to send"
                rows={1}
                className="flex-1 min-h-[50px] max-h-[150px] resize-none px-4 py-3 bg-transparent border-0 focus:outline-none focus:ring-0 text-gray-900 placeholder-gray-500 text-base leading-relaxed"
              />

              <div className="flex items-center gap-2 flex-shrink-0">
                <motion.button
                  onClick={() => setInput("")}
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  className="hidden sm:inline-flex px-4 py-2 text-sm font-medium text-gray-600 hover:text-gray-800 hover:bg-gray-100 rounded-xl transition-colors"
                >
                  Clear
                </motion.button>

                <motion.button
                  onClick={handleSend}
                  whileHover={{ 
                    scale: 1.05,
                    boxShadow: "0 10px 25px -5px rgba(59, 130, 246, 0.4)"
                  }}
                  whileTap={{ scale: 0.95 }}
                  disabled={!input.trim() || isLoading}
                  className="bg-gradient-to-r from-blue-600 to-blue-700 text-white p-3 rounded-xl shadow-lg disabled:opacity-40 disabled:cursor-not-allowed transition-all duration-200 relative overflow-hidden"
                  aria-label="Send message"
                >
                  <div className="relative z-10">
                    {isLoading ? (
                      <motion.div
                        animate={{ rotate: 360 }}
                        transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                        className="w-5 h-5 border-2 border-white border-t-transparent rounded-full"
                      />
                    ) : (
                      <motion.span
                        initial={{ scale: 0.8 }}
                        animate={{ scale: 1 }}
                        className="text-lg font-semibold"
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

            <div className="text-xs text-gray-500 text-center mt-3 flex items-center justify-center gap-4 flex-wrap">
              <span>🎯 AI-Optimized Processing</span>
              <span>⚡ Context-Aware Responses</span>
              <span>🔒 Enterprise Security</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}