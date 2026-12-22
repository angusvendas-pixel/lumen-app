'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Select } from '@/components/ui/Select'
import { Textarea } from '@/components/ui/Textarea'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Plus, Save, X, ArrowLeft } from 'lucide-react'
import Link from 'next/link'

interface MaterialOption {
  id: string
  name: string
  type: string
}

interface WorkOrderOption {
  id: string
  workOrderNumber: string
  client: string
}

const schema = z.object({
  rollNumber: z.string().min(1, 'Número do rolo é obrigatório').max(50),
  materialId: z.string().min(1, 'Material é obrigatório'),
  workOrderId: z.string().min(1, 'Ordem de trabalho é obrigatória'),
  initialMeters: z.number().min(0, 'Metros iniciais deve ser positivo'),
  currentMeters: z.number().min(0, 'Metros atuais deve ser positivo'),
  status: z.enum(['ACTIVE', 'FINISHED', 'ARCHIVED']),
  location: z.string().max(200).optional().nullable(),
  notes: z.string().max(500).optional().nullable(),
}).refine((data) => data.currentMeters <= data.initialMeters, {
  message: 'Metros atuais não pode exceder metros iniciais',
  path: ['currentMeters'],
})

type FormData = z.infer<typeof schema>

export default function NewRollPage() {
  const router = useRouter()
  const [submitting, setSubmitting] = useState(false)
  const [materials, setMaterials] = useState<MaterialOption[]>([])
  const [workOrders, setWorkOrders] = useState<WorkOrderOption[]>([])
  const [loadingOptions, setLoadingOptions] = useState(true)

  const form = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      rollNumber: '',
      materialId: '',
      workOrderId: '',
      initialMeters: 0,
      currentMeters: 0,
      status: 'ACTIVE',
      location: null,
      notes: null,
    },
  })

  // Fetch materials and work orders for selects
  useEffect(() => {
    async function fetchOptions() {
      try {
        const [materialsRes, workOrdersRes] = await Promise.all([
          fetch('/api/materials?limit=100'),
          fetch('/api/work-orders?limit=100&status=PENDING&status=IN_PROGRESS'),
        ])
        const materialsData = await materialsRes.json()
        const workOrdersData = await workOrdersRes.json()
        setMaterials(materialsData.data || [])
        setWorkOrders(workOrdersData.data || [])
      } catch (err) {
        console.error('Failed to fetch options:', err)
      } finally {
        setLoadingOptions(false)
      }
    }
    fetchOptions()
  }, [])

  const onSubmit = async (data: FormData) => {
    setSubmitting(true)
    try {
      const payload = {
        rollNumber: data.rollNumber,
        materialId: data.materialId,
        workOrderId: data.workOrderId,
        initialMeters: data.initialMeters,
        currentMeters: data.currentMeters,
        status: data.status,
        location: data.location ?? undefined,
        notes: data.notes ?? undefined,
      }

      const res = await fetch('/api/rolls', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })

      if (!res.ok) {
        const err = await res.json()
        throw new Error(err.error || 'Erro ao criar')
      }

      router.push('/rolls')
      router.refresh()
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Erro ao criar rolo')
    } finally {
      setSubmitting(false)
    }
  }

  if (loadingOptions) {
    return (
      <div className="max-w-2xl mx-auto space-y-6">
        <div className="flex items-center gap-4">
          <Link href="/rolls" className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800">
            <ArrowLeft className="h-5 w-5" />
          </Link>
        </div>
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Link href="/rolls" className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800">
          <ArrowLeft className="h-5 w-5" />
        </Link>
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Novo Rolo</h1>
          <p className="text-gray-600 dark:text-gray-400">Adicionar novo rolo ao sistema</p>
        </div>
      </div>

      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
        <Card>
          <CardHeader><CardTitle>Dados do Rolo</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <Input label="Número do Rolo" {...form.register('rollNumber')} placeholder="Ex: ROL-001" />

            <Select
              label="Material"
              {...form.register('materialId')}
              options={materials.map(m => ({ value: m.id, label: `${m.name} (${m.type})` }))}
              placeholder="Selecione um material"
              disabled={materials.length === 0}
            />
            {materials.length === 0 && (
              <p className="text-sm text-yellow-600">Nenhum material disponível. Crie materiais primeiro.</p>
            )}

            <Select
              label="Ordem de Trabalho"
              {...form.register('workOrderId')}
              options={workOrders.map(w => ({ value: w.id, label: `${w.workOrderNumber} - ${w.client}` }))}
              placeholder="Selecione uma ordem"
              disabled={workOrders.length === 0}
            />
            {workOrders.length === 0 && (
              <p className="text-sm text-yellow-600">Nenhuma ordem pendente/em andamento disponível.</p>
            )}

            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="Metros Iniciais (m)"
                type="number"
                step="0.01"
                min="0"
                {...form.register('initialMeters', { valueAsNumber: true })}
                placeholder="Ex: 50"
              />
              <Input
                label="Metros Atuais (m)"
                type="number"
                step="0.01"
                min="0"
                {...form.register('currentMeters', { valueAsNumber: true })}
                placeholder="Ex: 50"
              />
            </div>

            <Select
              label="Status"
              {...form.register('status')}
              options={[
                { value: 'ACTIVE', label: 'Ativo' },
                { value: 'FINISHED', label: 'Finalizado' },
                { value: 'ARCHIVED', label: 'Arquivado' },
              ]}
            />

            <Input label="Localização" {...form.register('location')} placeholder="Ex: Armazém A, Prateleira 3" />
            <Textarea label="Observações" {...form.register('notes')} rows={3} placeholder="Notas adicionais..." />
          </CardContent>
        </Card>

        {/* Actions */}
        <div className="flex justify-end gap-4 pt-4 border-t">
          <Link href="/rolls">
            <Button type="button" variant="outline"><X className="h-4 w-4 mr-2" /> Cancelar</Button>
          </Link>
          <Button type="submit" disabled={submitting || materials.length === 0 || workOrders.length === 0}>
            {submitting ? 'A criar...' : 'Criar Rolo'}
          </Button>
        </div>
      </form>
    </div>
  )
}