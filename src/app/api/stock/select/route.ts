import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { calculateRemainingMeters } from '@/lib/utils'
import { Prisma } from '@prisma/client'
import { z } from 'zod'

const stockMaterialSelectSchema = z.object({
  isActive: z.coerce.boolean().default(true),
  type: z.enum(['PAPER', 'VINYL', 'CANVAS', 'BACKLIT', 'FABRIC', 'OTHER']).optional(),
})

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const query = stockMaterialSelectSchema.parse(Object.fromEntries(searchParams))

    const where: Prisma.StockMaterialWhereInput = {
      isActive: query.isActive,
    }
    if (query.type) where.type = query.type

    const materials = await prisma.stockMaterial.findMany({
      where,
      select: {
        id: true,
        name: true,
        type: true,
        widthMeters: true,
        lengthMeters: true,
        totalMeters: true,
        usedMeters: true,
        remainingMeters: true,
        unit: true,
        costPerMeter: true,
        supplier: true,
        finishes: true,
        minStock: true,
      },
      orderBy: { name: 'asc' },
    })

    const materialsWithCalculated = materials.map((m) => ({
      ...m,
      remainingMeters: calculateRemainingMeters(m.totalMeters, m.usedMeters),
      usagePercentage: m.totalMeters > 0 ? (m.usedMeters / m.totalMeters) * 100 : 0,
    }))

    return NextResponse.json({ data: materialsWithCalculated })
  } catch (error) {
    console.error('GET /api/stock/select error:', error)
    return NextResponse.json(
      { error: 'Erro ao buscar materiais para seleção' },
      { status: 500 }
    )
  }
}