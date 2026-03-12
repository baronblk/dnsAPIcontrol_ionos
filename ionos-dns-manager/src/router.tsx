import { createBrowserRouter } from 'react-router-dom'
import { Layout } from '@/components/layout/Layout'
import { Dashboard } from '@/pages/Dashboard'
import { ZoneDetail } from '@/pages/ZoneDetail'
import { DynDns } from '@/pages/DynDns'
import { Domains } from '@/pages/Domains'
import { Certificates } from '@/pages/Certificates'
import { Settings } from '@/pages/Settings'

export const router = createBrowserRouter([
  {
    path: '/',
    element: <Layout />,
    children: [
      { index: true, element: <Dashboard /> },
      { path: 'zones/:zoneId', element: <ZoneDetail /> },
      { path: 'dyndns', element: <DynDns /> },
      { path: 'domains', element: <Domains /> },
      { path: 'certificates', element: <Certificates /> },
      { path: 'settings', element: <Settings /> },
    ],
  },
])
