import React, { createContext, useContext, useEffect, useState, type ReactNode } from 'react'

type Theme = 'light' | 'dark'

interface ThemeContextType {
  theme: Theme
  toggleTheme: () => void
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined)

export function ThemeProvider({ children }: { children: ReactNode }) {
  // Always default to dark, and ignore stored theme for now to force the aesthetics
  const [theme] = useState<Theme>('dark')

  useEffect(() => {
    const root = window.document.documentElement
    root.classList.remove('light', 'dark')
    root.classList.add('dark')
    // Ensure body background is also set correctly for transitions
    root.style.backgroundColor = '#060818'
    localStorage.setItem('elite_pay_theme', 'dark')
  }, [])

  // Mock toggle to prevent breakage in components that use it, but it does nothing
  const toggleTheme = () => {
    console.log('Theme is locked to Dark for premium aesthetic.')
  }

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  )
}

export function useTheme() {
  const context = useContext(ThemeContext)
  if (!context) throw new Error('useTheme must be used within a ThemeProvider')
  return context
}
