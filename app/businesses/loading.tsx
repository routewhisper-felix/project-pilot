export default function BusinessesLoading() {
  return (
    <div className="flex h-screen flex-col bg-background">
      <div className="flex flex-1 items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="h-12 w-12 animate-spin rounded-full border-4 border-border border-t-primary" />
          <div className="text-muted-foreground">Loading businesses...</div>
        </div>
      </div>
    </div>
  )
}

