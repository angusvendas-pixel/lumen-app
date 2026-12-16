import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { workOrderCreateSchema, workOrderQuerySchema } from '@/lib/validations'
import { parseMachine, parsePriority, parseStatus, parseDate } from '@/lib/utils'
import { Prisma } from '@prisma/client'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const query = workOrderQuerySchema.parse(Object.fromEntries(searchParams))

    const where: Prisma.WorkOrderWhereInput = {}

    if (query.search) {
      const searchTerm = query.search.toLowerCase()
      where.OR = [
        { workOrderNumber: { contains: searchTerm } },
        { client: { contains: searchTerm } },
        { description: { contains: searchTerm } },
      ]
    }

    if (query.status) where.status = query.status
    if (query.priority) where.priority = query.priority
    if (query.machine) where.machine = query.machine
    if (query.client) where.client = { contains: query.client.toLowerCase() }

    if (query.dateFrom || query.dateTo) {
      where.dueDate = {}
      if (query.dateFrom) where.dueDate.gte = new Date(query.dateFrom)
      if (query.dateTo) where.dueDate.lte = new Date(query.dateTo)
    }

    const [workOrders, total] = await Promise.all([
      prisma.workOrder.findMany({
        where,
        include: {
          materials: true,
          rolls: true,
        },
        orderBy: { [query.sortBy]: query.sortOrder },
        skip: (query.page - 1) * query.limit,
        take: query.limit,
      }),
      prisma.workOrder.count({ where }),
    ])

    return NextResponse.json({
      data: workOrders,
      pagination: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.ceil(total / query.limit),
      },
    })
  } catch (error) {
    console.error('GET /api/work-orders error:', error)
    return NextResponse.json(
      { error: 'Erro ao buscar ordens de trabalho' },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const validated = workOrderCreateSchema.parse(body)

    const { materials, rolls, ...workOrderData } = validated

    // Check if work order number already exists
    const existing = await prisma.workOrder.findUnique({
      where: { workOrderNumber: validated.workOrderNumber },
    })

    if (existing) {
      return NextResponse.json(
        { error: 'Número de ficha de trabalho já existe' },
        { status: 400 }
      )
    }

    // Create work order with materials first
    const workOrder = await prisma.workOrder.create({
      data: {
        ...workOrderData,
        dueDate: new Date(validated.dueDate),
        materials: materials?.length ? {
          create: materials.map((m) => ({
            ...m,
            totalMeters: m.totalMeters || calculateTotalMeters(m.widthMeters, m.lengthMeters),
            remainingMeters: calculateRemainingMeters(
              m.totalMeters || calculateTotalMeters(m.widthMeters, m.lengthMeters),
              m.usedMeters
            ),
          })),
        } : undefined,
      },
      include: {
        materials: true,
      },
    })

    // Create rolls associated with materials
    if (rolls?.length && workOrder.materials.length > 0) {
      const firstMaterialId = workOrder.materials[0].id
      for (const roll of rolls) {
        await prisma.roll.create({
          data: {
            ...roll,
            workOrderId: workOrder.id,
            materialId: firstMaterialId,
            currentMeters: roll.currentMeters || roll.initialMeters,
          },
        })
      }
    }

    // Fetch complete work order with relations
    const completeWorkOrder = await prisma.workOrder.findUnique({
      where: { id: workOrder.id },
      include: {
        materials: true,
        rolls: { include: { material: true } },
      },
    })

    return NextResponse.json(workOrder, { status: 201 })
  } catch (error) {
    console.error('POST /api/work-orders error:', error)
    if (error instanceof Error && error.name === 'ZodError') {
      return NextResponse.json(
        { error: 'Dados inválidos', details: error },
        { status: 400 }
      )
    }
    return NextResponse.json(
      { error: 'Erro ao criar ordem de trabalho' },
      { status: 500 }
    )
  }
}

function calculateTotalMeters(width: number, length: number): number {
  return width * length
}

function calculateRemainingMeters(total: number, used: number): number {
  return Math.max(0, total - used)
}