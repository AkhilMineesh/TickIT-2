'use client'

import { useState } from 'react'

export default function TestPage() {
  const [result, setResult] = useState('')
  const [loading, setLoading] = useState(false)

  const testOpenAI = async () => {
    setLoading(true)
    try {
      const response = await fetch('/api/test-openai')
      const data = await response.json()
      setResult(JSON.stringify(data, null, 2))
    } catch (error) {
      setResult('Error: ' + error.message)
    }
    setLoading(false)
  }

  const testGLPI = async () => {
    setLoading(true)
    try {
      const response = await fetch('/api/glpi/test')
      const data = await response.json()
      setResult(JSON.stringify(data, null, 2))
    } catch (error) {
      setResult('Error: ' + error.message)
    }
    setLoading(false)
  }

  return (
    <div className="p-8 text-black">
      <h1 className="text-2xl font-bold mb-4">System Tests</h1>
      
      <div className="space-y-4 mb-6">
        <button 
          onClick={testOpenAI}
          disabled={loading}
          className="bg-blue-500 text-white px-4 py-2 rounded mr-2"
        >
          Test OpenAI
        </button>
        
        <button 
          onClick={testGLPI}
          disabled={loading}
          className="bg-green-500 text-white px-4 py-2 rounded"
        >
          Test GLPI
        </button>
      </div>

      {loading && <div>Testing...</div>}
      
      <pre className="bg-gray-100 p-4 rounded">{result}</pre>
    </div>
  )
}