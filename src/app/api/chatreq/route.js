import { NextResponse } from 'next/server'
import { processUserRequest } from '@/services/pipeline.service'

export async function POST(request) {
  try {
    const { message, user_email } = await request.json()
    
    if (!message) {
      return NextResponse.json({ error: 'Message is required' }, { status: 400 })
    }

    // Execute the 4-part pipeline (now includes general/self-service)
    // Pass 'chat' as source and user_email if available
    const pipelineResult = await processUserRequest(message, 'chat', user_email || null)
    
    return NextResponse.json({ 
      success: true,
      pipeline: pipelineResult,
      user_message: message,
      message: `Action '${pipelineResult.action}' processed successfully` 
    })
  } catch (error) {
    console.error('Pipeline error:', error)
    return NextResponse.json({ 
      error: 'Pipeline processing failed',
      details: error.message 
    }, { status: 500 })
  }
}