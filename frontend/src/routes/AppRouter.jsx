import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import ProtectedRoute from '@/components/ui/ProtectedRoute'
import AppLayout from '@/components/ui/AppLayout'
import Login from '@/pages/Login'
import Dashboard from '@/pages/Dashboard'
import Parcels from '@/pages/Parcels'
import ParcelEditor from '@/pages/ParcelEditor'
import ParcelDetail from '@/pages/ParcelDetail'
import Simulation from '@/pages/Simulation'
import Risk from '@/pages/Risk'
import Comparison from '@/pages/Comparison'
import Reports from '@/pages/Reports'
import Users from '@/pages/Users'
import RainStations from '@/pages/RainStations'
import Audit from '@/pages/Audit'
import Backups from '@/pages/Backups'

export default function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route
          element={
            <ProtectedRoute>
              <AppLayout />
            </ProtectedRoute>
          }
        >
          <Route path="/" element={<Dashboard />} />
          <Route path="/parcels" element={<Parcels />} />
          <Route
            path="/parcels/new"
            element={
              <ProtectedRoute action="parcel:write">
                <ParcelEditor />
              </ProtectedRoute>
            }
          />
          <Route path="/parcels/:id" element={<ParcelDetail />} />
          <Route path="/parcels/:id/simulation" element={<Simulation />} />
          <Route path="/parcels/:id/risk" element={<Risk />} />
          <Route path="/parcels/:id/comparison" element={<Comparison />} />
          <Route path="/parcels/:id/report" element={<Reports />} />
          <Route
            path="/rain"
            element={
              <ProtectedRoute action="rain:write">
                <RainStations />
              </ProtectedRoute>
            }
          />
          <Route
            path="/users"
            element={
              <ProtectedRoute action="users:admin">
                <Users />
              </ProtectedRoute>
            }
          />
          <Route
            path="/audit"
            element={
              <ProtectedRoute action="audit:read">
                <Audit />
              </ProtectedRoute>
            }
          />
          <Route
            path="/backups"
            element={
              <ProtectedRoute action="backups">
                <Backups />
              </ProtectedRoute>
            }
          />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}
