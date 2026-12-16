'use client'

import { useEffect, useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { formatDate, getPriorityColor, getStatusColor, getMachineLabel } from '@/lib/utils'
import {
  FileText,
  AlertTriangle,
  Package,
  RotateCcw,
  TrendingUp,
  Clock,
  Users,
  Loader2,
  BarChart3,
} from 'lucide-react'

interface DashboardStats {
  overview: {
    totalOrders: number
    pendingOrders: number
    inProgressOrders: number
    doneOrders: number
    overdueOrders: number
    completionRate: string
  }
  materials: {
    total: number
    totalMeters: number
    usedMeters: number
    remainingMeters: number
    avgUsagePercentage: string
    lowStockCount: number
  }
  rolls: {
    total: number
    active: number
    finished: number
  }
  byPriority: { priority: string; count: number }[]
  byMachine: { machine: string; count: number }[]
  topClients: { client: string; count: number }[]
  recentOrders: {
    id: string
    workOrderNumber: string
    client: string
    dueDate: string
    status: string
    priority: string
    materialsCount: number
    rollsCount: number
  }[]
  lowStockMaterials: {
    id: string
    name: string
    type: string
    totalMeters: number
    usedMeters: number
    remainingMeters: number
    usagePercentage: string
    minStock?: number
    workOrder: { workOrderNumber: string; client: string }
  }[]
}

export default function DashboardStatsPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    async function fetchStats() {
      try {
        const res = await fetch('/api/dashboard/stats')
        if (!res.ok) throw new Error('Erro ao carregar estatísticas')
        const data = await res.json()
        setStats(data)
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Erro desconhecido')
      } finally {
        setLoading(false)
      }
    }
    fetchStats()
  }, [])

  if (loading) {
    return (
      <div className="space-y-6" role="status" aria-label="A carregar estatísticas">
        {[1, 2, 3, 4].map((i) => (
          <Card key={i} className="animate-pulse">
            <CardContent className="h-20" />
          </Card>
        ))}
      </div>
    )
  }

  if (error) {
    return (
      <div className="text-center py-12">
        <AlertTriangle className="h-12 w-12 text-red-500 mx-auto mb-4" />
        <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">Erro ao carregar estatísticas</h2>
        <p className="text-gray-600 dark:text-gray-400 mb-4">{error}</p>
        <button onClick={() => window.location.reload()} className="px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90">Tentar novamente</button>
      </div>
    )
  }

  const statsCards = [
    {
      title: 'Total de Ordens',
      value: stats?.overview.totalOrders ?? 0,
      icon: FileText,
      color: 'text-blue-600 bg-blue-100 dark:bg-blue-900/30',
      href: '/work-orders',
    },
    {
      title: 'Em Atraso',
      value: stats?.overview.overdueOrders ?? 0,
      icon: AlertTriangle,
      color: 'text-red-600 bg-red-100 dark:bg-red-900/30',
      href: '/work-orders?status=PENDING&status=IN_PROGRESS',
      alert: true,
    },
    {
      title: 'Em Andamento',
      value: stats?.overview.inProgressOrders ?? 0,
      icon: Clock,
      color: 'text-yellow-600 bg-yellow-100 dark:bg-yellow-900/30',
      href: '/work-orders?status=IN_PROGRESS',
    },
    {
      title: 'Concluídas',
      value: stats?.overview.doneOrders ?? 0,
      icon: TrendingUp,
      color: 'text-green-600 bg-green-100 dark:bg-green-900/30',
      href: '/work-orders?status=DONE',
    },
    {
      title: 'Materiais (m)',
      value: stats?.materials.totalMeters.toFixed(1) ?? '0',
      icon: Package,
      color: 'text-purple-600 bg-purple-100 dark:bg-purple-900/30',
      href: '/materials',
    },
    {
      title: 'Rolos Ativos',
      value: stats?.rolls.active ?? 0,
      icon: RotateCcw,
      color: 'text-orange-600 bg-orange-100 dark:bg-orange-900/30',
      href: '/rolls',
    },
  ]

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Estatísticas</h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">
            Análise detalhada de ordens, materiais e performance
          </p>
        </div>
        <div className="flex gap-2">
          <a href="/work-orders/new">
            <Button><FileText className="h-4 w-4 mr-2" /> Nova Ordem</Button>
          </a>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        {statsCards.map((stat) => (
          <a key={stat.title} href={stat.href} className="no-underline">
            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-600 dark:text-gray-400">{stat.title}</p>
                    <p className="text-3xl font-bold text-gray-900 dark:text-white mt-1">{stat.value}</p>
                  </div>
                  <div className={stat.color + ' p-3 rounded-lg'}>
                    <stat.icon className="h-6 w-6" />
                  </div>
                </div>
                {stat.alert && (
                  <Badge variant="destructive" className="mt-2">Atenção necessária</Badge>
                )}
              </CardContent>
            </Card>
          </a>
        ))}
      </div>

      {/* Charts/Details Grid */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Recent Orders */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Ordens Recentes</CardTitle>
            <a href="/work-orders" className="text-sm text-primary hover:underline">Ver todas</a>
          </CardHeader>
          <CardContent>
            {stats?.recentOrders.length === 0 ? (
              <p className="text-gray-500 dark:text-gray-400 text-center py-8">Nenhuma ordem de trabalho encontrada</p>
            ) : (
              <div className="space-y-3">
                {stats?.recentOrders.slice(0, 10).map((order) => (
                  <a key={order.id} href={`/work-orders/${order.id}`} className="block no-underline">
                    <div className="flex items-center justify-between p-3 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-medium text-gray-900 dark:text-white truncate">{order.workOrderNumber}</span>
                          <Badge variant={order.priority === 'HIGH' ? 'destructive' : order.priority === 'MEDIUM' ? 'warning' : 'success'}>
                            {order.priority}
                          </Badge>
                          <Badge variant={order.status === 'DONE' ? 'success' : order.status === 'IN_PROGRESS' ? 'info' : 'secondary'}>
                            {order.status}
                          </Badge>
                        </div>
                        <p className="text-sm text-gray-600 dark:text-gray-400 truncate">{order.client}</p>
                      </div>
                      <div className="text-right text-sm text-gray-500 dark:text-gray-400">
                        <p>{formatDate(order.dueDate)}</p>
                        <p>{order.materialsCount} mat. · {order.rollsCount} rolos</p>
                      </div>
                    </div>
                  </a>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Low Stock Materials */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Materiais com Stock Baixo</CardTitle>
            <a href="/materials?lowStock=true" className="text-sm text-primary hover:underline">Ver todos</a>
          </CardHeader>
          <CardContent>
            {stats?.lowStockMaterials.length === 0 ? (
              <p className="text-gray-500 dark:text-gray-400 text-center py-8">Todos os materiais têm stock suficiente</p>
            ) : (
              <div className="space-y-3">
                {stats?.lowStockMaterials.slice(0, 10).map((material) => (
                  <div key={material.id} className="flex items-center justify-between p-3 rounded-lg bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800">
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-gray-900 dark:text-white truncate">{material.name}</p>
                      <p className="text-sm text-gray-600 dark:text-gray-400 flex items-center gap-2">
                        <span className="px-2 py-0.5 rounded text-xs bg-gray-200 dark:bg-gray-700">{material.type}</span>
                        <span>{material.workOrder.workOrderNumber} · {material.workOrder.client}</span>
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-medium text-red-600 dark:text-red-400">{material.usagePercentage}% usado</p>
                      <p className="text-sm text-gray-600 dark:text-gray-400">
                        {material.remainingMeters.toFixed(1)} / {material.totalMeters.toFixed(1)} m
                      </p>
                      {material.minStock !== undefined && (
                        <p className="text-xs text-yellow-600 dark:text-yellow-400 mt-1">
                          Mín: {material.minStock} m
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Priority & Machine Distribution */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle>Por Prioridade</CardTitle></CardHeader>
          <CardContent>
            <div className="space-y-3">
              {stats?.byPriority.map((p) => (
                <div key={p.priority} className="flex items-center justify-between">
                  <Badge variant={p.priority === 'HIGH' ? 'destructive' : p.priority === 'MEDIUM' ? 'warning' : 'success'}>
                    {p.priority}
                  </Badge>
                  <span className="font-medium">{p.count}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Por Máquina</CardTitle></CardHeader>
          <CardContent>
            <div className="space-y-3">
              {stats?.byMachine.map((m) => (
                <div key={m.machine} className="flex items-center justify-between">
                  <span className="font-medium">{getMachineLabel(m.machine)}</span>
                  <span className="font-medium">{m.count}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Top Clients */}
      <Card>
        <CardHeader><CardTitle>Top Clientes</CardTitle></CardHeader>
        <CardContent>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {stats?.topClients.slice(0, 10).map((client, index) => (
              <div key={client.client} className="p-3 rounded-lg bg-gray-50 dark:bg-gray-800">
                <p className="text-sm font-medium text-gray-900 dark:text-white truncate">{index + 1}. {client.client}</p>
                <p className="text-2xl font-bold text-primary">{client.count}</p>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Materials & Rolls Summary */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle>Resumo Materiais</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            <div className="flex justify-between"><span>Total Materiais</span><span className="font-medium">{stats?.materials.total}</span></div>
            <div className="flex justify-between"><span>Total Metros</span><span className="font-medium">{stats?.materials.totalMeters.toFixed(1)} m</span></div>
            <div className="flex justify-between"><span>Metros Usados</span><span className="font-medium text-yellow-600">{stats?.materials.usedMeters.toFixed(1)} m</span></div>
            <div className="flex justify-between"><span>Metros Restantes</span><span className="font-medium text-green-600">{stats?.materials.remainingMeters.toFixed(1)} m</span></div>
            <div className="flex justify-between"><span>% Uso Médio</span><span className="font-medium">{stats?.materials.avgUsagePercentage}%</span></div>
            <div className="flex justify-between"><span>Stock Baixo</span><span className="font-medium text-red-600">{stats?.materials.lowStockCount}</span></div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Resumo Rolos</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            <div className="flex justify-between"><span>Total Rolos</span><span className="font-medium">{stats?.rolls.total}</span></div>
            <div className="flex justify-between"><span>Ativos</span><span className="font-medium text-blue-600">{stats?.rolls.active}</span></div>
            <div className="flex justify-between"><span>Finalizados</span><span className="font-medium text-green-600">{stats?.rolls.finished}</span></div>
            <div className="flex justify-between pt-4 border-t">
              <span>Taxa de Conclusão</span>
              <span className="font-bold text-primary">{stats?.overview.completionRate}%</span>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}