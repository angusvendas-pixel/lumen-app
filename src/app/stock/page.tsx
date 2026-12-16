'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Select } from '@/components/ui/Select'
import { Badge } from '@/components/ui/Badge'
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/Table'
import { formatDate } from '@/lib/utils'
import Link from 'next/link'
import {
  Package,
  Search,
  Filter,
  ChevronLeft,
  ChevronRight,
  Plus,
  AlertTriangle,
  Loader2,
  Eye,
  Edit,
  Trash2,
  AlertCircle,
} from 'lucide-react'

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
  location: string | null
  minStock: number
  finishes: string | null
  notes: string | null
  isActive: boolean
  createdAt: string
}

interface Pagination {
  page: number
  limit: number
  total: number
  totalPages: number
}

interface StockResponse {
  data: (StockMaterial & { usagePercentage: number; isLowStock: boolean })[]
  pagination: Pagination
}

export default function StockPage() {
  const [stockMaterials, setStockMaterials] = useState<StockResponse['data']>([])
  const [pagination, setPagination] = useState<Pagination>({
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 0,
  })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [search, setSearch] = useState('')
  const [typeFilter, setTypeFilter] = useState('')
  const [isActiveFilter, setIsActiveFilter] = useState<string>('')
  const [lowStockFilter, setLowStockFilter] = useState(false)

  // Click-to-edit state
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editValue, setEditValue] = useState('')

  const fetchStock = async () => {
    setLoading(true)
    setError(null)
    try {
      const params = new URLSearchParams({
        page: pagination.page.toString(),
        limit: pagination.limit.toString(),
      })
      if (search) params.set('search', search)
      if (typeFilter) params.set('type', typeFilter)
      if (isActiveFilter) params.set('isActive', isActiveFilter)
      if (lowStockFilter) params.set('lowStock', 'true')

      const res = await fetch(`/api/stock?${params}`)
      if (!res.ok) throw new Error('Erro ao buscar estoque')
      const data: StockResponse = await res.json()
      setStockMaterials(data.data)
      setPagination(data.pagination)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro desconhecido')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchStock()
  }, [pagination.page, search, typeFilter, isActiveFilter, lowStockFilter])

  const typeOptions = [
    { value: '', label: 'Todos' },
    { value: 'PAPER', label: 'Papel' },
    { value: 'VINYL', label: 'Vinil' },
    { value: 'CANVAS', label: 'Canvas' },
    { value: 'BACKLIT', label: 'Backlit' },
    { value: 'FABRIC', label: 'Tecido' },
    { value: 'OTHER', label: 'Outro' },
  ]

  const activeOptions = [
    { value: '', label: 'Todos' },
    { value: 'true', label: 'Ativos' },
    { value: 'false', label: 'Inativos' },
  ]

  const getUsagePercentage = (total: number, used: number) => {
    return total > 0 ? ((used / total) * 100).toFixed(1) : '0'
  }

  const getStockStatus = (remaining: number, total: number, minStock: number = 3) => {
    if (total === 0) return { label: 'N/A', variant: 'secondary' as const }
    if (remaining <= 0) return { label: 'ESGOTADO', variant: 'destructive' as const }
    if (remaining <= minStock) return { label: 'CRÍTICO', variant: 'destructive' as const }
    const percentage = (remaining / total) * 100
    if (percentage <= 15) return { label: 'BAIXO', variant: 'warning' as const }
    if (percentage <= 30) return { label: 'MÉDIO', variant: 'info' as const }
    return { label: 'OK', variant: 'success' as const }
  }

  const handleEditClick = (material: StockResponse['data'][0]) => {
    setEditingId(material.id)
    setEditValue(material.usedMeters.toString())
  }

  const handleSave = async (material: StockResponse['data'][0]) => {
    const newUsed = parseFloat(editValue)
    if (isNaN(newUsed) || newUsed < 0 || newUsed > material.totalMeters) {
      alert('Valor inválido. Deve ser entre 0 e ' + material.totalMeters.toFixed(2))
      return
    }

    try {
      const res = await fetch(`/api/stock/${material.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ usedMeters: newUsed }),
      })
      if (!res.ok) throw new Error('Erro ao atualizar')

      // Update local state
      setStockMaterials(prev => prev.map(m =>
        m.id === material.id
          ? { ...m, usedMeters: newUsed, remainingMeters: material.totalMeters - newUsed }
          : m
      ))
      setEditingId(null)
      setEditValue('')
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Erro ao salvar')
    }
  }

  const handleCancel = () => {
    setEditingId(null)
    setEditValue('')
  }

  const handleKeyDown = (e: React.KeyboardEvent, material: StockResponse['data'][0]) => {
    if (e.key === 'Enter') handleSave(material)
    if (e.key === 'Escape') handleCancel()
  }

  const handleDelete = async (material: StockResponse['data'][0]) => {
    if (!confirm(`Tem a certeza que deseja eliminar "${material.name}"?`)) return

    try {
      const res = await fetch(`/api/stock/${material.id}`, {
        method: 'DELETE',
      })
      if (!res.ok) throw new Error('Erro ao eliminar')

      setStockMaterials(prev => prev.filter(m => m.id !== material.id))
      setPagination(p => ({ ...p, total: p.total - 1 }))
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Erro ao eliminar')
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Gestão de Stock</h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">
            {pagination.total} materiais em estoque
          </p>
        </div>
        <Link href="/stock/new">
          <Button><Plus className="h-4 w-4 mr-2" /> Novo Material em Stock</Button>
        </Link>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
              <Input
                placeholder="Pesquisar por nome, fornecedor..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-10"
              />
            </div>
            <Select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              options={typeOptions}
              placeholder="Tipo"
              className="w-full sm:w-40"
            />
            <Select
              value={isActiveFilter}
              onChange={(e) => setIsActiveFilter(e.target.value)}
              options={activeOptions}
              placeholder="Status"
              className="w-full sm:w-40"
            />
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={lowStockFilter}
                onChange={(e) => setLowStockFilter(e.target.checked)}
                className="rounded border-gray-300 text-primary focus:ring-primary"
              />
              <span className="text-sm text-gray-700 dark:text-gray-300">Só stock baixo</span>
            </label>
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
          ) : stockMaterials.length === 0 ? (
            <div className="p-8 text-center">
              <Package className="h-12 w-12 text-gray-300 dark:text-gray-600 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-1">Nenhum material em stock</h3>
              <p className="text-gray-600 dark:text-gray-400">Adicione materiais ao stock para começar</p>
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Material</TableHead>
                      <TableHead>Tipo</TableHead>
                      <TableHead>Acabamentos</TableHead>
                      <TableHead>Largura (m)</TableHead>
                      <TableHead>Comprimento (m)</TableHead>
                      <TableHead>Total</TableHead>
                      <TableHead>Usado</TableHead>
                      <TableHead>Restante</TableHead>
                      <TableHead>% Uso</TableHead>
                      <TableHead>Stock Mín.</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="w-[60px]">Ações</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {stockMaterials.map((material) => {
                      const usage = getUsagePercentage(material.totalMeters, material.usedMeters)
                      const stock = getStockStatus(material.remainingMeters, material.totalMeters, material.minStock)
                      return (
                        <TableRow key={material.id} className={!material.isActive ? 'opacity-50' : ''}>
                          <TableCell>
                            <div>
                              <p className="font-medium">{material.name}</p>
                              {material.supplier && (
                                <p className="text-xs text-gray-500 dark:text-gray-400">{material.supplier}</p>
                              )}
                              {material.location && (
                                <p className="text-xs text-gray-500 dark:text-gray-400">
                                  📍 {material.location}
                                </p>
                              )}
                            </div>
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline" className="text-xs">{material.type}</Badge>
                          </TableCell>
                          <TableCell>
                            {material.finishes ? (
                              <span className="text-sm">{material.finishes}</span>
                            ) : (
                              <span className="text-gray-400 text-sm">—</span>
                            )}
                          </TableCell>
                          <TableCell>{material.widthMeters.toFixed(3)}</TableCell>
                          <TableCell>{material.lengthMeters.toFixed(1)}</TableCell>
                          <TableCell>{material.totalMeters.toFixed(2)} m</TableCell>
                          <TableCell>
                            {editingId === material.id ? (
                              <input
                                type="number"
                                step="0.01"
                                min="0"
                                max={material.totalMeters}
                                value={editValue}
                                onChange={(e) => setEditValue(e.target.value)}
                                onKeyDown={(e) => handleKeyDown(e, material)}
                                onBlur={() => handleSave(material)}
                                autoFocus
                                className="w-24 px-2 py-1 text-sm border border-primary rounded bg-white dark:bg-gray-800 text-yellow-600 font-medium text-right"
                              />
                            ) : (
                              <span
                                className="text-yellow-600 font-medium cursor-pointer hover:underline"
                                onClick={() => handleEditClick(material)}
                                title="Clique para editar"
                              >
                                {material.usedMeters.toFixed(2)} m
                              </span>
                            )}
                          </TableCell>
                          <TableCell className="text-green-600 font-medium">{material.remainingMeters.toFixed(2)} m</TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2 w-32">
                              <div className="flex-1 h-2 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
                                <div
                                  className={`h-full rounded-full transition-all ${
                                    parseFloat(usage) > 90 ? 'bg-red-500' :
                                    parseFloat(usage) > 70 ? 'bg-yellow-500' : 'bg-primary'
                                  }`}
                                  style={{ width: `${usage}%` }}
                                />
                              </div>
                              <span className="text-sm font-medium w-16 text-right">{usage}%</span>
                            </div>
                          </TableCell>
                          <TableCell className="font-mono text-sm">{material.minStock} m</TableCell>
                          <TableCell>
                            <Badge variant={stock.variant}>{stock.label}</Badge>
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-1">
                              <Link href={`/stock/${material.id}/edit`}>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  className="p-1.5 rounded hover:bg-gray-100 dark:hover:bg-gray-800"
                                  title="Editar"
                                >
                                  <Edit className="h-4 w-4" />
                                </Button>
                              </Link>
                              <Button
                                variant="ghost"
                                size="sm"
                                className="p-1.5 rounded hover:bg-red-50 dark:hover:bg-red-900/20 text-red-600"
                                title="Eliminar"
                                onClick={() => handleDelete(material)}
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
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