'use client'

import { useState } from 'react'

export default function ChatInterface() {
  const [messages, setMessages] = useState([])
  const [input, setInput] = useState('')
  const [isLoading, setIsLoading] = useState(false)


  // Add this helper function in your ChatInterface component
  const formatTickets = (tickets) => {
    if (!tickets || tickets.length === 0) {
      return 'No tickets found.'
    }
    

    return tickets.map((ticket, index) => {
      // GLPI returns tickets with numeric keys - map them to meaningful names
      const ticketId = ticket['2'] || ticket.id || 'N/A'
      const ticketTitle = ticket['1'] || ticket.name || 'No title'
      const ticketStatus = ticket['12'] || ticket.status || 'Unknown'
      return `${ticket}`;
      // return `🎫 Ticket #${ticketId}: ${ticketTitle} (Status: ${getStatusText(ticketStatus)})`
    }).join('\n\n')
  }

  const getStatusText = (statusCode) => {
    const statusMap = {
      '1': 'New',
      '2': 'Processing',
      '3': 'Pending',
      '4': 'Solved',
      '5': 'Closed',
      '6': 'Canceled'
    }
    return statusMap[statusCode] || statusCode
  }


  const handleSend = async () => {
    if (!input.trim() || isLoading) return

    // Add user message
    const userMessage = { role: 'user', content: input }
    setMessages(prev => [...prev, userMessage])
    setInput('')
    setIsLoading(true)

    try {
      // Send to API pipeline
      const response = await fetch('/api/ingestion/chat', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json' 
        },
        body: JSON.stringify({ 
          message: input,
          user_email: 'user@powergrid.com' // TODO: Replace with actual user auth
        })
      })

      const data = await response.json()
      
      if (!response.ok) {
        throw new Error(data.error || 'Failed to process request')
      }

      // In the handleSend function, replace the success handling:
      if (data.success) {
        // Show what the AI decided to do
        let systemMessage = ''
        
        switch (data.pipeline.action) {
          case 'create':
            systemMessage = `✅ Ticket created successfully! Ticket ID: ${data.pipeline.result.glpi_response?.id || 'Created'}`
            break
          case 'update':
            systemMessage = `✏️ Ticket updated successfully!`
            break
          case 'list':
            const tickets = data.pipeline.result.glpi_response?.data || []
            const totalCount = data.pipeline.result.glpi_response?.totalcount || 0
            
            if (tickets.length > 0) {
              systemMessage = `📋 **Found ${totalCount} tickets:**\n\n` +
                tickets.map((ticket, index) => {
                  const ticketId = ticket['2'] || 'N/A'
                  const ticketTitle = ticket['1'] || 'No title'
                  const ticketStatus = ticket['12'] || '1'
                  
                  return `🎫 **Ticket #${ticketId}**\n` +
                          `📝 ${ticketTitle}\n` +
                          `📊 Status: ${getStatusText(ticketStatus)}\n` +
                          `━━━━━━━━━━━━━━━━━━━━`
                }).join('\n\n')
            } else {
              systemMessage = `📋 No tickets found matching your criteria.`
            }
            break
          case 'general':
            // For general queries, show the self-service response directly
            systemMessage = data.pipeline.result.message
            break
          default:
            systemMessage = `⚡ Action '${data.pipeline.result.action}' completed successfully!`
        }

        setMessages(prev => [...prev, { 
          role: 'system', 
          content: systemMessage
        }])
} else {
        throw new Error(data.error || 'Unknown error occurred')
      }

    } catch (error) {
      console.error('Chat error:', error)
      
      let errorMessage = '❌ Sorry, there was an error processing your request.'
      if (error.message.includes('GLPI') || error.message.includes('API')) {
        errorMessage = '🔌 GLPI connection issue. Please try again later.'
      } else if (error.message.includes('OpenAI')) {
        errorMessage = '🤖 AI service temporarily unavailable.'
      }

      setMessages(prev => [...prev, { 
        role: 'system', 
        content: errorMessage 
      }])
    } finally {
      setIsLoading(false)
    }
  }

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  const clearChat = () => {
    setMessages([])
  }

  return (
    <div className="backdrop-blur-md bg-white shadow-xl overflow-hidden">
      {/* Header */}
      <div className="p-2 pl-5 pr-5 mt-2 ml-2 mr-2 rounded-2xl box-shadow-xl bg-black text-white">
        <div className="flex justify-between items-center">
          <div>
            <h2 className="text-2xl font-bold tracking-tight">⚡ POWERGRID AI Support</h2>
          </div>
          <button 
            onClick={clearChat}
            className="px-4 py-2 bg-white/20 hover:bg-white/30 rounded-lg text-sm font-medium transition-all backdrop-blur-sm"
          >
            Clear Chat ✨
          </button>
        </div>
      </div>
      
      {/* Messages Container */}
      <div className="h-[28rem] overflow-y-auto p-6 bg-gradient-to-b from-gray-50 to-gray-100">
        {messages.length === 0 ? (
          <div className="text-center text-gray-500 mt-20">
            <div className="text-6xl mb-4 animate-bounce">🤖</div>
            <p className="text-lg font-semibold">How can I help you today?</p>
            <p className="text-sm mt-3 text-gray-600 max-w-md mx-auto leading-relaxed">
              Try asking:  
              <br />• "I can't connect to the VPN"  
              <br />• "What's the status of my ticket?"  
              <br />• "Update ticket #123 with new information"
            </p>
          </div>
        ) : (
          <div className="space-y-4 animate-fadeIn">
            {messages.map((msg, i) => (
              <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-[75%] rounded-2xl px-5 py-3 shadow-sm ${
                  msg.role === 'user' 
                    ? 'bg-blue-600 text-white rounded-br-none' 
                    : 'bg-white text-gray-800 rounded-bl-none border border-gray-200'
                }`}>
                  <div className="flex items-start gap-2">
                    {msg.role === 'system' && <span className="text-lg">🤖</span>}
                    <div>
                      <p className="whitespace-pre-wrap text-sm leading-relaxed">{msg.content}</p>
                      {msg.role === 'user' && (
                        <span className="text-blue-200 text-xs block mt-1">You</span>
                      )}
                    </div>
                    {msg.role === 'user' && <span className="text-lg">👤</span>}
                  </div>
                </div>
              </div>
            ))}
            {isLoading && (
              <div className="flex justify-start">
                <div className="bg-white border border-gray-200 rounded-2xl rounded-bl-none px-5 py-3 shadow-sm max-w-[75%] text-gray-600 flex items-center gap-3">
                  <span className="text-lg">⏳</span>
                  <span className="animate-pulse">AI is thinking...</span>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
      
      {/* Input Area */}
      <div className="p-6 border-t border-gray-200 bg-white">
        <div className="flex gap-3">
          <div className="flex-1 relative">
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder="Type your request... (e.g., 'VPN not working', 'Check my ticket status')"
              className="w-full border border-gray-300 rounded-2xl p-4 pr-12 text-black text-sm focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200 resize-none"
              rows="2"
              disabled={isLoading}
            />
            <div className="absolute right-4 bottom-3 text-gray-400 text-xs">
              ⏎ Enter to send
            </div>
          </div>
          <button 
            onClick={handleSend}
            disabled={isLoading || !input.trim()}
            className="bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 text-white px-6 rounded-2xl font-medium transition-all flex items-center gap-2 shadow-md"
          >
            {isLoading ? (
              <>
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                Sending...
              </>
            ) : (
              <>
                <span>Send</span>
                <span className="text-lg">↗</span>
              </>
            )}
          </button>
        </div>
        
        {/* Quick Action Buttons */}
        <div className="flex flex-wrap gap-2 mt-4">
          {[
            { label: "VPN Issue", text: "I can't connect to the VPN" },
            { label: "Check Status", text: "What's the status of my tickets?" },
            { label: "Printer Problem", text: "My printer is not working" },
            { label: "Software Request", text: "I need software installed" },
          ].map((btn, i) => (
            <button 
              key={i}
              onClick={() => setInput(btn.text)}
              disabled={isLoading}
              className="text-xs bg-gray-100 hover:bg-gray-200 text-gray-700 px-3 py-1 rounded-lg transition-all border border-gray-200 shadow-sm"
            >
              {btn.label}
            </button>
          ))}
        </div>
      </div>
  
      {/* Footer */}
      <div className="px-6 py-3 bg-gradient-to-r from-gray-50 to-gray-100 border-t border-gray-200">
        <p className="text-xs text-gray-500 text-center">
          ⚡ Powered by AI • Integrated with GLPI • NLP Ready
        </p>
      </div>
    </div>
  ) 
}