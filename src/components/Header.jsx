'use client'

import { useRouter, usePathname } from 'next/navigation'
import { useState } from 'react'
import { clearUser, getUser } from '@/lib/auth'


export default function Header() {
  const router = useRouter()
  const pathname = usePathname()
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState("")
  const user = getUser()  

  // Example dataset (replace with API, tickets, or DB query)
  const data = ["Network Issue", "Password Reset", "VPN Access", "Email Error", "Printer Not Working"]

  // Filtered results (quick search on type)
  const filtered = data.filter(item => 
    item.toLowerCase().includes(query.toLowerCase())
  )

  return (
    <header className="fixed top-0 left-0 right-0 bg-white-600 rounded-md bg-clip-padding backdrop-filter backdrop-blur-lg bg-opacity-100 shadow-sm z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          {/* Logo */}
          <div className="flex items-center">
            <div className="w-10 h-10 bg-gradient-to-r from-blue-600 to-blue-700 rounded-lg flex items-center justify-center">
              <span className="text-white font-bold text-lg">PG</span>
            </div>
            <div className="ml-3">
              <h1 className="text-xl font-bold text-gray-900">POWERGRID</h1>
              <p className="text-xs text-gray-500">IT Support</p>
            </div>
          </div>

          {/* Search Box */}
          {/* <div className="relative">
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)} // live search on type
              placeholder="Search issues..."
              className="px-3 py-2 text-sm border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-400"
            /> */}

            {/* Quick search results dropdown
            {query && (
              <div className="absolute top-12 left-0 w-60 bg-white border border-gray-200 rounded-lg shadow-md z-50">
                {filtered.length > 0 ? (
                  filtered.map((item, index) => (
                    <div
                      key={index}
                      className="px-3 py-2 hover:bg-gray-100 cursor-pointer text-sm"
                      onClick={() => {
                        alert(`Selected: ${item}`) // replace with navigation
                        setQuery("")
                      }}
                    >
                      {item}
                    </div>
                  ))
                ) : (
                  <div className="px-3 py-2 text-gray-500 text-sm">No results</div>
                )}
              </div>
            )} */}
          {/* </div> */}

          {/* Navigation */}
          <nav className="flex items-center space-x-4">
            <button
              onClick={() => router.push('/employee')}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 cursor-pointer    ${
                pathname === '/'
                  ? 'bg-blue-100 text-blue-700 border border-blue-200'
                  : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
              }`}
            >
              Home
            </button>

            {/* <button
              onClick={() => router.push('/chat')}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 cursor-pointer ${
                pathname === '/chat'
                  ? 'bg-blue-100 text-blue-700 border border-blue-200'
                  : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
              }`}
            >
              Raise a Ticket
            </button> */}
              
            <div className='flex flex-col'>
              <span className="bg-[linear-gradient(270deg,#1d4ed8,#10b981,#8b5cf6)] bg-[length:200%_200%] bg-clip-text text-transparent text-md w-full text-right animate-[gradientMove_2s_ease_infinite]">
                {user?.full_name || 'User'}
              </span>
              <span className='text-gray-400 text-sm'>
                {user?.role === 'admin' ? 'Administrator' : 'Employee'}
              </span>
            </div>
            {/* Inline keyframes for the moving gradient */}
            <style jsx>{`
              @keyframes gradientMove {
                0% { background-position: 0% 50%; }
                50% { background-position: 100% 50%; }
                100% { background-position: 0% 50%; }
              }
            `}</style>


            

            {/* Profile Dropdown */}
            <div className="relative">
              <button
                onClick={() => setOpen(!open)}
                className="rounded-full aspect-square w-10 h-10 border border-gray-200 hover:scale-105 transition-all duration-300 overflow-hidden cursor-pointer"
              >
                <img
                  src="/profile.png"
                  alt="Profile"
                  className="w-10 h-10 object-cover rounded-full"
                />
              </button>

              {open && (
                <div className="absolute right-0 mb-2 w-25 bg-white border border-gray-200 rounded-xl shadow-lg align-center bg-white-600 rounded-md bg-clip-padding backdrop-filter backdrop-blur-lg bg-opacity-100 border border-gray-100">
                  <button
                    onClick={() => {
                      clearUser()
                      if (typeof window !== 'undefined') {
                        localStorage.clear()
                      }
                      setOpen(false)
                      router.push('/login')
                    }}
                    className="w-full px-2 py-2 text-red-700 rounded-xl hover:scale-105 active:scale-95 cursor-pointer transition-all duration-200"
                  >
                    Sign Out
                  </button>
                </div>
              )}
            </div>
          </nav>
        </div>
      </div>
    </header>
  )
}
