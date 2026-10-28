import { Component, type ReactNode } from 'react'
import { useLocation } from 'react-router'
import { RotateCwIcon, TriangleAlertIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'

class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  componentDidCatch(error: unknown) {
    console.error(error)
  }

  render() {
    if (!this.state.failed) return this.props.children
    return (
      <div role="alert" className="mx-auto flex max-w-md flex-col items-center gap-4 px-4 py-16 text-center">
        <TriangleAlertIcon className="size-10 text-muted-foreground" aria-hidden />
        <div className="space-y-1">
          <h1 className="text-lg font-semibold">This page couldn't load</h1>
          <p className="text-sm text-muted-foreground">
            Check your connection, or a newer version may have been released. Reloading usually fixes it.
          </p>
        </div>
        <Button onClick={() => window.location.reload()}>
          <RotateCwIcon />
          Reload
        </Button>
      </div>
    )
  }
}

// Catches render errors and failed page chunks; keyed by path so navigating away clears the error
export function PageErrorBoundary({ children }: { children: ReactNode }) {
  const { pathname } = useLocation()
  return <ErrorBoundary key={pathname}>{children}</ErrorBoundary>
}
