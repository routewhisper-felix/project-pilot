export default function WizardLoading() {
  return (
    <div className="flex h-screen items-center justify-center bg-background">
      <div className="flex flex-col items-center gap-4">
        <div className="h-12 w-12 animate-spin rounded-full border-4 border-border border-t-primary" />
        <div className="text-muted-foreground">Loading wizard...</div>
      </div>
    </div>
  )
}

