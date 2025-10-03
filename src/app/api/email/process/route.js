import { NextResponse } from 'next/server'
import { emailService } from '@/services/email-pipeline.service'

export async function POST(request) {
  try {
    const { messageId, action } = await request.json()
    
    console.log(`🛠️ Process route called:`, { messageId, action })

    // Process specific email
    if (messageId) {
      await emailService.processEmail(messageId)
      return NextResponse.json({ 
        success: true, 
        processed: messageId,
        method: 'direct'
      })
    }

    // Check new emails
    if (action === 'check' || !action) {
      const processed = await emailService.checkNewEmails()
      return NextResponse.json({ 
        success: true, 
        processedCount: processed.length,
        method: 'polling'
      })
    }

    // Start/stop watcher
    if (action === 'start') {
      emailService.startEmailWatcher()
      return NextResponse.json({ success: true, action: 'started' })
    }

    if (action === 'stop') {
      emailService.stop()
      return NextResponse.json({ success: true, action: 'stopped' })
    }

    return NextResponse.json({ error: 'Unknown action' }, { status: 400 })

  } catch (error) {
    console.error('💥 Process route error:', error)
    return NextResponse.json({ 
      error: error.message,
      success: false 
    }, { status: 500 })
  }
}

// Get status
export async function GET() {
  const status = {
    service: 'email-process',
    timestamp: new Date().toISOString(),
    watcherActive: emailService.isWatcherActive(),
    fallbackQueue: emailService.getQueueLength()
  }
  
  return NextResponse.json(status)
}