import { KeyRound, ExternalLink, ShieldAlert } from 'lucide-react'
import { ApiKeyForm } from '@/components/settings/ApiKeyForm'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'

export function Settings() {
  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Settings</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Configure your IONOS API credentials
        </p>
      </div>

      <Alert>
        <ShieldAlert className="h-4 w-4" />
        <AlertTitle>Security Notice</AlertTitle>
        <AlertDescription>
          Your API credentials are stored in your browser's <code className="font-mono text-xs bg-muted px-1 rounded">localStorage</code>.
          Do not use this app on shared or untrusted devices.
        </AlertDescription>
      </Alert>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <KeyRound className="h-5 w-5" />
            API Credentials
          </CardTitle>
          <CardDescription>
            Enter your IONOS API Key prefix and secret. The API key is composed
            as <code className="font-mono text-xs bg-muted px-1 rounded">prefix.secret</code> and
            sent as the{' '}
            <code className="font-mono text-xs bg-muted px-1 rounded">X-API-Key</code> header.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ApiKeyForm />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Get an API Key</CardTitle>
          <CardDescription>
            Create your IONOS API key at the IONOS developer portal.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <a
            href="https://developer.hosting.ionos.de/keys"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 text-sm text-primary hover:underline"
          >
            developer.hosting.ionos.de/keys
            <ExternalLink className="h-3 w-3" />
          </a>
          <ol className="mt-4 space-y-2 text-sm text-muted-foreground list-decimal list-inside">
            <li>Log in with your IONOS account</li>
            <li>Click "Generate API Key"</li>
            <li>Copy the <strong>Prefix</strong> and <strong>Secret</strong> separately</li>
            <li>Enter both above and click "Save Credentials"</li>
          </ol>
        </CardContent>
      </Card>
    </div>
  )
}
