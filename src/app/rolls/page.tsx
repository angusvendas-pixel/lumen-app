'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Select } from '@/components/ui/Select'
import { Badge } from '@/components/ui/Badge'
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/Table'
import Link from 'next/link'
import { formatDate } from '@/lib/utils'
import {
  RotateCcw,
  Search,
  ChevronLeft,
  ChevronRight,
  Plus,
  Loader2,
  Eye,
  AlertTriangle,
} from 'lucide-react'

interface Roll {
  id: string
  rollNumber: string
  initialMeters: number
  currentMeters: number
  status: string
  location: string | null
  notes: string | null
  materialId: string
  material: { name: string; type: string }
  workOrderId: string
  workOrder: { workOrderNumber: string; client: string }
  createdAt: string
}

interface Pagination {
  page: number
  limit: number
  total: number
  totalPages: number
}

interface RollsResponse {
  data: Roll[]
  pagination: Pagination
}

export default function RollsPage() {
  const [rolls, setRolls] = useState<Roll[]>([])
  const [pagination, setPagination] = useState<Pagination>({
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 0,
  })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')

  const fetchRolls = async () => {
    setLoading(true)
    setError(null)
    try {
      const params = new URLSearchParams({
        page: pagination.page.toString(),
        limit: pagination.limit.toString(),
      })
      if (search) params.set('search', search)
      if (statusFilter) params.set('status', statusFilter)

      const res = await fetch(`/api/rolls?${params}`)
      if (!res.ok) throw new Error('Erro ao buscar rolos')
      const data: RollsResponse = await res.json()
      setRolls(data.data)
      setPagination(data.pagination)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro desconhecido')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchRolls()
  }, [pagination.page, search, statusFilter])

  const statusOptions = [
    { value: '', label: 'Todos' },
    { value: 'ACTIVE', label: 'Ativo' },
    { value: 'FINISHED', label: 'Finalizado' },
    { value: 'ARCHIVED', label: 'Arquivado' },
  ]

  const getUsagePercentage = (initial: number, current: number) => {
    return initial > 0 ? (((initial - current) / initial) * 100).toFixed(1) : '0'
  }

  const getRollStatus = (current: number, initial: number) => {
    if (initial === 0) return { label: 'N/A', variant: 'secondary' as const }
    const percentage = (current / initial) * 100
    if (percentage === 0) return { label: 'VAZIO', variant: 'destructive' as const }
    if (percentage <= 10) return { label: 'CRÍTICO', variant: 'destructive' as const }
    if (percentage <= 25) return { label: 'BAIXO', variant: 'warning' as const }
    return { label: 'OK', variant: 'success' as const }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Rolos</h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">
            {pagination.total} rolos cadastrados
          </p>
        </div>
        <Link href="/rolls/new">
          <Button><Plus className="h-4 w-4 mr-2" /> Novo Rolo</Button>
        </Link>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
              <Input
                placeholder="Pesquisar por nº rolo, localização..."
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
          ) : rolls.length === 0 ? (
            <div className="p-8 text-center">
              <RotateCcw className="h-12 w-12 text-gray-300 dark:text-gray-600 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-1">Nenhum rolo encontrado</h3>
              <p className="text-gray-600 dark:text-gray-400">Tente ajustar os filtros ou adicione um novo rolo</p>
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Nº Rolo</TableHead>
                      <TableHead>Material</TableHead>
                      <TableHead>Ordem de Trabalho</TableHead>
                      <TableHead>Inicial</TableHead>
                      <TableHead>Atual</TableHead>
                      <TableHead>Usado</TableHead>
                      <TableHead>% Uso</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Localização</TableHead>
                      <TableHead className="w-[60px]">Ações</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {rolls.map((roll) => {
                      const usage = getUsagePercentage(roll.initialMeters, roll.currentMeters)
                      const status = getRollStatus(roll.currentMeters, roll.initialMeters)
                      return (
                        <TableRow key={roll.id} className={roll.currentMeters === 0 ? 'bg-red-50 dark:bg-red-900/20' : ''}>
                          <TableCell>
                            <span className="font-mono font-medium">{roll.rollNumber}</span>
                          </TableCell>
                          <TableCell>
                            <div>
                              <p className="font-medium">{roll.material.name}</p>
                              <Badge variant="outline" className="text-xs">{roll.material.type}</Badge>
                            </div>
                          </TableCell>
                          <TableCell>
                            <Link href={`/work-orders/${roll.workOrderId}`} className="text-primary hover:underline">
                              {roll.workOrder.workOrderNumber}
                            </Link>
                            <p className="text-xs text-gray-500 dark:text-gray-400">{roll.workOrder.client}</p>
                          </TableCell>
                          <TableCell>{roll.initialMeters.toFixed(2)} m</TableCell>
                          <TableCell className="font-medium">{roll.currentMeters.toFixed(2)} m</TableCell>
                          <TableCell className="text-yellow-600 font-medium">
                            {(roll.initialMeters - roll.currentMeters).toFixed(2)} m
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2 w-32">
                              <div className="flex-1 h-2 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
                                <div
                                  className={`h-full rounded-full transition-all ${
                                    parseFloat(usage) > 90 ? 'bg-red-500' : parseFloat(usage) > 70 ? 'bg-yellow-500' : 'bg-blue-600'
                                  }`}
                                  style={{ width: `${usage}%` }}
                                />
                              </div>
                              <span className="text-sm font-medium w-16 text-right">{usage}%</span>
                            </div>
                          </TableCell>
                          <TableCell>
                            <Badge variant={status.variant}>{status.label}</Badge>
                          </TableCell>
                          <TableCell>{roll.location || <span className="text-gray-400">—</span>}</TableCell>
                          <TableCell>
                            <div className="flex items-center gap-1">
                              <Link href={`/work-orders/${roll.workOrderId}`} className="p-1.5 rounded hover:bg-gray-100 dark:hover:bg-gray-800" title="Ver ordem">
                                <Eye className="h-4 w-4" />
                              </Link>
                            </div>
                          </TableCell>
                        </TableRow>
                      )
                    })}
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