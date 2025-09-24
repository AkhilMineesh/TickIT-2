class GLPIAPI {
  constructor() {
    this.baseURL = process.env.GLPI_BASE_URL
    this.appToken = process.env.GLPI_APP_TOKEN
    this.userToken = process.env.GLPI_USER_TOKEN
    this.sessionToken = null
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

      this.sessionToken = data.session_token
      console.log('✅ GLPI Session initialized successfully')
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

      const data = await response.json()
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

export const glpi = new GLPIAPI()