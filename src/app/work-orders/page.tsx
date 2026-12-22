'use client'

import { useState, useEffect, useMemo } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Select } from '@/components/ui/Select'
import { Badge } from '@/components/ui/Badge'
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/Table'
import Link from 'next/link'
import { formatDate, getPriorityColor, getStatusColor, getMachineLabel } from '@/lib/utils'
import {
  FileText,
  Search,
  Filter,
  ChevronLeft,
  ChevronRight,
  Plus,
  Download,
  Loader2,
} from 'lucide-react'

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
  materials: { id: string }[]
  rolls: { id: string }[]
}

interface Pagination {
  page: number
  limit: number
  total: number
  totalPages: number
}

interface WorkOrdersResponse {
  data: WorkOrder[]
  pagination: Pagination
}

export default function WorkOrdersPage() {
  const [workOrders, setWorkOrders] = useState<WorkOrder[]>([])
  const [pagination, setPagination] = useState<Pagination>({
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 0,
  })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Filters
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [priorityFilter, setPriorityFilter] = useState('')
  const [machineFilter, setMachineFilter] = useState('')
  const [sortBy, setSortBy] = useState('dueDate')
  const [sortOrder, setSortOrder] = useState('asc')

  const fetchWorkOrders = async () => {
    setLoading(true)
    setError(null)
    try {
      const params = new URLSearchParams({
        page: pagination.page.toString(),
        limit: pagination.limit.toString(),
        sortBy,
        sortOrder,
      })
      if (search) params.set('search', search)
      if (statusFilter) params.set('status', statusFilter)
      if (priorityFilter) params.set('priority', priorityFilter)
      if (machineFilter) params.set('machine', machineFilter)

      const res = await fetch(`/api/work-orders?${params}`)
      if (!res.ok) throw new Error('Erro ao buscar ordens')
      const data: WorkOrdersResponse = await res.json()
      setWorkOrders(data.data)
      setPagination(data.pagination)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro desconhecido')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchWorkOrders()
  }, [pagination.page, search, statusFilter, priorityFilter, machineFilter, sortBy, sortOrder])

  const handleSort = (column: string) => {
    if (sortBy === column) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')
    } else {
      setSortBy(column)
      setSortOrder('asc')
    }
  }

  const SortIcon = ({ column }: { column: string }) => {
    if (sortBy !== column) return (
      <svg className="h-4 w-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16l4-4m0 0l4-4m-4 4h18" />
      </svg>
    )
    return sortOrder === 'asc' ? (
      <svg className="h-4 w-4 text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" />
      </svg>
    ) : (
      <svg className="h-4 w-4 text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
      </svg>
    )
  }

  const statusOptions = [
    { value: '', label: 'Todos' },
    { value: 'PENDING', label: 'Pendente' },
    { value: 'IN_PROGRESS', label: 'Em Andamento' },
    { value: 'DONE', label: 'Concluído' },
    { value: 'CANCELLED', label: 'Cancelado' },
  ]

  const priorityOptions = [
    { value: '', label: 'Todas' },
    { value: 'HIGH', label: 'Elevada' },
    { value: 'MEDIUM', label: 'Média' },
    { value: 'LOW', label: 'Baixa' },
  ]

  const machineOptions = [
    { value: '', label: 'Todas' },
    { value: 'P20000', label: 'P20000' },
    { value: 'MACHINE_9900', label: '9900' },
    { value: 'MACHINE_80600', label: '80600' },
    { value: 'SUMMA', label: 'SUMMA' },
    { value: 'IECHO', label: 'IECHO' },
    { value: 'OTHER', label: 'Outro' },
  ]

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Ordens de Trabalho</h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">
            {pagination.total} ordens encontradas
          </p>
        </div>
        <Link href="/work-orders/new">
          <Button><Plus className="h-4 w-4 mr-2" /> Nova Ordem</Button>
        </Link>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
              <Input
                placeholder="Pesquisar por nº, cliente, descrição..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-10"
              />
            </div>
            <Select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              options={statusOptions}
              placeholder="Status"
              className="w-full sm:w-40"
            />
            <Select
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value)}
              options={priorityOptions}
              placeholder="Prioridade"
              className="w-full sm:w-40"
            />
            <Select
              value={machineFilter}
              onChange={(e) => setMachineFilter(e.target.value)}
              options={machineOptions}
              placeholder="Máquina"
              className="w-full sm:w-40"
            />
          </div>
        </CardContent>
      </Card>

      {/* Table */}
      <Card>
        <CardContent className="p-0">
          {loading ? (
            <div className="p-8 text-center">
              <Loader2 className="h-8 w-8 animate-spin text-primary mx-auto mb-2" />
              <p className="text-gray-600 dark:text-gray-400">A carregar...</p>
            </div>
          ) : workOrders.length === 0 ? (
            <div className="p-8 text-center">
              <FileText className="h-12 w-12 text-gray-300 dark:text-gray-600 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-1">Nenhuma ordem encontrada</h3>
              <p className="text-gray-600 dark:text-gray-400">Tente ajustar os filtros ou crie uma nova ordem</p>
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="cursor-pointer" onClick={() => handleSort('workOrderNumber')}>
                        <div className="flex items-center gap-1">Ficha <SortIcon column="workOrderNumber" /></div>
                      </TableHead>
                      <TableHead className="cursor-pointer" onClick={() => handleSort('client')}>
                        <div className="flex items-center gap-1">Cliente <SortIcon column="client" /></div>
                      </TableHead>
                      <TableHead className="cursor-pointer" onClick={() => handleSort('machines')}>
                        <div className="flex items-center gap-1">Máquinas <SortIcon column="machines" /></div>
                      </TableHead>
                      <TableHead className="cursor-pointer" onClick={() => handleSort('dueDate')}>
                        <div className="flex items-center gap-1">Entrega <SortIcon column="dueDate" /></div>
                      </TableHead>
                      <TableHead>Prioridade</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="cursor-pointer" onClick={() => handleSort('createdAt')}>
                        <div className="flex items-center gap-1">Criada <SortIcon column="createdAt" /></div>
                      </TableHead>
                      <TableHead className="w-[80px]">Ações</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {workOrders.map((order) => (
                      <TableRow key={order.id}>
                        <TableCell>
                          <Link href={`/work-orders/${order.id}`} className="font-mono font-medium text-primary hover:underline">
                            {order.workOrderNumber}
                          </Link>
                        </TableCell>
                        <TableCell className="max-w-[200px] truncate">{order.client}</TableCell>
                        <TableCell>
                          <div className="flex flex-wrap gap-1">
                            {(order.machines && order.machines.length > 0 ? order.machines : []).map((machine, index) => (
                              <Badge key={index} variant="outline" className="text-xs">
                                {getMachineLabel(machine)}
                              </Badge>
                            ))}
                          </div>
                        </TableCell>
                        <TableCell>
                          <span className={new Date(order.dueDate) < new Date() && order.status !== 'DONE' ? 'text-red-600 font-medium' : ''}>
                            {formatDate(order.dueDate)}
                          </span>
                        </TableCell>
                        <TableCell>
                          <Badge
                            variant={order.priority === 'HIGH' ? 'destructive' : order.priority === 'MEDIUM' ? 'warning' : 'success'}
                          >
                            {order.priority === 'HIGH' ? 'Elevada' : order.priority === 'MEDIUM' ? 'Média' : 'Baixa'}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <Badge
                            variant={order.status === 'DONE' ? 'success' : order.status === 'IN_PROGRESS' ? 'info' : order.status === 'CANCELLED' ? 'destructive' : 'secondary'}
                          >
                            {order.status === 'DONE' ? 'Concluído' : order.status === 'IN_PROGRESS' ? 'Em Andamento' : order.status === 'CANCELLED' ? 'Cancelado' : 'Pendente'}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-gray-500 dark:text-gray-400 text-sm">
                          {formatDate(order.createdAt)}
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1">
                            <Link href={`/work-orders/${order.id}`} className="p-1.5 rounded hover:bg-gray-100 dark:hover:bg-gray-800" title="Ver detalhes">
                              <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" /></svg>
                            </Link>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              {/* Pagination */}
              {pagination.totalPages > 1 && (
                <div className="flex items-center justify-between px-4 py-3 border-t">
                  <div className="text-sm text-gray-600 dark:text-gray-400">
                    Página {pagination.page} de {pagination.totalPages} ({pagination.total} total)
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={pagination.page === 1}
                      onClick={() => setPagination(p => ({ ...p, page: p.page - 1 }))}
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={pagination.page === pagination.totalPages}
                      onClick={() => setPagination(p => ({ ...p, page: p.page + 1 }))}
                    >
                      <ChevronRight className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              )}
            </>
          )}
        </CardContent>
      </Card>
    </div>
  )
}