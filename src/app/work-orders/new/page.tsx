'use client'

export const dynamic = 'force-dynamic'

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
import { Plus, X, ArrowLeft, Minus } from 'lucide-react'
import Link from 'next/link'

const machineOptions = [
  { value: 'P20000', label: 'P20000' },
  { value: 'MACHINE_9900', label: '9900' },
  { value: 'MACHINE_80600', label: '80600' },
  { value: 'SUMMA', label: 'SUMMA' },
  { value: 'IECHO', label: 'IECHO' },
  { value: 'OTHER', label: 'Outro' },
]

const workOrderSchema = z.object({
  workOrderNumber: z.string().min(1, 'Número da ficha é obrigatório'),
  client: z.string().min(1, 'Cliente é obrigatório'),
  dueDate: z.string().min(1, 'Data é obrigatória'),
  description: z.string().min(1, 'Descrição é obrigatória'),
})

type WorkOrderForm = z.infer<typeof workOrderSchema>

interface StockMaterial {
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
  finishes: string | null
  minStock: number
  usagePercentage: number
}

interface MaterialForm {
  stockMaterialId: string
  name: string
  format: string      // Ex: "50x70", "60x90"
  finish: string      // Ex: "Aparado", "PVC 5mm"
}

interface MachineForm {
  value: string
}

export default function NewWorkOrderPage() {
  const router = useRouter()

  const form = useForm<WorkOrderForm>({
    resolver: zodResolver(workOrderSchema),
    defaultValues: {
      workOrderNumber: '',
      client: '',
      dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      description: '',
    },
  })

  const [materials, setMaterials] = useState<MaterialForm[]>([])
  const [machines, setMachines] = useState<MachineForm[]>([{ value: 'P20000' }])
  const [submitting, setSubmitting] = useState(false)

  // Stock materials state
  const [stockMaterials, setStockMaterials] = useState<StockMaterial[]>([])
  const [stockLoading, setStockLoading] = useState(true)

  // Fetch stock materials on mount
  useEffect(() => {
    const fetchStockMaterials = async () => {
      try {
        const res = await fetch('/api/stock/select')
        if (!res.ok) throw new Error('Erro ao buscar stock')
        const data = await res.json()
        setStockMaterials(data.data)
      } catch (err) {
        console.error('Failed to fetch stock materials:', err)
      } finally {
        setStockLoading(false)
      }
    }
    fetchStockMaterials()
  }, [])

  const addMaterial = () => {
    if (stockMaterials.length === 0) return
    setMaterials([...materials, {
      stockMaterialId: stockMaterials[0].id,
      name: stockMaterials[0].name,
      format: '',
      finish: '',
    }])
  }

  const updateMaterial = (index: number, field: keyof MaterialForm, value: any) => {
    const newMaterials = [...materials]
    newMaterials[index] = { ...newMaterials[index], [field]: value }
    setMaterials(newMaterials)
  }

  const removeMaterial = (index: number) => {
    setMaterials(materials.filter((_, i) => i !== index))
  }

  const addMachine = () => {
    setMachines([...machines, { value: 'P20000' }])
  }

  const updateMachine = (index: number, value: string) => {
    const newMachines = [...machines]
    newMachines[index] = { value }
    setMachines(newMachines)
  }

  const removeMachine = (index: number) => {
    if (machines.length <= 1) return
    setMachines(machines.filter((_, i) => i !== index))
  }

  const onSubmit = async (data: WorkOrderForm) => {
    setSubmitting(true)
    try {
      // Build materials payload from selected stock materials
      const materialsPayload = materials.map(m => {
        const stockMat = stockMaterials.find(sm => sm.id === m.stockMaterialId)
        if (!stockMat) return null

        return {
          name: stockMat.name,
          type: stockMat.type,
          widthMeters: stockMat.widthMeters,
          lengthMeters: stockMat.lengthMeters,
          totalMeters: stockMat.totalMeters,
          usedMeters: 0, // Start with 0 used for this work order
          unit: stockMat.unit,
          costPerMeter: stockMat.costPerMeter ?? undefined,
          supplier: stockMat.supplier ?? undefined,
          format: m.format || undefined,
          finish: m.finish || undefined,
        }
      }).filter(Boolean)

      const payload = {
        workOrderNumber: data.workOrderNumber,
        client: data.client,
        dueDate: data.dueDate,
        description: data.description,
        machines: machines.map(m => m.value).filter(Boolean),
        materials: materialsPayload,
      }

      const res = await fetch('/api/work-orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      if (!res.ok) {
        const err = await res.json()
        throw new Error(err.error || 'Erro ao criar')
      }
      router.push('/work-orders')
      router.refresh()
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Erro ao criar ordem')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Link href="/work-orders" className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800">
          <ArrowLeft className="h-5 w-5" />
        </Link>
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Nova Ordem de Trabalho</h1>
          <p className="text-gray-600 dark:text-gray-400">Preencha os dados da nova ordem</p>
        </div>
      </div>

      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
        {/* Basic Info */}
        <Card>
          <CardHeader><CardTitle>Informações Básicas</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Input label="Nº Ficha" {...form.register('workOrderNumber')} placeholder="Ex: 7200" />
              <Input label="Cliente" {...form.register('client')} placeholder="Nome do cliente" />
            </div>
            <Input label="Data de Entrega" type="date" {...form.register('dueDate')} />
            <Textarea label="Descrição" {...form.register('description')} rows={3} placeholder="Ex: C. Baryta Prestige 340g" />
          </CardContent>
        </Card>

        {/* Machines */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Máquinas</CardTitle>
            <Button type="button" variant="outline" size="sm" onClick={addMachine}>
              <Plus className="h-4 w-4 mr-1" /> Adicionar Máquina
            </Button>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {machines.map((machine, index) => (
                <div key={index} className="flex items-center gap-3">
                  <span className="font-medium text-gray-600 dark:text-gray-400 w-8">#{index + 1}</span>
                  <Select
                    value={machine.value}
                    onChange={(e: React.ChangeEvent<HTMLSelectElement>) => updateMachine(index, e.target.value)}
                    options={machineOptions}
                    className="flex-1 max-w-md"
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => removeMachine(index)}
                    className="text-red-600"
                    disabled={machines.length <= 1}
                  >
                    <Minus className="h-4 w-4" />
                  </Button>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Materials */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Materiais</CardTitle>
            <Button type="button" variant="outline" size="sm" onClick={addMaterial} disabled={stockMaterials.length === 0 || stockLoading}>
              <Plus className="h-4 w-4 mr-1" /> Adicionar Material
            </Button>
          </CardHeader>
          <CardContent>
            {stockLoading ? (
              <p className="text-gray-500 dark:text-gray-400 text-center py-8">A carregar materiais do stock...</p>
            ) : stockMaterials.length === 0 ? (
              <div className="text-center py-8">
                <p className="text-gray-500 dark:text-gray-400 mb-4">Nenhum material ativo no stock</p>
                <Link href="/stock/new">
                  <Button variant="outline" size="sm">Criar Material no Stock</Button>
                </Link>
              </div>
            ) : materials.length === 0 ? (
              <p className="text-gray-500 dark:text-gray-400 text-center py-8">Nenhum material adicionado</p>
            ) : (
              <div className="space-y-4">
                {/* Grid Header */}
                <div className="grid grid-cols-[1fr_120px_160px_40px] gap-3 px-2 pb-2 border-b font-medium text-sm text-gray-600 dark:text-gray-400">
                  <span>Material</span>
                  <span>Formato</span>
                  <span>Acabamento</span>
                  <span></span>
                </div>
                {/* Material Rows */}
                {materials.map((material, index) => (
                  <div key={index} className="grid grid-cols-[1fr_120px_160px_40px] gap-3 items-center p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                    <Select
                      value={material.stockMaterialId}
                      onChange={(e: React.ChangeEvent<HTMLSelectElement>) => updateMaterial(index, 'stockMaterialId', e.target.value)}
                      options={stockMaterials.map(m => ({ value: m.id, label: m.name }))}
                      className="w-full"
                      placeholder="Selecione material"
                    />
                    <Input
                      value={material.format}
                      onChange={(e) => updateMaterial(index, 'format', e.target.value)}
                      placeholder="Ex: 50x70"
                      className="w-full"
                    />
                    <Input
                      value={material.finish}
                      onChange={(e) => updateMaterial(index, 'finish', e.target.value)}
                      placeholder="Ex: Aparado, PVC 5mm"
                      className="w-full"
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => removeMaterial(index)}
                      className="text-red-600 justify-self-end"
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Actions */}
        <div className="flex justify-end gap-4 pt-4 border-t">
          <Link href="/work-orders">
            <Button type="button" variant="outline"><ArrowLeft className="h-4 w-4 mr-2" /> Cancelar</Button>
          </Link>
          <Button type="submit" disabled={submitting || materials.length === 0 || machines.filter(m => m.value).length === 0}>
            {submitting ? 'A criar...' : 'Criar Ordem'}
          </Button>
        </div>
      </form>
    </div>
  )
}