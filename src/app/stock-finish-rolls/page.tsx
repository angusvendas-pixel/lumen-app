'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Badge } from '@/components/ui/Badge'
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/Table'
import { Plus, Edit, Trash2, Search, Loader2, AlertTriangle } from 'lucide-react'
import Link from 'next/link'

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

export default function StockFinishRollsPage() {
  const [items, setItems] = useState<StockFinishRoll[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [total, setTotal] = useState(0)
  const [deletingId, setDeletingId] = useState<string | null>(null)

  const limit = 20

  const fetchItems = async () => {
    setLoading(true)
    setError(null)
    try {
      const params = new URLSearchParams({
        page: page.toString(),
        limit: limit.toString(),
        ...(search && { search }),
      })
      const res = await fetch(`/api/stock-finish-rolls?${params}`)
      if (!res.ok) throw new Error('Erro ao buscar')
      const data = await res.json()
      setItems(data.data)
      setTotal(data.pagination.total)
      setTotalPages(data.pagination.totalPages)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro desconhecido')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchItems()
  }, [page, search])

  const handleDelete = async (id: string) => {
    if (!confirm('Tem certeza que deseja excluir este item?')) return
    setDeletingId(id)
    try {
      const res = await fetch(`/api/stock-finish-rolls/${id}`, { method: 'DELETE' })
      if (!res.ok) throw new Error('Erro ao excluir')
      fetchItems()
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Erro ao excluir')
    } finally {
      setDeletingId(null)
    }
  }

  const isLowStock = (item: StockFinishRoll) => item.quantity <= item.minStock && item.quantity > 0
  const isOutOfStock = (item: StockFinishRoll) => item.quantity === 0

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Stock Acabamento - Rolos</h1>
          <p className="text-gray-600 dark:text-gray-400">Gestão de stock de rolos de acabamento (PVC, Laminação, Verniz, etc.)</p>
        </div>
        <Link href="/stock-finish-rolls/new">
          <Button><Plus className="h-4 w-4 mr-2" /> Novo Rolo</Button>
        </Link>
      </div>

      {/* Search */}
      <Card>
        <CardContent className="py-4">
          <div className="relative max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            <Input
              placeholder="Pesquisar por material ou fornecedor..."
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              className="pl-10"
            />
          </div>
        </CardContent>
      </Card>

      {/* Table */}
      <Card>
        <CardContent className="p-0">
          {loading ? (
            <div className="flex items-center justify-center h-64">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
          ) : error ? (
            <div className="flex items-center justify-center h-64 text-red-500">
              <AlertTriangle className="h-6 w-6 mr-2" /> {error}
            </div>
          ) : items.length === 0 ? (
            <div className="text-center py-12">
              <p className="text-gray-500 dark:text-gray-400 mb-4">Nenhum rolo de acabamento encontrado</p>
              <Link href="/stock-finish-rolls/new">
                <Button variant="outline" size="sm">Criar primeiro item</Button>
              </Link>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="border-b">
                    <TableHead className="w-8">#</TableHead>
                    <TableHead>Material</TableHead>
                    <TableHead className="hidden md:table-cell">Medida (cm)</TableHead>
                    <TableHead className="hidden lg:table-cell">Comprimento (m)</TableHead>
                    <TableHead>Qtd</TableHead>
                    <TableHead className="hidden lg:table-cell">Custo/Rolo</TableHead>
                    <TableHead className="hidden md:table-cell">Fornecedor</TableHead>
                    <TableHead className="hidden md:table-cell">Local</TableHead>
                    <TableHead>Stock</TableHead>
                    <TableHead className="w-32">Ações</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {items.map((item, index) => (
                    <TableRow key={item.id} className={!item.isActive ? 'opacity-50' : ''}>
                      <TableCell className="text-gray-500 dark:text-gray-400">
                        {(page - 1) * limit + index + 1}
                      </TableCell>
                      <TableCell className="font-medium">{item.material}</TableCell>
                      <TableCell className="hidden md:table-cell">{item.widthCm.toFixed(1)} cm</TableCell>
                      <TableCell className="hidden lg:table-cell">{item.lengthMeters.toFixed(2)} m</TableCell>
                      <TableCell className="font-mono font-medium">
                        {item.quantity} {item.unit}
                      </TableCell>
                      <TableCell className="hidden lg:table-cell">
                        {item.costPerRoll ? `€${item.costPerRoll.toFixed(2)}` : '-'}
                      </TableCell>
                      <TableCell className="hidden md:table-cell">{item.supplier || '-'}</TableCell>
                      <TableCell className="hidden md:table-cell">{item.location || '-'}</TableCell>
                      <TableCell>
                        {isOutOfStock(item) ? (
                          <Badge variant="destructive">SEM STOCK</Badge>
                        ) : isLowStock(item) ? (
                          <Badge variant="warning">BAIXO ({item.minStock} min)</Badge>
                        ) : (
                          <Badge variant="success">OK</Badge>
                        )}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1">
                          <Link href={`/stock-finish-rolls/${item.id}/edit`}>
                            <Button variant="ghost" size="icon" title="Editar">
                              <Edit className="h-4 w-4" />
                            </Button>
                          </Link>
                          <Button
                            variant="ghost"
                            size="icon"
                            title="Excluir"
                            className="text-red-600 hover:text-red-700"
                            onClick={() => handleDelete(item.id)}
                            disabled={deletingId === item.id}
                          >
                            {deletingId === item.id ? (
                              <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                              <Trash2 className="h-4 w-4" />
                            )}
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between">
          <p className="text-sm text-gray-600 dark:text-gray-400">
            Página {page} de {totalPages} — {total} itens
          </p>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setPage(p => Math.max(1, p - 1))}
              disabled={page === 1}
            >
              Anterior
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setPage(p => Math.min(totalPages, p + 1))}
              disabled={page === totalPages}
            >
              Próxima
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}