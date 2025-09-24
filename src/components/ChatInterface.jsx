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
    <div className="relative bg-white h-full text-black shadow-lg overflow-hidden flex flex-col items-center">
      {/* Header */}
      <div className="pt-2 pb-2 justify-center items-center text-center shadow-lg w-full">
        <h2 className="text-3xl font-bold bg-gradient-to-r from-zinc-900 via-neutral-800 to-slate-700 bg-clip-text text-transparent">
          TickIT.
        </h2>
      </div>
      
      {/* Messages Container */}
      <div className="h-[90vh] overflow-y-auto justify-center items-center w-[75%] p-6 space-y-4 scrollbar-thin scrollbar-thumb-gray-600 scrollbar-track-transparent">
        {messages.length === 0 ? (
          <div className="text-center text-gray-400 mt-20">
            <h1 className="text-9xl font-bold bg-gradient-to-r from-gray-800 via-slate-600 to-indigo-800 bg-clip-text text-transparent animate-text ">
              Ask. Resolve.
            </h1>
            <p className="text-sm mt-4 text-gray-500 max-w-md mx-auto leading-relaxed">
              Try asking:  
              <br />"I can't connect to the VPN"  
              <br />"What's the status of my ticket?"  
              <br />"Update ticket #123 with new information"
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
                      : 'border border-1 rounded-xl rounded-none shadow-xl max-w-[100%]'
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
                        <span className="text-gray-400 text-xs block mt-1 w-full text-left">System</span>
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
      <div className="absolute bottom-6 flex h-[5%] w-full justify-center items-center">
        {/* <div className="flex gap-2"> */}
          <div className="flex relative justify-center items-center p-5 w-full gap-2">
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              // onKeyPress={handleKeyPress}
              placeholder='Type text here...'
              className="h-10 w-[30%] border border-1 rounded-xl p-2 pr-10 text-sm focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200 resize-none text-black rounded-md bg-clip-padding backdrop-filter backdrop-blur-md bg-opacity-20 border border-black"
              rows="1"
              disabled={isLoading}
            />
            <div className="text-gray-400 text-xs justify-center items-center">
              <button
                onClick={handleSend}
                disabled={isLoading || !input.trim()}
                className="bg-black hover:opacity-90 disabled:opacity-50 text-white pl-2 pr-2 aspect-square rounded-full flex items-center justify-center transition-all shadow scale-90 hover:scale-100"
              >
                {isLoading ? (
                  <div className="border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                ) : (
                  <span className="text-lg">↗</span>
                )}
              </button>
            </div>
            
          </div>
          {/*  */}
        {/* </div> */}
        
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
      {/* <div className="pt-2 h-10 w-full flex items-center justify-center text-center bg-black text-white">
        <p className="text-xs text-white flex justify-center items-center text-center">
          ⚡ Powered by AI • Integrated with GLPI • NLP Ready
        </p>
      </div> */}
    </div>
  )
}  