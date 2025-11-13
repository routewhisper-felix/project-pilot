export default function BusinessOverviewLoading() {
  return (
    <div className="min-h-screen bg-background">
      <div className="flex h-screen flex-col">
        <div className="flex flex-1 items-center justify-center">
          <div className="flex flex-col items-center gap-4">
            <div className="h-12 w-12 animate-spin rounded-full border-4 border-border border-t-primary" />
            <div className="text-sm text-muted-foreground">Loading business overview...</div>
          </div>
        </div>
      </div>
    </div>
  )
}

