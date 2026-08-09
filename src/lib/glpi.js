class GLPIAPI {
  constructor() {
    this.baseURL = process.env.GLPI_BASE_URL
    this.appToken = process.env.GLPI_APP_TOKEN
    this.userToken = process.env.GLPI_USER_TOKEN
    this.sessionToken = null
    
    // Validate environment variables are set
    if (!this.baseURL || !this.appToken || !this.userToken) {
      console.warn("⚠️ GLPI environment variables not fully configured:");
      console.warn(`   GLPI_BASE_URL: ${this.baseURL ? '✅' : '❌ Missing'}`);
      console.warn(`   GLPI_APP_TOKEN: ${this.appToken ? '✅' : '❌ Missing'}`);
      console.warn(`   GLPI_USER_TOKEN: ${this.userToken ? '✅' : '❌ Missing'}`);
      console.warn("   Make sure .env.local is loaded before importing this module");
    }
  }

  async initSession() {
    try {
      console.log('🔐 Attempting GLPI session initialization...')
      console.log('Base URL:', this.baseURL)
      console.log('App Token:', this.appToken ? '***' + this.appToken.slice(-4) : 'MISSING')
      console.log('User Token:', this.userToken ? '***' + this.userToken.slice(-4) : 'MISSING')

      const url = `${this.baseURL}/apirest.php/initSession`
      console.log('Request URL:', url)

      const response = await fetch(url, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `user_token ${this.userToken}`,
          'App-Token': this.appToken
        }
      })

      console.log('GLPI Response Status:', response.status)
      console.log('GLPI Response Headers:', Object.fromEntries(response.headers.entries()))

      if (!response.ok) {
        const errorText = await response.text()
        console.error('GLPI Error Response:', errorText)
        throw new Error(`GLPI initSession failed: ${response.status} - ${errorText}`)
      }

      const data = await response.json()
      console.log('GLPI Session Data:', data)

      // Handle different response formats
      // GLPI can return: { session_token: '...' } or just the token string
      if (typeof data === 'string') {
        this.sessionToken = data
      } else if (data.session_token) {
        this.sessionToken = data.session_token
      } else if (Array.isArray(data) && data[0]?.session_token) {
        this.sessionToken = data[0].session_token
      } else {
        throw new Error(`Failed to extract session token from GLPI response: ${JSON.stringify(data)}`)
      }
      
      if (!this.sessionToken || typeof this.sessionToken !== 'string') {
        throw new Error(`Invalid session token format: ${JSON.stringify(this.sessionToken)}`)
      }
      
      console.log('✅ GLPI Session initialized successfully')
      console.log('   Session Token:', this.sessionToken.substring(0, 10) + '...')
      return this.sessionToken

    } catch (error) {
      console.error('❌ GLPI session initialization failed:', error)
      throw error
    }
  }

  async request(endpoint, options = {}) {
    // Initialize session if not already done
    if (!this.sessionToken) {
      await this.initSession()
    }

    const url = `${this.baseURL}/apirest.php${endpoint}`
    console.log(`🌐 GLPI API Call: ${options.method || 'GET'} ${url}`)

    const headers = {
      'Content-Type': 'application/json',
      'App-Token': this.appToken,
      'Session-Token': this.sessionToken,
      ...options.headers
    }
    
    // Debug: Log token being used (first 10 chars only)
    if (this.sessionToken) {
      console.log(`   Using Session Token: ${this.sessionToken.substring(0, 10)}...`)
    }

    const config = {
      headers,
      ...options
    }

    // Handle request body
    if (config.body && typeof config.body === 'object') {
      config.body = JSON.stringify(config.body)
    }

    try {
      const response = await fetch(url, config)
      console.log(`GLPI API Response Status: ${response.status}`)

      if (!response.ok) {
        const errorText = await response.text()
        console.error(`GLPI API Error ${response.status}:`, errorText)
        throw new Error(`GLPI API error: ${response.status} - ${errorText}`)
      }

      // Handle empty responses
      const contentType = response.headers.get('content-type') || ''
      const text = await response.text()
      
      if (!text || text.trim().length === 0) {
        // Empty response is valid when no results match (e.g., no tickets found)
        console.log('ℹ️ GLPI API returned empty response (no results found)')
        return null
      }

      // Try to parse JSON
      let data
      try {
        data = JSON.parse(text)
      } catch (parseError) {
        console.error('❌ Failed to parse GLPI response as JSON:', text.substring(0, 200))
        throw new Error(`Invalid JSON response from GLPI: ${parseError.message}`)
      }
      
      console.log('GLPI API Success:', data)
      return data

    } catch (error) {
      console.error('GLPI API Request failed:', error)
      throw error
    }
  }

  // === TICKET OPERATIONS ===

  // CREATE - Make a new ticket
  async createTicket(ticketData) {
    return this.request('/Ticket', {
      method: 'POST',
      body: {
        input: ticketData
      }
    })
  }

  // UPDATE - Modify existing ticket
  async updateTicket(ticketId, updateData) {
    return this.request(`/Ticket/${ticketId}`, {
      method: 'PUT',
      body: {
        input: updateData
      }
    })
  }

  // SEARCH - Find tickets with criteria
  async searchTickets(criteria = {}) {
    const searchParams = new URLSearchParams()
    
    // Add search criteria
    Object.entries(criteria).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        searchParams.append(key, value)
      }
    })

    // Force getting all fields
    searchParams.append('forcedisplay', '[1,2,3,4,5,6,7,8,9,10]')

    return this.request(`/search/Ticket?${searchParams.toString()}`)
  }

  // GET specific ticket
  async getTicket(ticketId) {
    return this.request(`/Ticket/${ticketId}`)
  }

  // GET current user's tickets
  async getMyTickets() {
    return this.request('/Ticket', {
      method: 'GET'
    })
  }

  // === CATEGORY OPERATIONS ===
  async getCategories() {
    return this.request('/ITILCategory')
  }

  // === USER OPERATIONS ===
  async getCurrentUser() {
    return this.request('/getFullSession')
  }

  async getUsers() {
    return this.request('/User')
  }

  // Kill session (cleanup)
  async killSession() {
    if (this.sessionToken) {
      await this.request('/killSession')
      this.sessionToken = null
    }
  }
}

// Lazy initialization - only create instance when first accessed
let glpiInstance = null;

function getGlpiInstance() {
  if (!glpiInstance) {
    glpiInstance = new GLPIAPI();
  }
  return glpiInstance;
}

export const glpi = new Proxy({}, {
  get(target, prop) {
    const instance = getGlpiInstance();
    const value = instance[prop];
    // Bind methods to the instance to preserve 'this' context
    if (typeof value === 'function') {
      return value.bind(instance);
    }
    return value;
  }
});