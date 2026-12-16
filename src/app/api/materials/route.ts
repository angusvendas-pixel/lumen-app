import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { materialCreateSchema, materialQuerySchema } from '@/lib/validations'
import { calculateRemainingMeters, calculateTotalMeters } from '@/lib/utils'
import { Prisma } from '@prisma/client'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const query = materialQuerySchema.parse(Object.fromEntries(searchParams))

    const where: Prisma.MaterialWhereInput = {}

    if (query.search) {
      const searchTerm = query.search.toLowerCase()
      where.OR = [
        { name: { contains: searchTerm } },
        { supplier: { contains: searchTerm } },
      ]
    }

    if (query.type) where.type = query.type
    if (query.workOrderId) where.workOrderId = query.workOrderId
    if (query.lowStock) {
      where.remainingMeters = { lt: 3 } // Stock baixo: menos de 3 metros
    }

    const [materials, total] = await Promise.all([
      prisma.material.findMany({
        where,
        include: {
          workOrder: { select: { workOrderNumber: true, client: true } },
          // roll: true, // Removed since relation changed
        },
        orderBy: { createdAt: 'desc' },
        skip: (query.page - 1) * query.limit,
        take: query.limit,
      }),
      prisma.material.count({ where }),
    ])

    // Calculate remaining for each material
    const materialsWithCalculated = materials.map((m) => ({
      ...m,
      remainingMeters: calculateRemainingMeters(m.totalMeters, m.usedMeters),
      usagePercentage: m.totalMeters > 0 ? (m.usedMeters / m.totalMeters) * 100 : 0,
    }))

    return NextResponse.json({
      data: materialsWithCalculated,
      pagination: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.ceil(total / query.limit),
      },
    })
  } catch (error) {
    console.error('GET /api/materials error:', error)
    return NextResponse.json(
      { error: 'Erro ao buscar materiais' },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const validated = materialCreateSchema.parse(body)

    const totalMeters = validated.totalMeters || calculateTotalMeters(
      validated.widthMeters,
      validated.lengthMeters
    )

    const material = await prisma.material.create({
      data: {
        ...validated,
        totalMeters,
        remainingMeters: calculateRemainingMeters(totalMeters, validated.usedMeters),
      },
      include: {
        workOrder: { select: { workOrderNumber: true, client: true } },
      },
    })

    return NextResponse.json(material, { status: 201 })
  } catch (error) {
    console.error('POST /api/materials error:', error)
    if (error instanceof Error && error.name === 'ZodError') {
      return NextResponse.json(
        { error: 'Dados inválidos', details: error },
        { status: 400 }
      )
    }
    return NextResponse.json(
      { error: 'Erro ao criar material' },
      { status: 500 }
    )
  }
}