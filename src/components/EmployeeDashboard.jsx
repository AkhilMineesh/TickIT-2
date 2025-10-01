'use client'

import { useState, useEffect } from 'react'
import TicketStats from './dashboard/TicketStats'
import SearchOptions from './dashboard/SearchOptions'
import TicketOverlay from './dashboard/TicketOverlay'

export default function EmployeeDashboard() {
  const [stats, setStats] = useState({
    open: 0,
    inProgress: 0,
    resolved: 0,
    closed: 0,
    total: 0
  })
  const [loading, setLoading] = useState(true)
  const [selectedTicket, setSelectedTicket] = useState(null)
  const [searchResults, setSearchResults] = useState([])
  const [tickets, setTickets] = useState([])

  useEffect(() => {
    fetchDashboardStats()
  }, [])

  const fetchDashboardStats = async () => {
    try {
      setLoading(true)
      // Mock tickets
      const mockTickets = [
        {
          id: 1234,
          name: 'VPN Access Issue',
          status: 'Open',
          urgency: 4,
          priority: 5,
          requester: 'john.doe@powergrid.com',
          assigned_team: 'Network Team',
          created_at: '2024-01-15 10:30:00',
          content: 'User cannot connect to VPN.',
          category: 'Network Access'
        },
        {
          id: 5678,
          name: 'Email Delivery Delay',
          status: 'In Progress',
          urgency: 3,
          priority: 3,
          requester: 'susan.smith@powergrid.com',
          assigned_team: 'Messaging Team',
          created_at: '2024-01-20 14:45:00',
          content: 'Emails are taking hours to deliver.',
          category: 'Email Services'
        },
        {
          id: 9101,
          name: 'Printer Not Responding',
          status: 'Resolved',
          urgency: 2,
          priority: 2,
          requester: 'mark.jones@powergrid.com',
          assigned_team: 'Hardware Support',
          created_at: '2024-01-25 09:15:00',
          content: 'Office printer not responding to requests.',
          category: 'Hardware'
        },
        {
          id: 1121,
          name: 'Password Reset Request',
          status: 'Closed',
          urgency: 1,
          priority: 1,
          requester: 'alice.green@powergrid.com',
          assigned_team: 'IT Helpdesk',
          created_at: '2024-01-28 08:00:00',
          content: 'User forgot password and needed reset.',
          category: 'Account Management'
        }
      ]

      setTickets(mockTickets)
      setSearchResults(mockTickets) // default view = all tickets

      // Update stats
      const mockStats = {
        open: mockTickets.filter(t => t.status === 'Open').length,
        inProgress: mockTickets.filter(t => t.status === 'In Progress').length,
        resolved: mockTickets.filter(t => t.status === 'Resolved').length,
        closed: mockTickets.filter(t => t.status === 'Closed').length,
        total: mockTickets.length
      }
      setStats(mockStats)

    } catch (error) {
      console.error('Failed to fetch dashboard stats:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleSearch = (searchType, query = '') => {
    setLoading(true)
    let results = tickets
  
    if (searchType === 'all') {
      results = tickets // show all
    } 
    else if (searchType === 'status') {
      results = tickets.filter(
        (t) => t.status.toLowerCase() === query.toLowerCase()
      )
    } 
    else if (query.trim() !== '') {
      query = query.toLowerCase()
      if (searchType === 'title') {
        results = tickets.filter((t) => t.name.toLowerCase().includes(query))
      } else if (searchType === 'category') {
        results = tickets.filter((t) => t.category.toLowerCase().includes(query))
      } else if (searchType === 'requester') {
        results = tickets.filter((t) => t.requester.toLowerCase().includes(query))
      }
    }
  
    setSearchResults(results)
    setLoading(false)
  }
  

  const handleTicketClick = (ticket) => {
    setSelectedTicket(ticket)
  }

  const closeOverlay = () => {
    setSelectedTicket(null)
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-6 py-12">

        {/* Dashboard Header */}
        <div className="mb-12">
          <h1 className="text-4xl font-bold text-black tracking-tight">
            IT Support Dashboard
          </h1>
          <p className="text-gray-500 mt-2 text-lg">
            Monitor and manage support tickets efficiently
          </p>
        </div>
        
        <TicketStats stats={stats} loading={loading} />
               
        {/* Search Section */}
        <div className="rounded-2xl bg-white border border-gray-200 shadow-sm p-8">
          <SearchOptions 
            onSearch={handleSearch}
            searchResults={searchResults}
            onTicketClick={handleTicketClick}
            loading={loading}
          />
        </div>

        {/* Ticket Detail Overlay */}
        {selectedTicket && (
          <TicketOverlay 
            ticket={selectedTicket}
            onClose={closeOverlay}
          />
        )}
      </div>
    </div>
  )
}
