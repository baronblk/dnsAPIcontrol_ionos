import { KeyRound, ExternalLink, ShieldCheck, Server } from 'lucide-react'
import { ConnectionTest } from '@/components/settings/ApiKeyForm'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'

export function Settings() {
  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Settings</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Connection and API configuration
        </p>
      </div>

      <Alert>
        <ShieldCheck className="h-4 w-4" />
        <AlertTitle>Credentials secured server-side</AlertTitle>
        <AlertDescription>
          The IONOS API key is stored in the <code className="font-mono text-xs bg-muted px-1 rounded">IONOS_API_KEY</code> environment
          variable and injected by nginx. It is never transmitted to or stored in your browser.
        </AlertDescription>
      </Alert>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Server className="h-5 w-5" />
            API Connection
          </CardTitle>
          <CardDescription>
            Verify that the server-side API key is valid and the IONOS API is reachable.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ConnectionTest />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <KeyRound className="h-5 w-5" />
            Get an API Key
          </CardTitle>
          <CardDescription>
            Create or rotate your IONOS API key at the IONOS developer portal.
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
            <li>Copy the full key (<strong>prefix.secret</strong>)</li>
            <li>Set it as <code className="font-mono text-xs bg-muted px-1 rounded">IONOS_API_KEY</code> in your <code className="font-mono text-xs bg-muted px-1 rounded">.env</code> file and restart the container</li>
          </ol>
        </CardContent>
      </Card>
    </div>
  )
}
