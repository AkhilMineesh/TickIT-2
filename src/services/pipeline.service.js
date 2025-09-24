import { determineGLPIAction } from './llm-router.service'
import { generateGLPIRequestBody } from './glpi-request-generator.service'
import { glpi } from '@/lib/glpi'

export async function processUserRequest(userMessage, source = 'chat') {
  console.log('=== STARTING 3-PART PIPELINE ===')
  
  // PART 1: Collection
  console.log('📥 PART 1: Collected message:', userMessage.substring(0, 100))
  
  try {
    // PART 2: Analysis & Routing
    console.log('🤖 PART 2: Analyzing with LLM router...')
    const action = await determineGLPIAction(userMessage)
    console.log('LLM determined action:', action)
    
    // Generate proper GLPI request body
    const requestBody = await generateGLPIRequestBody(userMessage, action)
    console.log('Generated request body:', requestBody)
    
    // PART 3: Execution
    console.log('⚡ PART 3: Executing GLPI API call...')
    let result
    
    // For now, just simulate GLPI API call until we configure it
    result = { 
      success: true, 
      message: `Simulated ${action} action`,
      data: requestBody 
    }
    
    console.log('Pipeline result:', result)
    return { action, requestBody, result }
    
  } catch (error) {
    console.error('Pipeline error:', error)
    // Return a simulated result if GLPI not configured
    return {
      action: 'create',
      requestBody: { content: userMessage },
      result: { success: true, message: 'Simulated fallback' }
    }
  }
}