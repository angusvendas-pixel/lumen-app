import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { formatDate } from '@/lib/utils'

export async function GET() {
  try {
    const now = new Date()

    const [
      totalOrders,
      pendingOrders,
      inProgressOrders,
      doneOrders,
      overdueOrders,
      ordersByPriority,
      ordersByMachine,
      ordersByClient,
      recentOrders,
      materialsLowStock,
      totalMaterials,
      totalRolls,
      activeRolls,
    ] = await Promise.all([
      prisma.workOrder.count(),
      prisma.workOrder.count({ where: { status: 'PENDING' } }),
      prisma.workOrder.count({ where: { status: 'IN_PROGRESS' } }),
      prisma.workOrder.count({ where: { status: 'DONE' } }),
      prisma.workOrder.count({
        where: {
          dueDate: { lt: now },
          status: { in: ['PENDING', 'IN_PROGRESS'] },
        },
      }),
      prisma.workOrder.groupBy({
        by: ['priority'],
        _count: { priority: true },
      }),
      // Group by machine - machines is now a JSON array string, so we fetch and process in JS
      prisma.workOrder.findMany({
        select: { machines: true },
      }),
      prisma.workOrder.groupBy({
        by: ['client'],
        _count: { client: true },
        orderBy: { _count: { client: 'desc' } },
        take: 10,
      }),
      prisma.workOrder.findMany({
        take: 5,
        orderBy: { createdAt: 'desc' },
        include: {
          materials: true,
          rolls: true,
        },
      }),
      prisma.stockMaterial.findMany({
        where: {
          totalMeters: { gt: 0 },
        },
        take: 50,
      }),
      prisma.material.count(),
      prisma.roll.count(),
      prisma.roll.count({ where: { status: 'ACTIVE' } }),
    ])

    // Calculate material stats from StockMaterial
    const stockMaterials = await prisma.stockMaterial.findMany({
      where: { totalMeters: { gt: 0 } },
      select: { id: true, name: true, type: true, totalMeters: true, usedMeters: true, remainingMeters: true, minStock: true },
    })

    const totalMaterialMeters = stockMaterials.reduce((sum: number, m: { totalMeters: number }) => sum + m.totalMeters, 0)
    const totalUsedMeters = stockMaterials.reduce((sum: number, m: { usedMeters: number }) => sum + m.usedMeters, 0)
    const totalRemainingMeters = stockMaterials.reduce((sum: number, m: { remainingMeters: number }) => sum + m.remainingMeters, 0)
    const avgUsagePercentage = totalMaterialMeters > 0 ? (totalUsedMeters / totalMaterialMeters) * 100 : 0

    // Low stock materials (remainingMeters <= minStock per material)
    const lowStockCount = stockMaterials.filter(
      (m: { totalMeters: number; remainingMeters: number; minStock: number }) => m.totalMeters > 0 && m.remainingMeters <= m.minStock
    ).length

    return NextResponse.json({
      overview: {
        totalOrders,
        pendingOrders,
        inProgressOrders,
        doneOrders,
        overdueOrders,
        completionRate: totalOrders > 0 ? ((doneOrders / totalOrders) * 100).toFixed(1) : 0,
      },
      materials: {
        total: totalMaterials,
        totalMeters: totalMaterialMeters,
        usedMeters: totalUsedMeters,
        remainingMeters: totalRemainingMeters,
        avgUsagePercentage: avgUsagePercentage.toFixed(1),
        lowStockCount,
      },
      rolls: {
        total: totalRolls,
        active: activeRolls,
        finished: totalRolls - activeRolls,
      },
      byPriority: ordersByPriority.map((p: { priority: string; _count: { priority: number } }) => ({
        priority: p.priority,
        count: p._count.priority,
      })),
      byMachine: (() => {
        const machineCounts: Record<string, number> = {}
        ordersByMachine.forEach((o: { machines: string | null }) => {
          if (o.machines) {
            try {
              const machines = JSON.parse(o.machines)
              if (Array.isArray(machines)) {
                machines.forEach((m: string) => {
                  machineCounts[m] = (machineCounts[m] || 0) + 1
                })
              }
            } catch {
              // Fallback for old data format (single machine string)
              machineCounts[o.machines] = (machineCounts[o.machines] || 0) + 1
            }
          }
        })
        return Object.entries(machineCounts).map(([machine, count]) => ({ machine, count }))
      })(),
      topClients: ordersByClient.map((c: { client: string; _count: { client: number } }) => ({
        client: c.client,
        count: c._count.client,
      })),
      recentOrders: recentOrders.map((o: { id: string; workOrderNumber: string; client: string; dueDate: Date; status: string; priority: string; materials: unknown[]; rolls: unknown[] }) => ({
        id: o.id,
        workOrderNumber: o.workOrderNumber,
        client: o.client,
        dueDate: formatDate(o.dueDate),
        status: o.status,
        priority: o.priority,
        materialsCount: o.materials.length,
        rollsCount: o.rolls.length,
      })),
      lowStockMaterials: stockMaterials
        .filter((m: { totalMeters: number; remainingMeters: number; minStock: number }) => m.totalMeters > 0 && m.remainingMeters <= m.minStock)
        .slice(0, 10)
        .map((m: { id: string; name: string; type: string; totalMeters: number; usedMeters: number; remainingMeters: number; minStock: number }) => ({
          id: m.id,
          name: m.name,
          type: m.type,
          totalMeters: m.totalMeters,
          usedMeters: m.usedMeters,
          remainingMeters: m.remainingMeters,
          usagePercentage: m.totalMeters > 0 ? ((m.usedMeters / m.totalMeters) * 100).toFixed(1) : 0,
          minStock: m.minStock,
          workOrder: { workOrderNumber: 'Stock', client: 'Inventário' },
        })),
    })
  } catch (error) {
    console.error('GET /api/dashboard/stats error:', error)
    return NextResponse.json(
      { error: 'Erro ao buscar estatísticas do dashboard' },
      { status: 500 }
    )
  }
}