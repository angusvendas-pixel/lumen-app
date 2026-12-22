'use client'

export const dynamic = 'force-dynamic'

import { useState, useEffect } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { Input } from '@/components/ui/Input'
import { Select } from '@/components/ui/Select'
import { Textarea } from '@/components/ui/Textarea'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/Dialog'
import { formatDate, getPriorityColor, getStatusColor, getMachineLabel } from '@/lib/utils'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import {
  FileText,
  User,
  Calendar,
  AlertTriangle,
  Package,
  RotateCcw,
  Edit,
  Save,
  X,
  Trash2,
  Loader2,
  Plus,
  Eye,
  Search,
} from 'lucide-react'

const machineEnum = z.enum(['P20000', 'MACHINE_9900', 'MACHINE_80600', 'SUMMA', 'IECHO', 'OTHER'])

const workOrderSchema = z.object({
  workOrderNumber: z.string().min(1, 'Número da ficha é obrigatório'),
  machines: z.array(machineEnum).min(1, 'Pelo menos uma máquina é obrigatória'),
  client: z.string().min(1, 'Cliente é obrigatório'),
  dueDate: z.string().min(1, 'Data é obrigatória'),
  description: z.string().min(1, 'Descrição é obrigatória'),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH']),
  finishType: z.string().optional(),
  finishes: z.array(z.string()),
  formats: z.string().optional(),
  notes: z.string().optional(),
  status: z.enum(['PENDING', 'IN_PROGRESS', 'DONE', 'CANCELLED']),
})

type WorkOrderForm = z.infer<typeof workOrderSchema>

interface WorkOrder {
  id: string
  workOrderNumber: string
  machines: string[]
  client: string
  dueDate: string
  description: string
  priority: string
  finishType: string | null
  finishes: string[]
  formats: string | null
  notes: string | null
  status: string
  createdAt: string
  updatedAt: string
  materials: Material[]
  rolls: Roll[]
}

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
  // Novos campos por linha: formato e acabamento
  format: string | null
  finish: string | null
  rollId: string | null
  roll: Roll | null
}

interface Roll {
  id: string
  rollNumber: string
  initialMeters: number
  currentMeters: number
  status: string
  location: string | null
  notes: string | null
}

// For adding materials from stock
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
  format: string | null
  finish: string | null
  finishes: string | null
  usagePercentage: number
}

const addMaterialSchema = z.object({
  stockMaterialId: z.string().min(1, 'Selecione um material do stock'),
  usedMeters: z.number().min(0, 'Metros utilizados não pode ser negativo'),
}).refine((data) => data.usedMeters <= 1000000, {
  message: 'Valor inválido',
  path: ['usedMeters'],
})

export default function WorkOrderDetailPage() {
  const params = useParams()
  const router = useRouter()
  const id = params.id as string

  const [workOrder, setWorkOrder] = useState<WorkOrder | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [editMode, setEditMode] = useState(false)
  const [deleteConfirm, setDeleteConfirm] = useState(false)

  // Add material dialog state
  const [addMaterialOpen, setAddMaterialOpen] = useState(false)
  const [stockMaterials, setStockMaterials] = useState<StockMaterial[]>([])
  const [stockLoading, setStockLoading] = useState(false)

  // Add material form
  const addMaterialForm = useForm<z.infer<typeof addMaterialSchema>>({
    resolver: zodResolver(addMaterialSchema),
    defaultValues: {
      stockMaterialId: '',
      usedMeters: 0,
    },
  })

  // Fetch stock materials when opening add dialog
  const fetchStockMaterials = async () => {
    setStockLoading(true)
    try {
      const res = await fetch('/api/stock/select?isActive=true')
      if (!res.ok) throw new Error('Erro ao buscar stock')
      const data = await res.json()
      setStockMaterials(data.data || [])
    } catch (err) {
      console.error('Failed to fetch stock materials:', err)
    } finally {
      setStockLoading(false)
    }
  }

  const handleAddMaterial = async (data: z.infer<typeof addMaterialSchema>) => {
    try {
      const selectedStock = stockMaterials.find(s => s.id === data.stockMaterialId)
      if (!selectedStock) throw new Error('Material não encontrado')

      const res = await fetch(`/api/work-orders/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          materials: [{
            name: selectedStock.name,
            type: selectedStock.type,
            widthMeters: selectedStock.widthMeters,
            lengthMeters: selectedStock.lengthMeters,
            totalMeters: selectedStock.totalMeters,
            usedMeters: data.usedMeters,
            unit: selectedStock.unit,
            costPerMeter: selectedStock.costPerMeter ?? undefined,
            supplier: selectedStock.supplier ?? undefined,
            format: selectedStock.format ?? null,
            finish: selectedStock.finish ?? null,
          }]
        }),
      })

      if (!res.ok) {
        const err = await res.json()
        throw new Error(err.error || 'Erro ao adicionar material')
      }

      router.refresh()
      setAddMaterialOpen(false)
      addMaterialForm.reset({ stockMaterialId: '', usedMeters: 0 })
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Erro ao adicionar material')
    }
  }

  const form = useForm<WorkOrderForm>({
    resolver: zodResolver(workOrderSchema),
    defaultValues: {
      workOrderNumber: '',
      machines: ['P20000'],
      client: '',
      dueDate: '',
      description: '',
      priority: 'MEDIUM',
      finishType: '',
      finishes: [],
      formats: '',
      notes: '',
      status: 'PENDING',
    },
    mode: 'onChange',
  })

  useEffect(() => {
    async function fetchWorkOrder() {
      try {
        const res = await fetch(`/api/work-orders/${id}`)
        if (!res.ok) throw new Error('Ordem não encontrada')
        const data = await res.json()
        setWorkOrder(data)
        form.reset({
          workOrderNumber: data.workOrderNumber,
          machines: data.machines && data.machines.length > 0 ? data.machines : ['P20000'],
          client: data.client,
          dueDate: data.dueDate.split('T')[0],
          description: data.description,
          priority: data.priority,
          finishType: data.finishType || '',
          finishes: data.finishes && data.finishes.length > 0 ? data.finishes : [],
          formats: data.formats || '',
          notes: data.notes || '',
          status: data.status,
        })
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Erro ao carregar')
      } finally {
        setLoading(false)
      }
    }
    fetchWorkOrder()
  }, [id])

  const onSubmit = async (data: WorkOrderForm) => {
    try {
      const res = await fetch(`/api/work-orders/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      })
      if (!res.ok) throw new Error('Erro ao atualizar')
      router.refresh()
      setEditMode(false)
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Erro ao atualizar')
    }
  }

  const handleDelete = async () => {
    try {
      const res = await fetch(`/api/work-orders/${id}`, { method: 'DELETE' })
      if (!res.ok) throw new Error('Erro ao excluir')
      router.push('/work-orders')
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Erro ao excluir')
    } finally {
      setDeleteConfirm(false)
    }
  }

  const handleStatusChange = async (newStatus: string) => {
    try {
      const res = await fetch(`/api/work-orders/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus }),
      })
      if (!res.ok) throw new Error('Erro ao atualizar status')
      router.refresh()
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Erro ao atualizar status')
    }
  }

  if (loading) {
    return (
      <div className="space-y-6" role="status">
        {[1, 2, 3].map((i) => (
          <Card key={i} className="animate-pulse"><CardContent className="h-20" /></Card>
        ))}
      </div>
    )
  }

  if (error || !workOrder) {
    return (
      <div className="text-center py-12">
        <AlertTriangle className="h-12 w-12 text-red-500 mx-auto mb-4" />
        <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">Ordem não encontrada</h2>
        <Button variant="outline" onClick={() => router.push('/work-orders')}>Voltar à lista</Button>
      </div>
    )
  }

  const isOverdue = new Date(workOrder.dueDate) < new Date() && workOrder.status !== 'DONE'
  const priorityLabels: Record<string, string> = { HIGH: 'Elevada', MEDIUM: 'Média', LOW: 'Baixa' }
  const statusLabels: Record<string, string> = { PENDING: 'Pendente', IN_PROGRESS: 'Em Andamento', DONE: 'Concluído', CANCELLED: 'Cancelado' }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
        <div className="flex-1">
          <div className="flex items-center gap-3 flex-wrap">
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white">{workOrder.workOrderNumber}</h1>
            <Badge variant={workOrder.priority === 'HIGH' ? 'destructive' : workOrder.priority === 'MEDIUM' ? 'warning' : 'success'}>
              {priorityLabels[workOrder.priority]}
            </Badge>
            {/* Inline editable status dropdown */}
            <select
              value={workOrder.status}
              onChange={(e) => handleStatusChange(e.target.value)}
              className={`
                px-2 py-1 rounded text-sm font-medium cursor-pointer border-0 bg-transparent appearance-none
                focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2
                ${workOrder.status === 'DONE' ? 'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-400' : ''}
                ${workOrder.status === 'IN_PROGRESS' ? 'bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-400' : ''}
                ${workOrder.status === 'CANCELLED' ? 'bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-400' : ''}
                ${workOrder.status !== 'DONE' && workOrder.status !== 'IN_PROGRESS' && workOrder.status !== 'CANCELLED' ? 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300' : ''}
              `}
            >
              <option value="PENDING">Pendente</option>
              <option value="IN_PROGRESS">Em Andamento</option>
              <option value="DONE">Concluído</option>
              <option value="CANCELLED">Cancelado</option>
            </select>
            {isOverdue && <Badge variant="destructive">EM ATRASO</Badge>}
          </div>
          <p className="text-gray-600 dark:text-gray-400 mt-2">{workOrder.client}</p>
          {/* Machines badges */}
          {workOrder.machines && workOrder.machines.length > 0 && (
            <div className="flex flex-wrap gap-2 mt-2">
              {workOrder.machines.map((machine, index) => (
                <Badge key={index} variant="secondary" className="text-xs">
                  {getMachineLabel(machine)}
                </Badge>
              ))}
            </div>
          )}
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => setEditMode(true)}>
            <Edit className="h-4 w-4 mr-2" /> Editar
          </Button>
          <Button variant="outline" onClick={() => setDeleteConfirm(true)} className="text-red-600 hover:text-red-700 border-red-200 hover:border-red-300">
            <Trash2 className="h-4 w-4 mr-2" /> Excluir
          </Button>
        </div>
      </div>

      {/* Main Info Grid */}
      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader><CardTitle>Detalhes</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="text-sm font-medium text-gray-600 dark:text-gray-400">Máquinas</label>
                <div className="mt-1 flex flex-wrap gap-1">
                  {(workOrder.machines && workOrder.machines.length > 0 ? workOrder.machines : []).map((machine, index) => (
                    <Badge key={index} variant="secondary" className="text-xs">
                      {getMachineLabel(machine)}
                    </Badge>
                  ))}
                </div>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-600 dark:text-gray-400">Data de Entrega</label>
                <p className="mt-1 font-medium">{formatDate(workOrder.dueDate)}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-600 dark:text-gray-400">Acabamento</label>
                <p className="mt-1">{workOrder.finishType || '-'}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-600 dark:text-gray-400">Acabamentos</label>
                <div className="mt-1 flex flex-wrap gap-1">
                  {(workOrder.finishes && workOrder.finishes.length > 0 ? workOrder.finishes : [workOrder.finishType]).filter(Boolean).map((finish, index) => (
                    <Badge key={index} variant="outline" className="text-xs">
                      {finish}
                    </Badge>
                  ))}
                </div>
              </div>
              <div className="sm:col-span-2">
                <label className="text-sm font-medium text-gray-600 dark:text-gray-400">Formatos</label>
                <p className="mt-1">{workOrder.formats || '-'}</p>
              </div>
              <div className="sm:col-span-2">
                <label className="text-sm font-medium text-gray-600 dark:text-gray-400">Descrição</label>
                <p className="mt-1 whitespace-pre-wrap">{workOrder.description}</p>
              </div>
              {workOrder.notes && (
                <div className="sm:col-span-2">
                  <label className="text-sm font-medium text-gray-600 dark:text-gray-400">Observações</label>
                  <p className="mt-1 whitespace-pre-wrap bg-gray-50 dark:bg-gray-800 p-3 rounded">{workOrder.notes}</p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Status Rápido</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {(['PENDING', 'IN_PROGRESS', 'DONE', 'CANCELLED'] as const).map((status) => (
              <Button
                key={status}
                variant={workOrder.status === status ? 'default' : 'outline'}
                className="w-full justify-start"
                onClick={() => handleStatusChange(status)}
                disabled={workOrder.status === status}
              >
                {statusLabels[status]}
              </Button>
            ))}
            <div className="pt-4 border-t">
              <p className="text-sm text-gray-600 dark:text-gray-400">Criada: {formatDate(workOrder.createdAt)}</p>
              <p className="text-sm text-gray-600 dark:text-gray-400">Atualizada: {formatDate(workOrder.updatedAt)}</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Materials */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Materiais ({workOrder.materials.length})</CardTitle>
          <Button size="sm" variant="outline" onClick={() => { fetchStockMaterials(); setAddMaterialOpen(true); }}>
            <Plus className="h-4 w-4 mr-1" /> Adicionar do Stock
          </Button>
        </CardHeader>
        <CardContent>
          {workOrder.materials.length === 0 ? (
            <p className="text-gray-500 dark:text-gray-400 text-center py-8">Nenhum material adicionado</p>
          ) : (
            <div className="space-y-3">
              {/* Grid Header */}
              <div className="grid grid-cols-[2fr_1fr_1fr_1fr_1fr_auto] gap-3 px-3 py-2 border-b font-medium text-sm text-gray-600 dark:text-gray-400">
                <span>Papel / Material</span>
                <span>Formato</span>
                <span>Acabamento</span>
                <span>Total / Usado / Restante</span>
                <span>Custo/m</span>
                <span></span>
              </div>
              {/* Material Rows */}
              {workOrder.materials.map((material) => (
                <div key={material.id} className="grid grid-cols-[2fr_1fr_1fr_1fr_1fr_auto] gap-3 items-center p-3 rounded-lg border bg-gray-50 dark:bg-gray-800">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="font-medium truncate">{material.name}</span>
                    <Badge variant="outline" className="text-xs">{material.type}</Badge>
                  </div>
                  <span className="text-sm text-gray-700 dark:text-gray-300">
                    {material.format ? material.format : `${(material.widthMeters * 100).toFixed(0)}x${(material.lengthMeters * 100).toFixed(0)}`}
                  </span>
                  <span className="text-sm text-gray-700 dark:text-gray-300">
                    {material.finish || '-'}
                  </span>
                  <div className="flex items-center gap-3 text-sm text-gray-600 dark:text-gray-400">
                    <span>Total: <span className="font-medium">{material.totalMeters.toFixed(2)}</span></span>
                    <span>Usado: <span className="font-medium text-yellow-600">{material.usedMeters.toFixed(2)}</span></span>
                    <span>Restante: <span className="font-medium text-green-600">{material.remainingMeters.toFixed(2)}</span></span>
                  </div>
                  {material.costPerMeter ? (
                    <span className="text-sm font-medium text-gray-900 dark:text-white">€{material.costPerMeter.toFixed(2)}</span>
                  ) : (
                    <span className="text-sm text-gray-400">-</span>
                  )}
                  <div className="flex items-center gap-2">
                    <Button variant="ghost" size="sm" onClick={() => router.push(`/materials/${material.id}/edit`)}><Eye className="h-4 w-4" /></Button>
                    <Button variant="ghost" size="sm" onClick={() => router.push(`/materials/${material.id}/edit`)}><Edit className="h-4 w-4" /></Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Add Material Dialog */}
      <Dialog open={addMaterialOpen} onOpenChange={setAddMaterialOpen}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>Adicionar Material do Stock</DialogTitle>
          </DialogHeader>
          <form onSubmit={addMaterialForm.handleSubmit(handleAddMaterial)} className="space-y-4 p-4">
            <div>
              <Select
                label="Material do Stock"
                {...addMaterialForm.register('stockMaterialId')}
                options={stockMaterials.map(m => ({
                  value: m.id,
                  label: `${m.name} (${m.type}) - ${m.remainingMeters.toFixed(2)}m disponíveis`
                }))}
                placeholder={stockLoading ? 'A carregar...' : 'Selecione um material'}
                disabled={stockLoading || stockMaterials.length === 0}
              />
              {stockLoading && <p className="text-sm text-gray-500 mt-1">A carregar materiais do stock...</p>}
              {stockMaterials.length === 0 && !stockLoading && (
                <p className="text-sm text-yellow-600 mt-1">Nenhum material ativo no stock. <a href="/stock/new" className="underline">Criar novo</a></p>
              )}
            </div>
            <div>
              <Input
                label="Metros a Usar nesta Ordem (m)"
                type="number"
                step="0.01"
                min="0"
                {...addMaterialForm.register('usedMeters', { valueAsNumber: true })}
                placeholder="Ex: 10"
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setAddMaterialOpen(false)}>
                <X className="h-4 w-4 mr-2" /> Cancelar
              </Button>
              <Button type="submit" disabled={stockLoading || stockMaterials.length === 0}>
                <Save className="h-4 w-4 mr-2" /> Adicionar
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Edit Dialog */}
      <Dialog open={editMode} onOpenChange={setEditMode}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Editar Ordem de Trabalho</DialogTitle>
          </DialogHeader>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 p-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Input label="Nº Ficha" {...form.register('workOrderNumber')} disabled />
              <div className="sm:col-span-2">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Máquinas</label>
                <div className="flex flex-wrap gap-2">
                  {form.watch('machines').map((machine, index) => (
                    <div key={index} className="flex items-center gap-2">
                      <Select
                        {...form.register(`machines.${index}`)}
                        options={[
                          { value: 'P20000', label: 'P20000' },
                          { value: 'MACHINE_9900', label: '9900' },
                          { value: 'MACHINE_80600', label: '80600' },
                          { value: 'SUMMA', label: 'SUMMA' },
                          { value: 'IECHO', label: 'IECHO' },
                          { value: 'OTHER', label: 'Outro' },
                        ]}
                        className="w-40"
                      />
                      {form.watch('machines').length > 1 && (
                        <Button type="button" variant="ghost" size="icon" onClick={() => form.setValue('machines', form.watch('machines').filter((_, i) => i !== index))}>
                          <X className="h-4 w-4 text-red-500" />
                        </Button>
                      )}
                    </div>
                  ))}
                  <Button type="button" variant="outline" size="sm" onClick={() => form.setValue('machines', [...form.watch('machines'), 'P20000'])}>
                    <Plus className="h-4 w-4 mr-1" /> Adicionar
                  </Button>
                </div>
              </div>
              <Input label="Cliente" {...form.register('client')} />
              <Input label="Data Entrega" type="date" {...form.register('dueDate')} />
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
                label="Status"
                {...form.register('status')}
                options={[
                  { value: 'PENDING', label: 'Pendente' },
                  { value: 'IN_PROGRESS', label: 'Em Andamento' },
                  { value: 'DONE', label: 'Concluído' },
                  { value: 'CANCELLED', label: 'Cancelado' },
                ]}
              />
            </div>
            <Textarea label="Descrição" {...form.register('description')} rows={3} />
            <div className="grid gap-4 sm:grid-cols-2">
              <Input label="Acabamento" {...form.register('finishType')} />
              <div className="sm:col-span-2">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Acabamentos</label>
                <div className="flex flex-wrap gap-2">
                  {form.watch('finishes').map((finish, index) => (
                    <div key={index} className="flex items-center gap-2">
                      <Input
                        {...form.register(`finishes.${index}`)}
                        placeholder="Ex: Laminação, Corte"
                        className="w-64"
                      />
                      {form.watch('finishes').length > 1 && (
                        <Button type="button" variant="ghost" size="icon" onClick={() => form.setValue('finishes', form.watch('finishes').filter((_, i) => i !== index))}>
                          <X className="h-4 w-4 text-red-500" />
                        </Button>
                      )}
                    </div>
                  ))}
                  <Button type="button" variant="outline" size="sm" onClick={() => form.setValue('finishes', [...form.watch('finishes'), ''])}>
                    <Plus className="h-4 w-4 mr-1" /> Adicionar
                  </Button>
                </div>
              </div>
            </div>
            <Input label="Formatos" {...form.register('formats')} />
            <Textarea label="Observações" {...form.register('notes')} rows={2} />
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setEditMode(false)}>
                <X className="h-4 w-4 mr-2" /> Cancelar
              </Button>
              <Button type="submit"><Save className="h-4 w-4 mr-2" /> Salvar</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirm Dialog */}
      <Dialog open={deleteConfirm} onOpenChange={setDeleteConfirm}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Confirmar Exclusão</DialogTitle>
          </DialogHeader>
          <p className="text-gray-600 dark:text-gray-400">
            Tem certeza que deseja excluir a ordem <strong>{workOrder.workOrderNumber}</strong>?
            Esta ação não pode ser desfeita.
          </p>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteConfirm(false)}>Cancelar</Button>
            <Button variant="destructive" onClick={handleDelete}>Excluir</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}