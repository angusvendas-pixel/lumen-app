'use client'

import { useState, useEffect } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Select } from '@/components/ui/Select'
import { Textarea } from '@/components/ui/Textarea'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Save, X, ArrowLeft, Loader2, AlertTriangle } from 'lucide-react'
import Link from 'next/link'

interface Material {
  id: string
  name: string
  type: string
  widthMeters: number
  lengthMeters: number
  totalMeters: number
  usedMeters: number
  remainingMeters: number
  unit: string
  costPerMeter: number | null
  supplier: string | null
  workOrderId: string | null
  rollId: string | null
  format: string | null
  finish: string | null
  finishes: string | null
  notes: string | null
  createdAt: string
  updatedAt: string
}

const materialSchema = z.object({
  name: z.string().min(1, 'Nome do material é obrigatório').max(200),
  type: z.enum(['PAPER', 'VINYL', 'CANVAS', 'BACKLIT', 'FABRIC', 'OTHER']),
  widthMeters: z.number().min(0, 'Largura deve ser positiva'),
  lengthMeters: z.number().min(0, 'Comprimento deve ser positivo'),
  totalMeters: z.number().min(0),
  usedMeters: z.number().min(0, 'Metros utilizados não pode ser negativo'),
  unit: z.enum(['METERS', 'SQUARE_METERS']),
  costPerMeter: z.number().min(0).optional().nullable(),
  supplier: z.string().max(200).optional().nullable(),
  format: z.string().max(50).optional().nullable(),  // Ex: "50x70", "60x90"
  finish: z.string().max(100).optional().nullable(), // Ex: "Aparado", "PVC 5mm"
  finishes: z.string().max(500).optional().nullable(),
  notes: z.string().max(1000).optional().nullable(),
}).refine((data) => data.usedMeters <= data.totalMeters, {
  message: 'Metros utilizados não pode exceder metros totais',
  path: ['usedMeters'],
})

type MaterialForm = z.infer<typeof materialSchema>

const typeOptions = [
  { value: 'PAPER', label: 'Papel' },
  { value: 'VINYL', label: 'Vinil' },
  { value: 'CANVAS', label: 'Canvas' },
  { value: 'BACKLIT', label: 'Backlit' },
  { value: 'FABRIC', label: 'Tecido' },
  { value: 'OTHER', label: 'Outro' },
]

const unitOptions = [
  { value: 'METERS', label: 'Metros (m)' },
  { value: 'SQUARE_METERS', label: 'Metros Quadrados (m²)' },
]

export default function EditMaterialPage() {
  const params = useParams()
  const router = useRouter()
  const id = params.id as string

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const form = useForm<MaterialForm>({
    resolver: zodResolver(materialSchema),
    defaultValues: {
      name: '',
      type: 'PAPER',
      widthMeters: 0,
      lengthMeters: 0,
      totalMeters: 0,
      usedMeters: 0,
      unit: 'METERS',
      costPerMeter: null,
      supplier: null,
      format: null,
      finish: null,
      finishes: null,
      notes: null,
    },
  })

  useEffect(() => {
    async function fetchMaterial() {
      try {
        const res = await fetch(`/api/materials/${id}`)
        if (!res.ok) throw new Error('Material não encontrado')
        const material: Material = await res.json()
        form.reset({
          name: material.name,
          type: material.type as MaterialForm['type'],
          widthMeters: material.widthMeters,
          lengthMeters: material.lengthMeters,
          totalMeters: material.totalMeters,
          usedMeters: material.usedMeters,
          unit: material.unit as MaterialForm['unit'],
          costPerMeter: material.costPerMeter,
          supplier: material.supplier,
          format: material.format,
          finish: material.finish,
          finishes: material.finishes,
          notes: material.notes,
        })
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Erro ao carregar')
      } finally {
        setLoading(false)
      }
    }
    fetchMaterial()
  }, [id])

  const onSubmit = async (data: MaterialForm) => {
    setSubmitting(true)
    try {
      const payload = {
        name: data.name,
        type: data.type as MaterialForm['type'],
        widthMeters: data.widthMeters,
        lengthMeters: data.lengthMeters,
        totalMeters: data.totalMeters,
        usedMeters: data.usedMeters,
        unit: data.unit as MaterialForm['unit'],
        costPerMeter: data.costPerMeter ?? undefined,
        supplier: data.supplier ?? undefined,
        format: data.format ?? undefined,
        finish: data.finish ?? undefined,
        finishes: data.finishes ?? undefined,
        notes: data.notes ?? undefined,
      }

      const res = await fetch(`/api/materials/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })

      if (!res.ok) {
        const err = await res.json()
        throw new Error(err.error || 'Erro ao atualizar')
      }

      router.push('/materials')
      router.refresh()
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Erro ao atualizar material')
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return (
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="flex items-center gap-4">
          <Link href="/materials" className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800">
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
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="flex items-center gap-4">
          <Link href="/materials" className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800">
            <ArrowLeft className="h-5 w-5" />
          </Link>
        </div>
        <Card>
          <CardContent className="text-center py-12">
            <AlertTriangle className="h-12 w-12 text-red-500 mx-auto mb-4" />
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">Erro ao carregar</h2>
            <p className="text-gray-600 dark:text-gray-400 mb-4">{error}</p>
            <Link href="/materials"><Button variant="outline">Voltar à lista</Button></Link>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Link href="/materials" className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800">
          <ArrowLeft className="h-5 w-5" />
        </Link>
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Editar Material</h1>
          <p className="text-gray-600 dark:text-gray-400">Atualizar dados do material</p>
        </div>
      </div>

      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
        {/* Basic Info */}
        <Card>
          <CardHeader><CardTitle>Informações Básicas</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Input label="Nome" {...form.register('name')} placeholder="Ex: Papel Brilhante A3" />
            </div>
            <div>
              <Select
                label="Tipo"
                {...form.register('type')}
                options={typeOptions}
              />
            </div>
            <div>
              <Textarea label="Acabamentos" {...form.register('finishes')} rows={2} placeholder="Ex: Brilhante, Matte, Texturizado" />
            </div>
            <div>
              <Textarea label="Observações" {...form.register('notes')} rows={2} placeholder="Observações adicionais..." />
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
                  label="Largura (m)"
                  type="number"
                  step="0.001"
                  min="0"
                  {...form.register('widthMeters', { valueAsNumber: true })}
                />
              </div>
              <div>
                <Input
                  label="Comprimento (m)"
                  type="number"
                  step="0.001"
                  min="0"
                  {...form.register('lengthMeters', { valueAsNumber: true })}
                />
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <Input
                  label="Formato"
                  {...form.register('format')}
                  placeholder="Ex: 50x70, 60x90"
                />
              </div>
              <div>
                <Input
                  label="Acabamento"
                  {...form.register('finish')}
                  placeholder="Ex: Aparado, PVC 5mm"
                />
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
              </div>
              <div>
                <Input
                  label="Usado (m)"
                  type="number"
                  step="0.01"
                  min="0"
                  {...form.register('usedMeters', { valueAsNumber: true })}
                />
              </div>
              <div>
                <Select
                  label="Unidade"
                  {...form.register('unit')}
                  options={unitOptions}
                />
              </div>
            </div>
            {form.formState.errors.usedMeters && (
              <p className="text-red-500 text-sm">⚠️ Metros utilizados não pode exceder metros totais</p>
            )}
          </CardContent>
        </Card>

        {/* Cost & Supplier */}
        <Card>
          <CardHeader><CardTitle>Custo e Fornecedor</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <Input
                  label="Custo por Metro (€)"
                  type="number"
                  step="0.01"
                  min="0"
                  {...form.register('costPerMeter', { valueAsNumber: true })}
                  placeholder="Opcional"
                />
              </div>
              <div>
                <Input label="Fornecedor" {...form.register('supplier')} placeholder="Opcional" />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Actions */}
        <div className="flex justify-end gap-4 pt-4 border-t">
          <Link href="/materials">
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