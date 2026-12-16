'use client'

export const dynamic = 'force-dynamic'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Select } from '@/components/ui/Select'
import { Textarea } from '@/components/ui/Textarea'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Plus, Save, X, ArrowLeft, AlertCircle } from 'lucide-react'
import Link from 'next/link'

// Use the shared validation schema from validations.ts
// Override to make numeric fields required for form (not optional with defaults)
const stockMaterialSchema = z.object({
  name: z.string().min(1, 'Nome é obrigatório').max(200),
  type: z.enum(['PAPER', 'VINYL', 'CANVAS', 'BACKLIT', 'FABRIC', 'OTHER']),
  widthMeters: z.number().min(0, 'Largura deve ser positiva'),
  lengthMeters: z.number().min(0, 'Comprimento deve ser positivo'),
  totalMeters: z.number().min(0),
  usedMeters: z.number().min(0, 'Metros utilizados não pode ser negativo'),
  unit: z.enum(['METERS']),
  location: z.string().max(200).optional(),
  minStock: z.number().min(0),
  finishes: z.string().max(500).optional(),
  notes: z.string().max(1000).optional(),
  isActive: z.boolean(),
}).refine((data) => data.usedMeters <= data.totalMeters, {
  message: 'Metros utilizados não pode exceder metros totais',
  path: ['usedMeters'],
})

type StockMaterialForm = z.infer<typeof stockMaterialSchema>

const defaultValues: StockMaterialForm = {
  name: '',
  type: 'PAPER',
  widthMeters: 0,
  lengthMeters: 0,
  totalMeters: 0,
  usedMeters: 0,
  unit: 'METERS',
  location: '',
  minStock: 3,
  finishes: '',
  notes: '',
  isActive: true,
}

const typeOptions = [
  { value: 'PAPER', label: 'Papel' },
  { value: 'VINYL', label: 'Vinil' },
  { value: 'CANVAS', label: 'Canvas' },
  { value: 'BACKLIT', label: 'Backlit' },
  { value: 'FABRIC', label: 'Tecido' },
  { value: 'OTHER', label: 'Outro' },
]

const unitOptions = [
  { value: 'METERS', label: 'm' },
]

// Helper to show field error
function FieldError({ error }: { error?: { message?: string } | undefined }) {
  if (!error || !error.message) return null
  return (
    <p className="flex items-center gap-1 text-red-500 text-sm mt-1">
      <AlertCircle className="h-3 w-3" />
      {error.message}
    </p>
  )
}

export default function NewStockPage() {
  const router = useRouter()

  const form = useForm<StockMaterialForm>({
    resolver: zodResolver(stockMaterialSchema),
    defaultValues,
    mode: 'onChange', // Validate on change for better UX
  })

  const [submitting, setSubmitting] = useState(false)
  const [apiError, setApiError] = useState<string | null>(null)

  const onSubmit = async (data: StockMaterialForm) => {
    setSubmitting(true)
    setApiError(null)
    try {
      const payload = {
        name: data.name,
        type: data.type,
        widthMeters: data.widthMeters,
        lengthMeters: data.lengthMeters,
        totalMeters: data.totalMeters,
        usedMeters: data.usedMeters,
        unit: data.unit,
        location: data.location || undefined,
        minStock: data.minStock,
        finishes: data.finishes || undefined,
        notes: data.notes || undefined,
        isActive: data.isActive,
      }

      const res = await fetch('/api/stock', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      if (!res.ok) {
        const err = await res.json()
        throw new Error(err.error || 'Erro ao criar')
      }
      router.push('/stock')
      router.refresh()
    } catch (err) {
      setApiError(err instanceof Error ? err.message : 'Erro ao criar material')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Link href="/stock" className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800">
          <ArrowLeft className="h-5 w-5" />
        </Link>
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Novo Material em Stock</h1>
          <p className="text-gray-600 dark:text-gray-400">Preencha os dados do novo material</p>
        </div>
      </div>

      {apiError && (
        <div className="flex items-center gap-2 p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
          <AlertCircle className="h-5 w-5 text-red-500" />
          <p className="text-red-600 dark:text-red-400">{apiError}</p>
        </div>
      )}

      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6" noValidate>
        {/* Basic Info */}
        <Card>
          <CardHeader><CardTitle>Informações Básicas</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Input label="Nome" {...form.register('name')} placeholder="Ex: Papel Brilhante A3" />
              <FieldError error={form.formState.errors.name} />
            </div>
            <div>
              <Select
                label="Tipo"
                {...form.register('type')}
                options={typeOptions}
              />
              <FieldError error={form.formState.errors.type} />
            </div>
            <div>
              <Textarea label="Acabamentos" {...form.register('finishes')} rows={2} placeholder="Ex: Brilhante, Matte, Texturizado" />
              <FieldError error={form.formState.errors.finishes} />
            </div>
            <div>
              <Textarea label="Observações" {...form.register('notes')} rows={2} placeholder="Observações adicionais..." />
              <FieldError error={form.formState.errors.notes} />
            </div>
          </CardContent>
        </Card>

        {/* Dimensions & Meters */}
        <Card>
          <CardHeader><CardTitle>Dimensões e Metragem</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <Input
                  label="Largura (cm)"
                  type="number"
                  step="0.1"
                  min="0"
                  {...form.register('widthMeters', { valueAsNumber: true })}
                />
                <FieldError error={form.formState.errors.widthMeters} />
              </div>
              <div>
                <Input
                  label="Comprimento (m)"
                  type="number"
                  step="0.001"
                  min="0"
                  {...form.register('lengthMeters', { valueAsNumber: true })}
                />
                <FieldError error={form.formState.errors.lengthMeters} />
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <Input
                  label="Total (m)"
                  type="number"
                  step="0.01"
                  min="0"
                  {...form.register('totalMeters', { valueAsNumber: true })}
                />
                <FieldError error={form.formState.errors.totalMeters} />
              </div>
              <div>
                <Input
                  label="Usado (m)"
                  type="number"
                  step="0.01"
                  min="0"
                  {...form.register('usedMeters', { valueAsNumber: true })}
                />
                <FieldError error={form.formState.errors.usedMeters} />
              </div>
              <div>
                <Input
                  label="Stock Mín. (m)"
                  type="number"
                  step="0.01"
                  min="0"
                  {...form.register('minStock', { valueAsNumber: true })}
                />
                <FieldError error={form.formState.errors.minStock} />
              </div>
            </div>
            {/* Cross-field validation error */}
            {form.formState.errors.usedMeters && (
              <p className="text-red-500 text-sm">⚠️ Metros utilizados não pode exceder metros totais</p>
            )}
          </CardContent>
        </Card>

        {/* Localização */}
        <Card>
          <CardHeader><CardTitle>Localização</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Input label="Localização" {...form.register('location')} placeholder="Ex: Armazém A, Prateleira 3" />
              <FieldError error={form.formState.errors.location} />
            </div>
          </CardContent>
        </Card>

        {/* Status */}
        <Card>
          <CardHeader><CardTitle>Status</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center gap-4">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.watch('isActive')}
                  onChange={(e) => form.setValue('isActive', e.target.checked)}
                  className="rounded border-gray-300 text-primary focus:ring-primary"
                />
                <span className="text-sm text-gray-700 dark:text-gray-300">Ativo</span>
              </label>
            </div>
          </CardContent>
        </Card>

        {/* Actions */}
        <div className="flex justify-end gap-4 pt-4 border-t">
          <Link href="/stock">
            <Button type="button" variant="outline"><ArrowLeft className="h-4 w-4 mr-2" /> Cancelar</Button>
          </Link>
          <Button type="submit" disabled={submitting}>
            {submitting ? 'A criar...' : 'Criar Material'}
          </Button>
        </div>
      </form>
    </div>
  )
}