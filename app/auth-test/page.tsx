'use client'

import { useAuth } from '@/app/contexts/AuthContext'
import { useRouter } from 'next/navigation'

export default function AuthTestPage() {
  const { user, isAuthenticated, isLoading, logout } = useAuth()
  const router = useRouter()

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Checking authentication...</p>
        </div>
      </div>
    )
  }

  const handleLogout = async () => {
    await logout()
    router.push('/login')
  }

  return (
    <div className="min-h-screen bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-2xl mx-auto">
        <div className="bg-white shadow rounded-lg p-6">
          <h1 className="text-2xl font-bold text-gray-900 mb-6">
            Authentication Test Page
          </h1>

          <div className="space-y-4">
            <div className="flex items-center space-x-2">
              <span className="font-semibold">Status:</span>
              {isAuthenticated ? (
                <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-green-100 text-green-800">
                  ✓ Authenticated
                </span>
              ) : (
                <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-red-100 text-red-800">
                  ✗ Not Authenticated
                </span>
              )}
            </div>

            {isAuthenticated && user && (
              <div className="border-t pt-4 space-y-3">
                <h2 className="font-semibold text-lg">User Information:</h2>
                <div className="bg-gray-50 p-4 rounded-md space-y-2">
                  <div><span className="font-medium">ID:</span> {user.id}</div>
                  <div><span className="font-medium">Name:</span> {user.name}</div>
                  <div><span className="font-medium">Email:</span> {user.email}</div>
                  <div><span className="font-medium">Role:</span> {user.role}</div>
                </div>
              </div>
            )}

            <div className="pt-4 space-x-3">
              {!isAuthenticated ? (
                <button
                  onClick={() => router.push('/login')}
                  className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-emerald-600 hover:bg-emerald-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-emerald-500"
                >
                  Go to Login
                </button>
              ) : (
                <button
                  onClick={handleLogout}
                  className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-red-600 hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500"
                >
                  Logout
                </button>
              )}
            </div>

            <div className="border-t pt-4 mt-4">
              <h3 className="font-semibold mb-2">Security Info:</h3>
              <ul className="text-sm text-gray-600 space-y-1 list-disc list-inside">
                <li>✓ Tokens stored in httpOnly cookies (XSS-safe)</li>
                <li>✓ No tokens in localStorage</li>
                <li>✓ CSRF protection via credentials</li>
                <li>✓ Encrypted auth state for "remember me"</li>
              </ul>
            </div>

            <div className="border-t pt-4 mt-4">
              <h3 className="font-semibold mb-2">Test Links:</h3>
              <div className="flex flex-col space-y-2">
                <a href="/login" className="text-emerald-600 hover:text-emerald-800">→ Login Page</a>
                <a href="/signup" className="text-emerald-600 hover:text-emerald-800">→ Signup Page</a>
                <a href="/" className="text-emerald-600 hover:text-emerald-800">→ Home Page</a>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
