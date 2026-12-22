'use client'

import { useState, useEffect } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Textarea } from '@/components/ui/Textarea'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Save, X, ArrowLeft, Loader2, AlertTriangle } from 'lucide-react'
import Link from 'next/link'

const schema = z.object({
  material: z.string().min(1, 'Material é obrigatório').max(200),
  widthCm: z.number().min(0, 'Medida deve ser positiva'),
  lengthMeters: z.number().min(0, 'Comprimento deve ser positivo'),
  quantity: z.number().int().min(0, 'Quantidade não pode ser negativa'),
  costPerRoll: z.number().min(0).optional().nullable(),
  supplier: z.string().max(200).optional().nullable(),
  location: z.string().max(200).optional().nullable(),
  minStock: z.number().int().min(0),
  notes: z.string().max(1000).optional().nullable(),
  isActive: z.boolean(),
})

type FormData = z.infer<typeof schema>

interface StockFinishRoll {
  id: string
  material: string
  widthCm: number
  lengthMeters: number
  quantity: number
  unit: string
  costPerRoll: number | null
  supplier: string | null
  location: string | null
  minStock: number
  notes: string | null
  isActive: boolean
  createdAt: string
  updatedAt: string
}

export default function EditStockFinishRollPage() {
  const params = useParams()
  const router = useRouter()
  const id = params.id as string

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const form = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      material: '',
      widthCm: 0,
      lengthMeters: 0,
      quantity: 0,
      costPerRoll: null,
      supplier: null,
      location: null,
      minStock: 5,
      notes: null,
      isActive: true,
    },
  })

  useEffect(() => {
    async function fetchItem() {
      try {
        const res = await fetch(`/api/stock-finish-rolls/${id}`)
        if (!res.ok) throw new Error('Item não encontrado')
        const item: StockFinishRoll = await res.json()
        form.reset({
          material: item.material,
          widthCm: item.widthCm,
          lengthMeters: item.lengthMeters,
          quantity: item.quantity,
          costPerRoll: item.costPerRoll,
          supplier: item.supplier,
          location: item.location,
          minStock: item.minStock,
          notes: item.notes,
          isActive: item.isActive,
        })
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Erro ao carregar')
      } finally {
        setLoading(false)
      }
    }
    fetchItem()
  }, [id])

  const onSubmit = async (data: FormData) => {
    setSubmitting(true)
    try {
      const payload = {
        material: data.material,
        widthCm: data.widthCm,
        lengthMeters: data.lengthMeters,
        quantity: data.quantity,
        unit: 'ROLOS',
        costPerRoll: data.costPerRoll ?? undefined,
        supplier: data.supplier ?? undefined,
        location: data.location ?? undefined,
        minStock: data.minStock,
        notes: data.notes ?? undefined,
        isActive: data.isActive,
      }

      const res = await fetch(`/api/stock-finish-rolls/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })

      if (!res.ok) {
        const err = await res.json()
        throw new Error(err.error || 'Erro ao atualizar')
      }

      router.push('/stock-finish-rolls')
      router.refresh()
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Erro ao atualizar')
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return (
      <div className="max-w-2xl mx-auto space-y-6">
        <div className="flex items-center gap-4">
          <Link href="/stock-finish-rolls" className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800">
            <ArrowLeft className="h-5 w-5" />
          </Link>
        </div>
        <div className="flex items-center justify-center h-64">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="max-w-2xl mx-auto space-y-6">
        <div className="flex items-center gap-4">
          <Link href="/stock-finish-rolls" className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800">
            <ArrowLeft className="h-5 w-5" />
          </Link>
        </div>
        <Card>
          <CardContent className="text-center py-12">
            <AlertTriangle className="h-12 w-12 text-red-500 mx-auto mb-4" />
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">Erro ao carregar</h2>
            <p className="text-gray-600 dark:text-gray-400 mb-4">{error}</p>
            <Link href="/stock-finish-rolls">
              <Button variant="outline">Voltar à lista</Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Link href="/stock-finish-rolls" className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800">
          <ArrowLeft className="h-5 w-5" />
        </Link>
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Editar Rolo de Acabamento</h1>
          <p className="text-gray-600 dark:text-gray-400">Atualizar dados do item de stock</p>
        </div>
      </div>

      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
        <Card>
          <CardHeader><CardTitle>Dados do Rolo</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <Input label="Material" {...form.register('material')} placeholder="Ex: PVC Branco, Laminação Brilho, Verniz UV" />

            <div className="grid gap-4 sm:grid-cols-3">
              <Input
                label="Medida (cm)"
                type="number"
                step="0.1"
                min="0"
                {...form.register('widthCm', { valueAsNumber: true })}
                placeholder="Ex: 137"
              />
              <Input
                label="Comprimento (m)"
                type="number"
                step="0.01"
                min="0"
                {...form.register('lengthMeters', { valueAsNumber: true })}
                placeholder="Ex: 50"
              />
              <Input
                label="Quantidade (Rolos)"
                type="number"
                step="1"
                min="0"
                {...form.register('quantity', { valueAsNumber: true })}
                placeholder="Ex: 10"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="Custo por Rolo (€)"
                type="number"
                step="0.01"
                min="0"
                {...form.register('costPerRoll', { valueAsNumber: true })}
                placeholder="Opcional"
              />
              <Input
                label="Stock Mínimo (Alerta)"
                type="number"
                step="1"
                min="0"
                {...form.register('minStock', { valueAsNumber: true })}
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <Input label="Fornecedor" {...form.register('supplier')} placeholder="Opcional" />
              <Input label="Localização" {...form.register('location')} placeholder="Ex: Prateleira A3" />
            </div>

            <Textarea label="Observações" {...form.register('notes')} rows={3} placeholder="Notas adicionais..." />

            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="isActive"
                {...form.register('isActive')}
                className="h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary"
              />
              <label htmlFor="isActive" className="text-sm font-medium text-gray-700 dark:text-gray-300 cursor-pointer">
                Ativo (visível nas listas)
              </label>
            </div>
          </CardContent>
        </Card>

        {/* Actions */}
        <div className="flex justify-end gap-4 pt-4 border-t">
          <Link href="/stock-finish-rolls">
            <Button type="button" variant="outline"><X className="h-4 w-4 mr-2" /> Cancelar</Button>
          </Link>
          <Button type="submit" disabled={submitting}>
            {submitting ? 'A guardar...' : 'Guardar Alterações'}
          </Button>
        </div>
      </form>
    </div>
  )
}