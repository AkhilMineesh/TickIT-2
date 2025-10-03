require('dotenv').config({ path: 'D:/MyHome/tickit/.env.local' }) // Load environment variables
const { google } = require('googleapis')

async function testGmail() {
  console.log('🔧 Testing Gmail connection...')
  
  // Check if environment variables are loaded
  console.log('Client ID:', process.env.GMAIL_CLIENT_ID ? '✅ Loaded' : '❌ Missing')
  console.log('Client Secret:', process.env.GMAIL_CLIENT_SECRET ? '✅ Loaded' : '❌ Missing')  
  console.log('Refresh Token:', process.env.GMAIL_REFRESH_TOKEN ? '✅ Loaded' : '❌ Missing')

  if (!process.env.GMAIL_CLIENT_ID || !process.env.GMAIL_CLIENT_SECRET || !process.env.GMAIL_REFRESH_TOKEN) {
    console.log('❌ Missing environment variables. Check your .env.local file')
    return false
  }

  const auth = new google.auth.OAuth2(
    process.env.GMAIL_CLIENT_ID,
    process.env.GMAIL_CLIENT_SECRET
  )
  
  // Set BOTH refresh token and access type
  auth.setCredentials({
    refresh_token: process.env.GMAIL_REFRESH_TOKEN,
    scope: 'https://mail.google.com/'
  })

  const gmail = google.gmail({ version: 'v1', auth })

  try {
    console.log('🔄 Testing Gmail API connection...')
    const response = await gmail.users.getProfile({ userId: 'me' })
    console.log('✅ Gmail connection successful!')
    console.log('📧 Account:', response.data.emailAddress)
    return true
  } catch (error) {
    console.error('❌ Gmail connection failed:', error.message)
    
    if (error.code === 401) {
      console.log('💡 Your refresh token might be invalid')
      console.log('🔗 Get a new one from: https://developers.google.com/oauthplayground')
    }
    
    return false
  }
}

testGmail()