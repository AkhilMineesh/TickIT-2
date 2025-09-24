import { determineGLPIAction } from './llm-router.service'
import { generateGLPIRequestBody } from './glpi-request-generator.service'
import { glpi } from '@/lib/glpi'

export async function processUserRequest(userMessage, source = 'chat') {
  console.log('=== STARTING 3-PART PIPELINE ===')
  
  // PART 1: Collection (Already done - we have userMessage)
  console.log('📥 PART 1: Collected message:', userMessage.substring(0, 100))
  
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
  
  if (action === 'create') {
    result = await glpi.createTicket(requestBody)
  } 
  else if (action === 'update') {
    result = await glpi.updateTicket(requestBody)
  }
  else if (action === 'list') {
    result = await glpi.searchTickets(requestBody)
  }
  else {
    throw new Error(`Unknown action: ${action}`)
  }
  
  console.log('GLPI API result:', result)
  return { action, requestBody, result }
}