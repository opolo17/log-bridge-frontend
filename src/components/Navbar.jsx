import { Link, useLocation } from 'react-router-dom'

function Navbar() {
  const location = useLocation()

  const isActive = (path) => {
    return location.pathname === path || 
           (path === '/dashboard' && location.pathname === '/')
  }

  return (
    <nav className="bg-white shadow-md">
      <div className="container mx-auto px-4">
        <div className="flex items-center justify-between h-16">
          <div className="flex items-center">
            <Link 
              to="/" 
              className="text-xl font-bold text-gray-800 transition-colors"
              style={{ color: '#1F2937' }}
              onMouseEnter={(e) => e.target.style.color = '#5E56F0'}
              onMouseLeave={(e) => e.target.style.color = '#1F2937'}
            >
              HACKY-TALKY
            </Link>
          </div>
          <div className="flex space-x-4">
            <Link
              to="/dashboard"
              className={`px-4 py-2 rounded-lg transition-colors font-semibold ${
                isActive('/dashboard')
                  ? 'text-white shadow-md'
                  : 'text-gray-700'
              }`}
              style={isActive('/dashboard') ? { backgroundColor: '#5E56F0', color: 'white' } : { backgroundColor: 'transparent', color: '#374151' }}
              onMouseEnter={(e) => {
                if (!isActive('/dashboard')) {
                  e.target.style.backgroundColor = '#5E56F0'
                  e.target.style.color = 'white'
                }
              }}
              onMouseLeave={(e) => {
                if (!isActive('/dashboard')) {
                  e.target.style.backgroundColor = 'transparent'
                  e.target.style.color = '#374151'
                }
              }}
            >
              대시보드
            </Link>
            <Link
              to="/document-setup"
              className={`px-4 py-2 rounded-lg transition-colors font-semibold ${
                isActive('/document-setup')
                  ? 'text-white shadow-md'
                  : 'text-gray-700'
              }`}
              style={isActive('/document-setup') ? { backgroundColor: '#5E56F0', color: 'white' } : { backgroundColor: 'transparent', color: '#374151' }}
              onMouseEnter={(e) => {
                if (!isActive('/document-setup')) {
                  e.target.style.backgroundColor = '#5E56F0'
                  e.target.style.color = 'white'
                }
              }}
              onMouseLeave={(e) => {
                if (!isActive('/document-setup')) {
                  e.target.style.backgroundColor = 'transparent'
                  e.target.style.color = '#374151'
                }
              }}
            >
              도큐먼트 설정
            </Link>
          </div>
        </div>
      </div>
    </nav>
  )
}

export default Navbar

