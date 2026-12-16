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
import { Plus, Save, X, ArrowLeft, Package, Search, ChevronDown, ChevronUp } from 'lucide-react'
import Link from 'next/link'

const workOrderSchema = z.object({
  workOrderNumber: z.string().min(1, 'Número da ficha é obrigatório'),
  machine: z.enum(['P20000', 'MACHINE_9900', 'MACHINE_80600', 'SUMMA', 'IECHO', 'OTHER']),
  client: z.string().min(1, 'Cliente é obrigatório'),
  dueDate: z.string().min(1, 'Data é obrigatória'),
  description: z.string().min(1, 'Descrição é obrigatória'),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH']),
  finishType: z.string().optional(),
  finishes: z.string().optional(),
  formats: z.string().optional(),
  notes: z.string().optional(),
  status: z.enum(['PENDING', 'IN_PROGRESS', 'DONE', 'CANCELLED']),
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
  name: string
  type: 'PAPER' | 'VINYL' | 'CANVAS' | 'BACKLIT' | 'FABRIC' | 'OTHER'
  widthMeters: number
  lengthMeters: number
  totalMeters: number
  usedMeters: number
  unit: 'METERS' | 'SQUARE_METERS'
  costPerMeter?: number
  supplier?: string
  stockMaterialId?: string // Link to stock material
}

interface RollForm {
  rollNumber: string
  initialMeters: number
  currentMeters: number
  status: 'ACTIVE' | 'FINISHED' | 'ARCHIVED'
  location?: string
  notes?: string
}

export default function NewWorkOrderPage() {
  const router = useRouter()

  const form = useForm<WorkOrderForm>({
    resolver: zodResolver(workOrderSchema),
    defaultValues: {
      workOrderNumber: '',
      machine: 'P20000',
      client: '',
      dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      description: '',
      priority: 'MEDIUM',
      finishType: '',
      finishes: '',
      formats: '',
      notes: '',
      status: 'PENDING',
    },
  })

  const [materials, setMaterials] = useState<MaterialForm[]>([])
  const [rolls, setRolls] = useState<RollForm[]>([])
  const [submitting, setSubmitting] = useState(false)

  // Stock materials state
  const [stockMaterials, setStockMaterials] = useState<StockMaterial[]>([])
  const [stockLoading, setStockLoading] = useState(true)
  const [showStockSelector, setShowStockSelector] = useState<number | null>(null)
  const [stockSearch, setStockSearch] = useState('')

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

  const filteredStockMaterials = stockMaterials.filter(m =>
    m.name.toLowerCase().includes(stockSearch.toLowerCase()) ||
    m.type.toLowerCase().includes(stockSearch.toLowerCase())
  )

  const addMaterial = () => {
    setMaterials([...materials, {
      name: '',
      type: 'PAPER',
      widthMeters: 0,
      lengthMeters: 0,
      totalMeters: 0,
      usedMeters: 0,
      unit: 'SQUARE_METERS',
    }])
  }

  const updateMaterial = (index: number, field: keyof MaterialForm, value: any) => {
    const newMaterials = [...materials]
    newMaterials[index] = { ...newMaterials[index], [field]: value }
    setMaterials(newMaterials)
  }

  // Select a stock material and pre-fill form
  const selectStockMaterial = (materialIndex: number, stockMaterial: StockMaterial) => {
    const newMaterials = [...materials]
    newMaterials[materialIndex] = {
      ...newMaterials[materialIndex],
      name: stockMaterial.name,
      type: stockMaterial.type as MaterialForm['type'],
      widthMeters: stockMaterial.widthMeters,
      lengthMeters: stockMaterial.lengthMeters,
      totalMeters: stockMaterial.totalMeters,
      usedMeters: 0, // Start with 0 used for this work order
      unit: stockMaterial.unit as MaterialForm['unit'],
      costPerMeter: stockMaterial.costPerMeter ?? undefined,
      supplier: stockMaterial.supplier ?? undefined,
      stockMaterialId: stockMaterial.id,
    }
    setMaterials(newMaterials)
    setShowStockSelector(null)
    setStockSearch('')
  }

  const removeMaterial = (index: number) => {
    setMaterials(materials.filter((_, i) => i !== index))
  }

  const addRoll = () => {
    setRolls([...rolls, {
      rollNumber: '',
      initialMeters: 0,
      currentMeters: 0,
      status: 'ACTIVE',
    }])
  }

  const updateRoll = (index: number, field: keyof RollForm, value: any) => {
    const newRolls = [...rolls]
    newRolls[index] = { ...newRolls[index], [field]: value }
    if (field === 'initialMeters' && newRolls[index].currentMeters === 0) {
      newRolls[index].currentMeters = value
    }
    setRolls(newRolls)
  }

  const removeRoll = (index: number) => {
    setRolls(rolls.filter((_, i) => i !== index))
  }

  const onSubmit = async (data: WorkOrderForm) => {
    setSubmitting(true)
    try {
      const payload = {
        workOrderNumber: data.workOrderNumber,
        machine: data.machine,
        client: data.client,
        dueDate: data.dueDate,
        description: data.description,
        priority: data.priority || 'MEDIUM',
        finishType: data.finishType,
        finishes: data.finishes,
        formats: data.formats,
        notes: data.notes,
        status: data.status || 'PENDING',
        materials: materials.map(m => {
          const material: any = {
            name: m.name,
            type: m.type,
            widthMeters: m.widthMeters,
            lengthMeters: m.lengthMeters,
            totalMeters: m.totalMeters,
            usedMeters: m.usedMeters,
            unit: m.unit,
          }
          if (m.costPerMeter !== undefined) material.costPerMeter = m.costPerMeter
          if (m.supplier !== undefined) material.supplier = m.supplier
          return material
        }),
        rolls: rolls.map(r => ({
          rollNumber: r.rollNumber,
          initialMeters: r.initialMeters,
          currentMeters: r.currentMeters,
          status: r.status,
          location: r.location,
          notes: r.notes,
        })),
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

  const rollStatusOptions = [
    { value: 'ACTIVE', label: 'Ativo' },
    { value: 'FINISHED', label: 'Finalizado' },
    { value: 'ARCHIVED', label: 'Arquivado' },
  ]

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
              <Select
                label="Máquina"
                {...form.register('machine')}
                options={[
                  { value: 'P20000', label: 'P20000' },
                  { value: 'MACHINE_9900', label: '9900' },
                  { value: 'MACHINE_80600', label: '80600' },
                  { value: 'SUMMA', label: 'SUMMA' },
                  { value: 'IECHO', label: 'IECHO' },
                  { value: 'OTHER', label: 'Outro' },
                ]}
              />
              <Input label="Cliente" {...form.register('client')} placeholder="Nome do cliente" />
              <Input label="Data de Entrega" type="date" {...form.register('dueDate')} />
              <Select
                label="Prioridade"
                {...form.register('priority')}
                options={[
                  { value: 'HIGH', label: 'Elevada' },
                  { value: 'MEDIUM', label: 'Média' },
                  { value: 'LOW', label: 'Baixa' },
                ]}
              />
              <Select
                label="Status Inicial"
                {...form.register('status')}
                options={[
                  { value: 'PENDING', label: 'Pendente' },
                  { value: 'IN_PROGRESS', label: 'Em Andamento' },
                  { value: 'DONE', label: 'Concluído' },
                  { value: 'CANCELLED', label: 'Cancelado' },
                ]}
              />
            </div>
            <Textarea label="Descrição / Material" {...form.register('description')} rows={3} placeholder="Ex: C. Baryta Prestige 340g" />
            <div className="grid gap-4 sm:grid-cols-2">
              <Input label="Acabamento" {...form.register('finishType')} placeholder="Ex: PVC 5mm Branco" />
              <Input label="Acabamentos" {...form.register('finishes')} placeholder="Ex: Perfil J preto + estrutura tubular" />
            </div>
            <Input label="Formatos" {...form.register('formats')} placeholder="Ex: 10x(60x90) 2x(100x150)" />
            <Textarea label="Observações" {...form.register('notes')} rows={2} placeholder="Observações adicionais..." />
          </CardContent>
        </Card>

        {/* Materials */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Materiais</CardTitle>
            <Button type="button" variant="outline" size="sm" onClick={addMaterial}>
              <Plus className="h-4 w-4 mr-1" /> Adicionar Material
            </Button>
          </CardHeader>
          <CardContent>
            {materials.length === 0 ? (
              <p className="text-gray-500 dark:text-gray-400 text-center py-8">Nenhum material adicionado</p>
            ) : (
              <div className="space-y-4">
                {materials.map((material, index) => (
                  <div key={index} className="border rounded-lg p-4 bg-gray-50 dark:bg-gray-800 space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="font-medium">Material #{index + 1}</span>
                      <Button type="button" variant="ghost" size="sm" onClick={() => removeMaterial(index)} className="text-red-600">
                        <X className="h-4 w-4" />
                      </Button>
                    </div>

                    {/* Stock Material Selector */}
                    {stockMaterials.length > 0 && (
                      <div className="border-t pt-4">
                        <div className="flex items-center justify-between mb-2">
                          <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                            Selecionar do Stock <Package className="h-4 w-4 ml-1 inline" />
                          </label>
                          <Button
                            type="button"
                            variant={showStockSelector === index ? 'default' : 'outline'}
                            size="sm"
                            onClick={() => setShowStockSelector(showStockSelector === index ? null : index)}
                          >
                            {showStockSelector === index ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                          </Button>
                        </div>

                        {showStockSelector === index && (
                          <div className="space-y-2 max-h-60 overflow-y-auto border rounded p-2 bg-white dark:bg-gray-900">
                            <Input
                              placeholder="Pesquisar material..."
                              value={stockSearch}
                              onChange={(e) => setStockSearch(e.target.value)}
                              className="mb-2"
                            />
                            {stockLoading ? (
                              <p className="text-gray-500 text-center py-4">A carregar stock...</p>
                            ) : filteredStockMaterials.length === 0 ? (
                              <p className="text-gray-500 text-center py-4">
                                {stockSearch ? 'Nenhum material encontrado' : 'Nenhum material em stock ativo'}
                              </p>
                            ) : (
                              <div className="space-y-1">
                                {filteredStockMaterials.map((stockMat) => (
                                  <button
                                    key={stockMat.id}
                                    type="button"
                                    onClick={() => selectStockMaterial(index, stockMat)}
                                    className="w-full text-left p-2 rounded hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors flex items-center justify-between"
                                  >
                                    <div>
                                      <p className="font-medium text-sm">{stockMat.name}</p>
                                      <p className="text-xs text-gray-500 dark:text-gray-400">
                                        {stockMat.type} · {stockMat.totalMeters.toFixed(1)}m total · {stockMat.remainingMeters.toFixed(1)}m disponível
                                      </p>
                                    </div>
                                    <span className="text-xs text-primary">
                                      {stockMat.usagePercentage.toFixed(0)}% usado
                                    </span>
                                  </button>
                                ))}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    )}

                    {/* Manual Material Entry */}
                    <div className="grid gap-4 sm:grid-cols-3">
                      <Input
                        label="Nome"
                        value={material.name}
                        onChange={(e) => updateMaterial(index, 'name', e.target.value)}
                        placeholder={stockMaterials.length > 0 ? 'Ou selecione do stock acima' : 'Nome do material'}
                      />
                      <Select
                        label="Tipo"
                        value={material.type}
                        onChange={(e) => updateMaterial(index, 'type', e.target.value)}
                        options={typeOptions}
                      />
                      <Select
                        label="Unidade"
                        value={material.unit}
                        onChange={(e) => updateMaterial(index, 'unit', e.target.value)}
                        options={unitOptions}
                      />
                    </div>
                    <div className="grid gap-4 sm:grid-cols-4">
                      <Input
                        label="Largura (cm)"
                        type="number"
                        step="0.1"
                        min="0"
                        value={material.widthMeters}
                        onChange={(e) => updateMaterial(index, 'widthMeters', parseFloat(e.target.value) || 0)}
                      />
                      <Input
                        label="Comprimento (m)"
                        type="number"
                        step="0.001"
                        min="0"
                        value={material.lengthMeters}
                        onChange={(e) => updateMaterial(index, 'lengthMeters', parseFloat(e.target.value) || 0)}
                      />
                      <Input
                        label="Total (m)"
                        type="number"
                        step="0.01"
                        min="0"
                        value={material.totalMeters.toFixed(2)}
                        onChange={(e) => updateMaterial(index, 'totalMeters', parseFloat(e.target.value) || 0)}
                      />
                      <Input
                        label="Usado (m)"
                        type="number"
                        step="0.01"
                        min="0"
                        max={material.totalMeters}
                        value={material.usedMeters}
                        onChange={(e) => updateMaterial(index, 'usedMeters', parseFloat(e.target.value) || 0)}
                      />
                    </div>
                    <div className="grid gap-4 sm:grid-cols-2">
                      <Input
                        label="Custo/m (€)"
                        type="number"
                        step="0.01"
                        min="0"
                        value={material.costPerMeter || ''}
                        onChange={(e) => updateMaterial(index, 'costPerMeter', parseFloat(e.target.value) || undefined)}
                      />
                      <Input label="Fornecedor" value={material.supplier || ''} onChange={(e) => updateMaterial(index, 'supplier', e.target.value)} />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Rolls */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Rolos</CardTitle>
            <Button type="button" variant="outline" size="sm" onClick={addRoll}>
              <Plus className="h-4 w-4 mr-1" /> Adicionar Rolo
            </Button>
          </CardHeader>
          <CardContent>
            {rolls.length === 0 ? (
              <p className="text-gray-500 dark:text-gray-400 text-center py-8">Nenhum rolo adicionado</p>
            ) : (
              <div className="space-y-4">
                {rolls.map((roll, index) => (
                  <div key={index} className="border rounded-lg p-4 bg-gray-50 dark:bg-gray-800 space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="font-medium">Rolo #{index + 1}</span>
                      <Button type="button" variant="ghost" size="sm" onClick={() => removeRoll(index)} className="text-red-600">
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                    <div className="grid gap-4 sm:grid-cols-4">
                      <Input label="Nº Rolo" value={roll.rollNumber} onChange={(e) => updateRoll(index, 'rollNumber', e.target.value)} />
                      <Select
                        label="Status"
                        value={roll.status}
                        onChange={(e) => updateRoll(index, 'status', e.target.value)}
                        options={rollStatusOptions}
                      />
                      <Input
                        label="Inicial (m²)"
                        type="number"
                        step="0.01"
                        min="0"
                        value={roll.initialMeters}
                        onChange={(e) => updateRoll(index, 'initialMeters', parseFloat(e.target.value) || 0)}
                      />
                      <Input
                        label="Atual (m²)"
                        type="number"
                        step="0.01"
                        min="0"
                        max={roll.initialMeters}
                        value={roll.currentMeters}
                        onChange={(e) => updateRoll(index, 'currentMeters', parseFloat(e.target.value) || 0)}
                      />
                    </div>
                    <div className="grid gap-4 sm:grid-cols-2">
                      <Input label="Localização" value={roll.location || ''} onChange={(e) => updateRoll(index, 'location', e.target.value)} />
                      <Input label="Notas" value={roll.notes || ''} onChange={(e) => updateRoll(index, 'notes', e.target.value)} />
                    </div>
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
          <Button type="submit" disabled={submitting}>
            {submitting ? 'A criar...' : 'Criar Ordem'}
          </Button>
        </div>
      </form>
    </div>
  )
}