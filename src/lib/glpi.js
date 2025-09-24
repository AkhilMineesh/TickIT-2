class GLPIAPI {
    constructor() {
      this.baseURL = process.env.GLPI_BASE_URL
      this.appToken = process.env.GLPI_APP_TOKEN
      this.userToken = process.env.GLPI_USER_TOKEN
    }
  
    // async request(endpoint, options = {}) {
    //   const url = `${this.baseURL}/apirest.php${endpoint}`
      
    //   const headers = {
    //     'Content-Type': 'application/json',
    //     'App-Token': this.appToken,
    //     'Session-Token': this.userToken,
    //     ...options.headers
    //   }
  
    //   const response = await fetch(url, {
    //     headers,
    //     ...options
    //   })
  
    //   if (!response.ok) {
    //     throw new Error(`GLPI API error: ${response.status}`)
    //   }
  
    //   return response.json()
    // }
  
    // // Get all teams/groups from GLPI
    // async getTeams() {
    //   return this.request('/Group')
    // }
  
    // // Get users in a specific team
    // async getTeamUsers(teamId) {
    //   return this.request(`/Group/${teamId}/User`)
    // }
  
    // // Get categories from GLPI
    // async getCategories() {
    //   return this.request('/ITILCategory')
    // }
  
    // // Create a ticket directly in GLPI (if you want)
    // async createGLPITicket(ticketData) {
    //   return this.request('/Ticket', {
    //     method: 'POST',
    //     body: JSON.stringify({
    //       input: ticketData
    //     })
    //   })
    // }

    async createTicket(ticketData) {
        return this.request('/Ticket', {
          method: 'POST',
          body: JSON.stringify({
            input: ticketData
          })
        })
      }
    
      // UPDATE - Modify existing ticket
      async updateTicket(updateData) {
        const { id, ...updateFields } = updateData
        return this.request(`/Ticket/${id}`, {
          method: 'PUT',
          body: JSON.stringify({
            input: updateFields
          })
        })
      }
    
      // LIST/SEARCH - Find tickets
      async searchTickets(searchCriteria = {}) {
        const queryString = new URLSearchParams(searchCriteria).toString()
        return this.request(`/search/Ticket?${queryString}`)
      }
    
      // GET specific ticket
      async getTicket(ticketId) {
        return this.request(`/Ticket/${ticketId}`)
      }
    }
    
    export const glpi = new GLPIAPI()
