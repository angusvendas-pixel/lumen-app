'use client'

import { cn } from '@/lib/utils'
import { Bell, Moon, Sun, User, LogOut, Menu } from 'lucide-react'
import { useState, useEffect } from 'react'

export function Header() {
  const [darkMode, setDarkMode] = useState(false)
  const [userMenuOpen, setUserMenuOpen] = useState(false)
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
    const saved = localStorage.getItem('darkMode')
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches
    const initialDark = saved ? JSON.parse(saved) : prefersDark
    setDarkMode(initialDark)
    document.documentElement.classList.toggle('dark', initialDark)
  }, [])

  const toggleDarkMode = () => {
    const next = !darkMode
    setDarkMode(next)
    localStorage.setItem('darkMode', JSON.stringify(next))
    document.documentElement.classList.toggle('dark', next)
  }

  if (!mounted) {
    return (
      <header className="sticky top-0 z-40 flex h-16 items-center gap-4 border-b border-gray-200 bg-white/95 backdrop-blur px-4">
        <div className="flex-1" />
        <div className="flex items-center gap-2">
          <button className="p-2 rounded-md text-gray-500 hover:bg-gray-100" aria-label="Modo escuro">
            <Moon className="h-5 w-5" />
          </button>
        </div>
      </header>
    )
  }

  return (
    <header className="sticky top-0 z-40 flex h-16 items-center gap-4 border-b border-gray-200 dark:border-gray-700 bg-white/95 dark:bg-gray-900/95 backdrop-blur supports-[backdrop-filter]:bg-white/60 dark:supports-[backdrop-filter]:bg-gray-900/60 px-4">
      <button className="lg:hidden p-2 rounded-md text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800" aria-label="Menu">
        <Menu className="h-6 w-6" />
      </button>

      <div className="flex-1" />

      <div className="flex items-center gap-2">
        <button
          onClick={toggleDarkMode}
          className="p-2 rounded-md text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800"
          aria-label={darkMode ? 'Modo claro' : 'Modo escuro'}
        >
          {darkMode ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
        </button>

        <button className="p-2 rounded-md text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800" aria-label="Notificações">
          <Bell className="h-5 w-5" />
        </button>

        <div className="relative">
          <button
            onClick={() => setUserMenuOpen(!userMenuOpen)}
            className="flex items-center gap-2 p-2 rounded-md text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800"
            aria-expanded={userMenuOpen}
            aria-haspopup="true"
          >
            <User className="h-5 w-5" />
            <span className="hidden sm:block text-sm font-medium">Utilizador</span>
          </button>

          {userMenuOpen && (
            <>
              <div className="fixed inset-0 z-40" onClick={() => setUserMenuOpen(false)} />
              <div className="absolute right-0 mt-2 w-48 rounded-md border bg-white dark:bg-gray-800 py-1 shadow-lg z-50">
                <div className="px-4 py-2 border-b dark:border-gray-700">
                  <p className="text-sm font-medium">Utilizador</p>
                  <p className="text-xs text-muted-foreground">admin@lumen.pt</p>
                </div>
                <button className="flex w-full items-center gap-2 px-4 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700">
                  <LogOut className="h-4 w-4" />
                  Sair
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </header>
  )
}