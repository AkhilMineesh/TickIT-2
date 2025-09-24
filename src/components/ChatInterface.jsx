'use client'

import { useState } from 'react'
import { formatTicketResponse } from '@/utils/response-formatter'
import ReactMarkdown from "react-markdown"

export default function ChatInterface() {
  const [messages, setMessages] = useState([])
  const [input, setInput] = useState('')
  const [isLoading, setIsLoading] = useState(false)


  // // Add this helper function in your ChatInterface component
  // const formatTickets = (tickets) => {
  //   if (!tickets || tickets.length === 0) {
  //     return 'No tickets found.'
  //   }
    

  //   return tickets.map((ticket, index) => {
  //     // GLPI returns tickets with numeric keys - map them to meaningful names
  //     const ticketId = ticket['2'] || ticket.id || 'N/A'
  //     const ticketTitle = ticket['1'] || ticket.name || 'No title'
  //     const ticketStatus = ticket['12'] || ticket.status || 'Unknown'
  //     return `${ticket}`;
  //     // return `🎫 Ticket #${ticketId}: ${ticketTitle} (Status: ${getStatusText(ticketStatus)})`
  //   }).join('\n\n')
  // }

  // const getStatusText = (statusCode) => {
  //   const statusMap = {
  //     '1': 'New',
  //     '2': 'Processing',
  //     '3': 'Pending',
  //     '4': 'Solved',
  //     '5': 'Closed',
  //     '6': 'Canceled'
  //   }
  //   return statusMap[statusCode] || statusCode
  // }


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
      console.log("Data: ", data)
      console.log("Data Pipeline: ", data.pipeline)
      console.log("Data User Message: ", data.user_message)
      // In the handleSend function, replace the success handling:
      if (data.success) {
        const formattedMessage = formatTicketResponse(data.pipeline, data.user_message)
  
        setMessages(prev => [...prev, { 
          role: 'system', 
          content: formattedMessage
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
    <div className="bg-white text-black shadow-lg overflow-hidden flex flex-col">
      {/* Header */}
      <div className="pt-2 pb-2 justify-center items-center text-center shadow-lg">
        <h2 className="text-3xl font-bold bg-gradient-to-r from-zinc-900 via-neutral-800 to-slate-700 bg-clip-text text-transparent">
          ~TickIT~
        </h2>
      </div>
      
      {/* Messages Container */}
<div className="h-[28rem] overflow-y-auto p-6 space-y-4 scrollbar-thin scrollbar-thumb-gray-600 scrollbar-track-transparent">
  {messages.length === 0 ? (
    <div className="text-center text-gray-400 mt-20">
      <p className="text-2xl font-bold bg-gradient-to-r from-cyan-400 via-blue-500 to-purple-600 bg-clip-text text-transparent animate-text">
        Nah, I'd Win.
      </p>
      <p className="text-sm mt-4 text-gray-500 max-w-md mx-auto leading-relaxed">
        Try asking:  
        <br />• "I can't connect to the VPN"  
        <br />• "What's the status of my ticket?"  
        <br />• "Update ticket #123 with new information"
      </p>
    </div>
  ) : (
    <div className="space-y-3">
      {messages.map((msg, i) => (
        <div
          key={i}
          className={`flex transition-transform duration-200 ${
            msg.role === 'user' ? 'justify-end' : 'justify-start'
          }`}
        >
          <div
            className={`rounded-2xl px-4 py-2 break-words ${
              msg.role === 'user'
                ? 'bg-gradient-to-r from-zinc-900 via-neutral-800 to-slate-700 text-white rounded-br-none max-w-[50%]'
                : 'bg-gradient-to-l from-gray-900 via-gray-800 to-gray-700 text-white rounded-bl-none border border-gray-200 max-w-[50%]'
            } shadow-sm`}
          >
            <div className="flex items-start gap-2">
              <div>
                <ReactMarkdown>
                  {msg.content}
                </ReactMarkdown>

                {msg.role === 'user' && (
                  <span className="text-gray-400 text-xs block mt-1">You</span>
                )}

                
                {msg.role === 'system' && (
                  <span className="text-gray-400 text-xs block mt-1 w-full text-right">System</span>
                )}
              </div>
            </div>
          </div>
        </div>
      ))}

      {isLoading && (
        <div className="flex justify-start">
          <div className="bg-gradient-to-r from-gray-800 via-gray-700 to-gray-600 border border-gray-500/40 backdrop-blur-md rounded-2xl rounded-bl-none px-4 py-2 shadow-md max-w-[75%] text-gray-200 flex items-center gap-2 animate-pulse">
            
            <span>AI is thinking...</span>
          </div>
        </div>
      )}
    </div>
  )}
</div>

      {/* Input Area */}
      <div className="p-4 border-t border-gray-100 bg-white">
        <div className="flex gap-2">
          <div className="flex-1 relative">
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder="Type your request..."
              className="w-full border border-gray-200 rounded-xl p-2 pr-10 text-sm focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200 resize-none text-black"
              rows="1"
              disabled={isLoading}
            />
            <div className="absolute right-3 bottom-2 text-gray-400 text-xs">
              ⏎ Enter
            </div>
          </div>
          <button
            onClick={handleSend}
            disabled={isLoading || !input.trim()}
            className="bg-black hover:opacity-90 disabled:opacity-50 text-white px-5 rounded-xl font-medium transition-all flex items-center gap-2 shadow"
          >
            {isLoading ? (
              <>
                <div className="w-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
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
        {/* <div className="flex flex-wrap gap-2 mt-3">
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
              className="text-xs bg-gray-100 hover:bg-gray-200 text-gray-700 px-3 rounded-md transition-all border border-gray-200"
            >
              {btn.label}
            </button>
          ))}
        </div> */}
      </div>
  
      {/* Footer */}
      <div className="px-4 py-2 bg-gray-50 border-t border-gray-100">
        <p className="text-xs text-gray-400 text-center">
          ⚡ Powered by AI • Integrated with GLPI • NLP Ready
        </p>
      </div>
    </div>
  )
}  