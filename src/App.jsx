import { BrowserRouter as Router, Routes, Route } from 'react-router-dom'
import Navbar from './components/Navbar'
import Dashboard from './pages/Dashboard'
import DocumentSetup from './pages/DocumentSetup'

function App() {
  return (
    <Router>
      <div className="min-h-screen" style={{ backgroundColor: '#FCFCFC' }}>
        <Navbar />
        <main className="container mx-auto px-4 py-8">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/document-setup" element={<DocumentSetup />} />
          </Routes>
        </main>
      </div>
    </Router>
  )
}

export default App


