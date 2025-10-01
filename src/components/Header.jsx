'use client'

import { useRouter, usePathname } from 'next/navigation'
import { useState } from 'react'
export default function Header() {
  const router = useRouter()
  const pathname = usePathname()
  const [open, setOpen] = useState(false)

  return (
    <header className="fixed top-0 left-0 right-0 bg-white-600 rounded-md bg-clip-padding backdrop-filter backdrop-blur-lg bg-opacity-100 shadow-sm  z-50">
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

          {/* Navigation */}
          <nav className="flex items-center space-x-4">
            <button
              onClick={() => router.push('/')}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors duration-200 ${
                pathname === '/'
                  ? 'bg-blue-100 text-blue-700 border border-blue-200'
                  : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
              }`}
            >
              Home
            </button>

            <button
              onClick={() => router.push('/chat')}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors duration-200 ${
                pathname === '/chat'
                  ? 'bg-blue-100 text-blue-700 border border-blue-200'
                  : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
              }`}
            >
              Madison
            </button>

            
            <div className="relative">
                {/* Profile Button */}
                <button
                    onClick={() => setOpen(!open)}
                    className="rounded-full aspect-square w-10 h-10 border border-gray-200 hover:scale-105 transition-all duration-300 overflow-hidden"
                >
                    <img
                    src="/profile.png"
                    alt="Profile"
                    className="w-10 h-10 object-cover rounded-full"
                    />
                </button>

                {/* Dropdown Menu */}
                {open && (
                    <div className="absolute right-0 mb-2 w-32 bg-white border border-gray-200 rounded-xl shadow-lg align-center">
                    <button
                        onClick={() => alert("Logging out...")}
                        className="w-full px-4 py-2 text-left text-gray-700 rounded-xl"
                    >
                        Logout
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
