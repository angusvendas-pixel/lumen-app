import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { rollCreateSchema, rollQuerySchema } from '@/lib/validations'
import { Prisma } from '@prisma/client'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const query = rollQuerySchema.parse(Object.fromEntries(searchParams))

    const where: Prisma.RollWhereInput = {}

    if (query.search) {
      const searchTerm = query.search.toLowerCase()
      where.OR = [
        { rollNumber: { contains: searchTerm } },
        { location: { contains: searchTerm } },
      ]
    }

    if (query.status) where.status = query.status
    if (query.workOrderId) where.workOrderId = query.workOrderId
    if (query.materialId) where.materialId = query.materialId

    const [rolls, total] = await Promise.all([
      prisma.roll.findMany({
        where,
        include: {
          material: { select: { name: true, type: true } },
          workOrder: { select: { workOrderNumber: true, client: true } },
        },
        orderBy: { createdAt: 'desc' },
        skip: (query.page - 1) * query.limit,
        take: query.limit,
      }),
      prisma.roll.count({ where }),
    ])

    const rollsWithCalculated = rolls.map((r) => ({
      ...r,
      usedMeters: r.initialMeters - r.currentMeters,
      usagePercentage: r.initialMeters > 0 ? ((r.initialMeters - r.currentMeters) / r.initialMeters) * 100 : 0,
    }))

    return NextResponse.json({
      data: rollsWithCalculated,
      pagination: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.ceil(total / query.limit),
      },
    })
  } catch (error) {
    console.error('GET /api/rolls error:', error)
    return NextResponse.json(
      { error: 'Erro ao buscar rolos' },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const validated = rollCreateSchema.parse(body)

    const roll = await prisma.roll.create({
      data: {
        ...validated,
        currentMeters: validated.currentMeters || validated.initialMeters,
      },
      include: {
        material: { select: { name: true, type: true } },
        workOrder: { select: { workOrderNumber: true, client: true } },
      },
    })

    return NextResponse.json(roll, { status: 201 })
  } catch (error) {
    console.error('POST /api/rolls error:', error)
    if (error instanceof Error && error.name === 'ZodError') {
      return NextResponse.json(
        { error: 'Dados inválidos', details: error },
        { status: 400 }
      )
    }
    return NextResponse.json(
      { error: 'Erro ao criar rolo' },
      { status: 500 }
    )
  }
}