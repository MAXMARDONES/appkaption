import React from 'react'
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider } from './contexts/AuthContext'
import App from './App'
import Login from './pages/Login'
import Admin from './pages/Admin'
import JoinSession from './pages/JoinSession'
import MobileSession from './pages/MobileSession'
import MasterSession from './pages/MasterSession'
import Pricing from './pages/Pricing'
import Onboarding from './pages/Onboarding'

export default function AppRouter() {
  return (
    <Router>
      <AuthProvider>
        <Routes>
          <Route path="/" element={<App />} />
          <Route path="/login" element={<Login />} />
          <Route path="/admin" element={<Admin />} />
          <Route path="/join/:code" element={<JoinSession />} />
          <Route path="/mobile/:joinCode" element={<MobileSession />} />
          <Route path="/master/:joinCode" element={<MasterSession />} />
          <Route path="/pricing" element={<Pricing />} />
          <Route path="/onboarding" element={<Onboarding />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthProvider>
    </Router>
  )
}
