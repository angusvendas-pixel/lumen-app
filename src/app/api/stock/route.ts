import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { stockMaterialCreateSchema, stockMaterialQuerySchema } from '@/lib/validations'
import { calculateRemainingMeters, calculateTotalMeters } from '@/lib/utils'
import { Prisma } from '@prisma/client'
import { z } from 'zod'

// Simple schema for stock material selection (for work order material linking)
const stockMaterialSelectSchema = z.object({
  isActive: z.coerce.boolean().default(true),
  type: z.enum(['PAPER', 'VINYL', 'CANVAS', 'BACKLIT', 'FABRIC', 'OTHER']).optional(),
})

const copyFromWorkOrderSchema = z.object({
  materialIds: z.array(z.string().cuid()).min(1, 'Pelo menos um material deve ser selecionado'),
  defaultLocation: z.string().max(200).optional(),
  defaultMinStock: z.number().min(0).default(10),
})

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const query = stockMaterialQuerySchema.parse(Object.fromEntries(searchParams))

    const where: Prisma.StockMaterialWhereInput = {}

    if (query.search) {
      const searchTerm = query.search.toLowerCase()
      where.OR = [
        { name: { contains: searchTerm } },
        { supplier: { contains: searchTerm } },
      ]
    }

    if (query.type) where.type = query.type
    if (query.isActive !== undefined) where.isActive = query.isActive

    // If lowStock filter is requested, we need to fetch all matching records first
    // then filter in-memory since Prisma doesn't support field-to-field comparison
    const shouldFilterLowStock = query.lowStock

    let stockMaterials: any[]
    let total: number

    if (shouldFilterLowStock) {
      // Fetch all matching records (without pagination) to filter by low stock
      const allMaterials = await prisma.stockMaterial.findMany({
        where,
        orderBy: { createdAt: 'desc' },
      })

      // Calculate remaining and filter low stock
      const filteredMaterials = allMaterials
        .map((s) => ({
          ...s,
          remainingMeters: calculateRemainingMeters(s.totalMeters, s.usedMeters),
        }))
        .filter((s) => s.remainingMeters <= s.minStock)

      total = filteredMaterials.length
      // Apply pagination manually
      stockMaterials = filteredMaterials.slice(
        (query.page - 1) * query.limit,
        query.page * query.limit
      )
    } else {
      const [materials, count] = await Promise.all([
        prisma.stockMaterial.findMany({
          where,
          orderBy: { createdAt: 'desc' },
          skip: (query.page - 1) * query.limit,
          take: query.limit,
        }),
        prisma.stockMaterial.count({ where }),
      ])
      stockMaterials = materials
      total = count
    }

    const stockWithCalculated = stockMaterials.map((s) => ({
      ...s,
      remainingMeters: calculateRemainingMeters(s.totalMeters, s.usedMeters),
      usagePercentage: s.totalMeters > 0 ? (s.usedMeters / s.totalMeters) * 100 : 0,
      isLowStock: s.remainingMeters <= s.minStock,
    }))

    return NextResponse.json({
      data: stockWithCalculated,
      pagination: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.ceil(total / query.limit),
      },
    })
  } catch (error) {
    console.error('GET /api/stock error:', error)
    return NextResponse.json(
      { error: 'Erro ao buscar materiais em estoque' },
      { status: 500 }
    )
  }
}

// GET /api/stock/select - Simplified list for dropdown selection in work orders
export async function GET_SELECT(request: NextRequest) {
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

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const validated = stockMaterialCreateSchema.parse(body)

    // All fields are independent - use exactly what user provides
    // remainingMeters is calculated from totalMeters - usedMeters
    const totalMeters = validated.totalMeters
    const usedMeters = validated.usedMeters ?? 0

    const stockMaterial = await prisma.stockMaterial.create({
      data: {
        ...validated,
        totalMeters,
        usedMeters,
        remainingMeters: calculateRemainingMeters(totalMeters, usedMeters),
      },
    })

    return NextResponse.json(stockMaterial, { status: 201 })
  } catch (error) {
    console.error('POST /api/stock error:', error)
    if (error instanceof Error && error.name === 'ZodError') {
      return NextResponse.json(
        { error: 'Dados inválidos', details: error },
        { status: 400 }
      )
    }
    return NextResponse.json(
      { error: 'Erro ao criar material em estoque' },
      { status: 500 }
    )
  }
}

export async function PUT(request: NextRequest) {
  try {
    const body = await request.json()

    // Check if this is a copy-from-work-order request
    if (body.materialIds && Array.isArray(body.materialIds)) {
      const validated = copyFromWorkOrderSchema.parse(body)

      const materials = await prisma.material.findMany({
        where: { id: { in: validated.materialIds } },
        include: { workOrder: { select: { workOrderNumber: true, client: true } } },
      })

      if (materials.length === 0) {
        return NextResponse.json(
          { error: 'Nenhum material encontrado' },
          { status: 404 }
        )
      }

      const createdStock = await Promise.all(
        materials.map(async (m) => {
          const totalMeters = m.totalMeters || calculateTotalMeters(m.widthMeters, m.lengthMeters)
          const remainingMeters = calculateRemainingMeters(totalMeters, m.usedMeters)

          // Check if already exists in stock (by name + workOrder reference)
          // Search for the workOrderNumber in notes (format: "Copiado da ordem 7883 - Cliente")
          const existing = await prisma.stockMaterial.findFirst({
            where: {
              name: m.name,
              type: m.type,
              notes: { contains: `ordem ${m.workOrder?.workOrderNumber}` },
            },
          })

          if (existing) {
            // Update existing stock material
            return prisma.stockMaterial.update({
              where: { id: existing.id },
              data: {
                totalMeters: existing.totalMeters + totalMeters,
                remainingMeters: existing.remainingMeters + remainingMeters,
                notes: existing.notes,
              }
            })
          }

          return prisma.stockMaterial.create({
            data: {
              name: m.name,
              type: m.type,
              widthMeters: m.widthMeters,
              lengthMeters: m.lengthMeters,
              totalMeters,
              usedMeters: m.usedMeters,
              remainingMeters,
              unit: m.unit === 'SQUARE_METERS' ? 'METERS' : m.unit,
              costPerMeter: m.costPerMeter,
              supplier: m.supplier,
              location: validated.defaultLocation || '',
              minStock: validated.defaultMinStock,
              finishes: m.workOrder ? `Ordem: ${m.workOrder.workOrderNumber} (${m.workOrder.client})` : '',
              notes: `Copiado da ordem ${m.workOrder?.workOrderNumber} - ${m.workOrder?.client}`,
              isActive: true,
            }
          })
        })
      )

      return NextResponse.json({
        copied: createdStock.length,
        materials: createdStock
      })
    }

    // Regular update (handled by /api/stock/[id])
    return NextResponse.json(
      { error: 'Use PUT /api/stock/[id] para atualizar um material específico' },
      { status: 400 }
    )
  } catch (error) {
    console.error('PUT /api/stock error:', error)
    if (error instanceof Error && error.name === 'ZodError') {
      return NextResponse.json(
        { error: 'Dados inválidos', details: error },
        { status: 400 }
      )
    }
    return NextResponse.json(
      { error: 'Erro ao copiar materiais para estoque' },
      { status: 500 }
    )
  }
}