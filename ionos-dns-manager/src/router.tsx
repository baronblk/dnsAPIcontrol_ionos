import { createBrowserRouter, Navigate } from 'react-router-dom'
import { Layout } from '@/components/layout/Layout'
import { Dashboard } from '@/pages/Dashboard'
import { ZoneDetail } from '@/pages/ZoneDetail'
import { DynDns } from '@/pages/DynDns'
import { Domains } from '@/pages/Domains'
import { Certificates } from '@/pages/Certificates'
import { Settings } from '@/pages/Settings'
import { Profile } from '@/pages/Profile'
import { Users } from '@/pages/Users'
import { Login } from '@/pages/Login'
import { Setup } from '@/pages/Setup'
import { ProtectedRoute } from '@/components/auth/ProtectedRoute'

export const router = createBrowserRouter([
  {
    path: '/login',
    element: <Login />,
  },
  {
    path: '/setup',
    element: <Setup />,
  },
  {
    path: '/',
    element: (
      <ProtectedRoute>
        <Layout />
      </ProtectedRoute>
    ),
    children: [
      { index: true, element: <Dashboard /> },
      { path: 'zones/:zoneId', element: <ZoneDetail /> },
      { path: 'dyndns', element: <DynDns /> },
      { path: 'domains', element: <Domains /> },
      { path: 'certificates', element: <Certificates /> },
      { path: 'settings', element: <Settings /> },
      { path: 'profile', element: <Profile /> },
      { path: 'users', element: <Users /> },
    ],
  },
  {
    path: '*',
    element: <Navigate to="/" replace />,
  },
])
