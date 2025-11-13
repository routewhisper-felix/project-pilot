'use client'

import { useEffect } from 'react'
import { getInitialTheme, applyTheme } from '@/lib/theme'

export default function ThemeProvider({
  children,
}: {
  children: React.ReactNode
}) {
  useEffect(() => {
    // Apply initial theme on mount
    const initialTheme = getInitialTheme()
    applyTheme(initialTheme)
  }, [])

  return <>{children}</>
}

