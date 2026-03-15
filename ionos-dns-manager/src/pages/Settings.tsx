import { Server, UserCircle } from 'lucide-react'
import { Link } from 'react-router-dom'
import { ConnectionTest } from '@/components/settings/ApiKeyForm'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'

export function Settings() {
  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Settings</h1>
        <p className="text-sm text-muted-foreground mt-1">
          API connection and application configuration
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Server className="h-5 w-5" />
            API Connection
          </CardTitle>
          <CardDescription>
            Verify that your IONOS API credentials are valid and the API is reachable.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ConnectionTest />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <UserCircle className="h-5 w-5" />
            IONOS API Credentials
          </CardTitle>
          <CardDescription>
            Your API key prefix and secret are managed in your profile.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Link
            to="/profile"
            className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium shadow-sm transition-colors hover:bg-accent hover:text-accent-foreground"
          >
            Go to Profile
          </Link>
        </CardContent>
      </Card>
    </div>
  )
}
