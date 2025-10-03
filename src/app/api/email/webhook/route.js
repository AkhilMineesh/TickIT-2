import { NextResponse } from 'next/server'
import { emailService } from '@/services/email-pipeline.service'

export async function POST(request) {
  try {
    const body = await request.json()
    console.log('📨 Webhook received:', body)

    // Handle Gmail push notification
    if (body.message && body.message.data) {
      const messageData = JSON.parse(
        Buffer.from(body.message.data, 'base64').toString()
      )
      
      const emailId = messageData.emailId || messageData.historyId
      
      if (emailId) {
        console.log(`🔔 Processing webhook email: ${emailId}`)
        
        // Process immediately but don't wait (non-blocking)
        emailService.processEmail(emailId).catch(error => {
          console.error(`❌ Webhook processing failed for ${emailId}:`, error)
        })
        
        return NextResponse.json({ success: true, received: true })
      }
    }

    // Handle subscription verification
    if (body.type === 'url_verification') {
      return NextResponse.json({ challenge: body.challenge })
    }

    console.log('❓ Unknown webhook format:', body)
    return NextResponse.json({ success: true }) // Always accept

  } catch (error) {
    console.error('💥 Webhook error:', error)
    return NextResponse.json({ success: true }) // Never fail webhook
  }
}

// Health check
export async function GET() {
  return NextResponse.json({ 
    status: 'active', 
    service: 'email-webhook',
    timestamp: new Date().toISOString()
  })
}