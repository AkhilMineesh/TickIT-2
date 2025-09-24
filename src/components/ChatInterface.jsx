'use client'

import { useState } from 'react'

export default function ChatInterface() {
  const [messages, setMessages] = useState([])
  const [input, setInput] = useState('')
  const [isLoading, setIsLoading] = useState(false)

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

      if (data.success) {
        // Show what the AI decided to do
        let systemMessage = ''
        
        switch (data.pipeline.action) {
          case 'create':
            systemMessage = `✅ Ticket created successfully! AI detected you wanted to create a new support ticket.`
            break
          case 'update':
            systemMessage = `✏️ Ticket updated! AI detected you wanted to update an existing ticket.`
            break
          case 'list':
            systemMessage = `📋 Tickets retrieved! AI detected you wanted to view ticket information.`
            break
          default:
            systemMessage = `⚡ Action '${data.pipeline.action}' completed successfully!`
        }

        setMessages(prev => [...prev, { 
          role: 'system', 
          content: systemMessage
        }])

        // If it's a list action, show the results
        if (data.pipeline.action === 'list' && data.pipeline.result) {
          setMessages(prev => [...prev, { 
            role: 'system', 
            content: `Found ${data.pipeline.result.length || 0} tickets.` 
          }])
        }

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
    <div className="max-width mx-auto bg-white rounded-xl shadow-2xl border border-gray-200">
      {/* Header */}
      <div className="p-6 border-b border-gray-200 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-t-xl">
        <div className="flex justify-between items-center">
          <div>
            <h2 className="text-2xl font-bold">POWERGRID AI Support</h2>
            <p className="text-blue-100 mt-1">Describe your issue in natural language</p>
          </div>
          <button 
            onClick={clearChat}
            className="px-4 py-2 bg-blue-500 hover:bg-blue-400 rounded-lg text-sm font-medium transition-colors"
          >
            Clear Chat
          </button>
        </div>
      </div>
      
      {/* Messages Container */}
      <div className="h-96 overflow-y-auto p-6 bg-gray-50">
        {messages.length === 0 ? (
          <div className="text-center text-gray-500 mt-16">
            <div className="text-6xl mb-4">🤖</div>
            <p className="text-lg font-medium">How can I help you today?</p>
            <p className="text-sm mt-3 text-gray-600 max-w-md mx-auto">
              Try saying: 
              <br />• "I can't connect to the VPN" 
              <br />• "What's the status of my ticket?"
              <br />• "Update ticket #123 with new information"
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {messages.map((msg, i) => (
              <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-[80%] rounded-2xl p-4 ${
                  msg.role === 'user' 
                    ? 'bg-blue-600 text-white rounded-br-none' 
                    : 'bg-gray-200 text-gray-800 rounded-bl-none'
                }`}>
                  <div className="flex items-start gap-2">
                    {msg.role === 'system' && (
                      <span className="text-lg mt-0.5">🤖</span>
                    )}
                    <div>
                      <p className="whitespace-pre-wrap">{msg.content}</p>
                      {msg.role === 'user' && (
                        <span className="text-blue-200 text-xs block mt-1">You</span>
                      )}
                    </div>
                    {msg.role === 'user' && (
                      <span className="text-lg mt-0.5">👤</span>
                    )}
                  </div>
                </div>
              </div>
            ))}
            {isLoading && (
              <div className="flex justify-start">
                <div className="bg-gray-200 text-gray-800 rounded-2xl rounded-bl-none p-4 max-w-[80%]">
                  <div className="flex items-center gap-2">
                    <span className="text-lg">⏳</span>
                    <div className="flex items-center gap-1">
                      <span>AI is thinking</span>
                      <div className="flex space-x-1">
                        <div className="w-2 h-2 bg-gray-600 rounded-full animate-bounce"></div>
                        <div className="w-2 h-2 bg-gray-600 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                        <div className="w-2 h-2 bg-gray-600 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
      
      {/* Input Area */}
      <div className="p-6 border-t border-gray-200">
        <div className="flex gap-3">
          <div className="flex-1 relative">
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder="Describe your issue or request... (e.g., 'VPN not working', 'Check my ticket status', 'Update ticket #123')"
              className="w-full border border-gray-300 rounded-xl p-4 pr-12 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200 resize-none"
              rows="2"
              disabled={isLoading}
            />
            <div className="absolute right-3 bottom-3 text-gray-400 text-sm">
              ⏎ Enter to send
            </div>
          </div>
          <button 
            onClick={handleSend}
            disabled={isLoading || !input.trim()}
            className="bg-blue-600 text-white px-8 rounded-xl hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed font-medium transition-colors flex items-center gap-2"
          >
            {isLoading ? (
              <>
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                Sending...
              </>
            ) : (
              <>
                <span>Send</span>
                <span>↗</span>
              </>
            )}
          </button>
        </div>
        
        {/* Quick Action Buttons */}
        <div className="flex flex-wrap gap-2 mt-4">
          <button 
            onClick={() => setInput("I can't connect to the VPN")}
            disabled={isLoading}
            className="text-xs bg-gray-100 hover:bg-gray-200 text-gray-700 px-3 py-1 rounded-lg transition-colors"
          >
            VPN Issue
          </button>
          <button 
            onClick={() => setInput("What's the status of my tickets?")}
            disabled={isLoading}
            className="text-xs bg-gray-100 hover:bg-gray-200 text-gray-700 px-3 py-1 rounded-lg transition-colors"
          >
            Check Status
          </button>
          <button 
            onClick={() => setInput("My printer is not working")}
            disabled={isLoading}
            className="text-xs bg-gray-100 hover:bg-gray-200 text-gray-700 px-3 py-1 rounded-lg transition-colors"
          >
            Printer Problem
          </button>
          <button 
            onClick={() => setInput("I need software installed")}
            disabled={isLoading}
            className="text-xs bg-gray-100 hover:bg-gray-200 text-gray-700 px-3 py-1 rounded-lg transition-colors"
          >
            Software Request
          </button>
        </div>
      </div>

      {/* Footer Info */}
      <div className="px-6 py-3 bg-gray-50 border-t border-gray-200 rounded-b-xl">
        <p className="text-xs text-gray-500 text-center">
          Powered by AI • GLPI Integration • Natural Language Processing
        </p>
      </div>
    </div>
  )
}