import { Moon, Sun } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { ConnectionStatus } from '@/components/settings/ConnectionStatus'
import { useApiKeyStore } from '@/store/apiKeyStore'
import { SidebarToggleButton } from './Sidebar'
import { useTheme } from '@/hooks/useTheme'

interface TopbarProps {
  onMobileMenuOpen: () => void
}

export function Topbar({ onMobileMenuOpen }: TopbarProps) {
  const { isConfigured } = useApiKeyStore()
  const { theme, toggleTheme } = useTheme()

  return (
    <header className="h-14 border-b bg-background flex items-center px-4 gap-3 shrink-0">
      <SidebarToggleButton onClick={onMobileMenuOpen} />

      <span className="font-semibold text-sm hidden md:block">
        IONOS DNS Manager
      </span>

      <div className="flex-1" />

      {isConfigured && (
        <div className="hidden sm:block">
          <ConnectionStatus compact />
        </div>
      )}

      <Button
        variant="ghost"
        size="icon"
        className="h-8 w-8"
        onClick={toggleTheme}
        aria-label="Toggle theme"
      >
        {theme === 'dark' ? (
          <Sun className="h-4 w-4" />
        ) : (
          <Moon className="h-4 w-4" />
        )}
      </Button>
    </header>
  )
}
