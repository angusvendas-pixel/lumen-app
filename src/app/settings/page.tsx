'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import {
  Settings as SettingsIcon,
  Building,
  Bell,
  Palette,
  Database,
  Loader2,
  Save,
} from 'lucide-react'

interface SettingsData {
  companyName: string
  companyEmail: string
  companyPhone: string
  companyAddress: string
  defaultCurrency: string
  defaultUnit: string
  lowStockThreshold: number
  notifications: {
    emailLowStock: boolean
    emailOrderUpdates: boolean
    emailWeeklyReport: boolean
  }
  theme: 'light' | 'dark' | 'system'
}

const defaultSettings: SettingsData = {
  companyName: 'Lumen',
  companyEmail: 'geral@lumen.pt',
  companyPhone: '+351 000 000 000',
  companyAddress: '',
  defaultCurrency: 'EUR',
  defaultUnit: 'METERS',
  lowStockThreshold: 10,
  notifications: {
    emailLowStock: true,
    emailOrderUpdates: true,
    emailWeeklyReport: false,
  },
  theme: 'system',
}

export default function SettingsPage() {
  const [settings, setSettings] = useState<SettingsData>(defaultSettings)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  // Load settings from localStorage
  useEffect(() => {
    try {
      const stored = localStorage.getItem('lumen-settings')
      if (stored) {
        setSettings(JSON.parse(stored))
      }
    } catch (e) {
      console.error('Failed to load settings:', e)
    } finally {
      setLoading(false)
    }
  }, [])

  const handleSave = async () => {
    setSaving(true)
    setMessage(null)
    try {
      localStorage.setItem('lumen-settings', JSON.stringify(settings))
      setMessage({ type: 'success', text: 'Configurações guardadas com sucesso!' })
    } catch (err) {
      setMessage({ type: 'error', text: 'Erro ao guardar configurações' })
    } finally {
      setSaving(false)
    }
  }

  const handleChange = <K extends keyof SettingsData>(key: K, value: any) => {
    setSettings(prev => ({ ...prev, [key]: value }))
  }

  const handleNestedChange = (parent: keyof SettingsData, child: string, value: any) => {
    setSettings(prev => ({
      ...prev,
      [parent]: { ...(prev[parent] as object), [child]: value }
    }))
  }

  if (loading) {
    return (
      <div className="max-w-3xl mx-auto space-y-6">
        <Card className="animate-pulse">
          <CardContent className="h-20" />
        </Card>
      </div>
    )
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
            <SettingsIcon className="h-8 w-8" /> Configurações
          </h1>
          <p className="text-gray-600 dark:text-gray-400">Gerir preferências da aplicação</p>
        </div>
      </div>

      {message && (
        <div className={`p-4 rounded-lg ${message.type === 'success' ? 'bg-green-50 text-green-800 dark:bg-green-900/30 dark:text-green-200' : 'bg-red-50 text-red-800 dark:bg-red-900/30 dark:text-red-200'}`}>
          {message.text}
        </div>
      )}

      {/* Company Info */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Building className="h-5 w-5" /> Informações da Empresa
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label htmlFor="companyName" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Nome da Empresa</label>
              <Input
                id="companyName"
                value={settings.companyName}
                onChange={(e) => handleChange('companyName', e.target.value)}
                placeholder="Lumen"
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="companyEmail" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Email</label>
              <Input
                id="companyEmail"
                type="email"
                value={settings.companyEmail}
                onChange={(e) => handleChange('companyEmail', e.target.value)}
                placeholder="geral@lumen.pt"
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="companyPhone" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Telefone</label>
              <Input
                id="companyPhone"
                value={settings.companyPhone}
                onChange={(e) => handleChange('companyPhone', e.target.value)}
                placeholder="+351 000 000 000"
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="defaultCurrency" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Moeda</label>
              <Input
                id="defaultCurrency"
                value={settings.defaultCurrency}
                onChange={(e) => handleChange('defaultCurrency', e.target.value)}
                placeholder="EUR"
              />
            </div>
          </div>
          <div className="space-y-1.5">
            <label htmlFor="companyAddress" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Morada</label>
            <Input
              id="companyAddress"
              value={settings.companyAddress}
              onChange={(e) => handleChange('companyAddress', e.target.value)}
              placeholder="Rua Exemplo, 123, 1000-000 Lisboa"
            />
          </div>
        </CardContent>
      </Card>

      {/* Defaults */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Database className="h-5 w-5" /> Valores por Defeito
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label htmlFor="defaultUnit" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Unidade de Medida</label>
              <select
                id="defaultUnit"
                value={settings.defaultUnit}
                onChange={(e) => handleChange('defaultUnit', e.target.value)}
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <option value="METERS">Metros (m)</option>
                <option value="SQUARE_METERS">Metros Quadrados (m²)</option>
              </select>
            </div>
            <div className="space-y-1.5">
              <label htmlFor="lowStockThreshold" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Stock Mínimo (alerta)</label>
              <Input
                id="lowStockThreshold"
                type="number"
                min="0"
                step="0.1"
                value={settings.lowStockThreshold}
                onChange={(e) => handleChange('lowStockThreshold', parseFloat(e.target.value) || 0)}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Notifications */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Bell className="h-5 w-5" /> Notificações
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-4">
            {[
              { key: 'emailLowStock', label: 'Alertas de stock baixo', desc: 'Receber email quando materiais atingem stock mínimo' },
              { key: 'emailOrderUpdates', label: 'Atualizações de ordens', desc: 'Notificar sobre mudanças de status nas ordens de trabalho' },
              { key: 'emailWeeklyReport', label: 'Relatório semanal', desc: 'Enviar resumo semanal de atividade' },
            ].map(({ key, label, desc }) => (
              <label key={key} className="flex items-center justify-between">
                <div className="flex-1">
                  <p className="font-medium">{label}</p>
                  <p className="text-sm text-gray-500 dark:text-gray-400">{desc}</p>
                </div>
                <input
                  type="checkbox"
                  checked={settings.notifications[key as keyof SettingsData['notifications']]}
                  onChange={(e) => handleNestedChange('notifications', key, e.target.checked)}
                  className="rounded border-gray-300 text-primary focus:ring-primary ml-4"
                />
              </label>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Appearance */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Palette className="h-5 w-5" /> Aparência
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="theme" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Tema</label>
            <select
              id="theme"
              value={settings.theme}
              onChange={(e) => handleChange('theme', e.target.value as 'light' | 'dark' | 'system')}
              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <option value="light">Claro</option>
              <option value="dark">Escuro</option>
              <option value="system">Sistema</option>
            </select>
            <p className="text-sm text-gray-500 dark:text-gray-400">Requer recarregar a página para aplicar</p>
          </div>
        </CardContent>
      </Card>

      {/* Actions */}
      <div className="flex justify-end gap-4 pt-4">
        <Button variant="outline" onClick={() => window.location.reload()}>
          Recarregar
        </Button>
        <Button onClick={handleSave} disabled={saving}>
          <Save className="h-4 w-4 mr-2" /> {saving ? 'A guardar...' : 'Guardar Configurações'}
        </Button>
      </div>
    </div>
  )
}