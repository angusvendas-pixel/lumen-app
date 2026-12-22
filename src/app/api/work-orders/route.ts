import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { workOrderCreateSchema, workOrderQuerySchema } from '@/lib/validations'
import { parseMachine, parsePriority, parseStatus, parseDate } from '@/lib/utils'
import { Prisma } from '@prisma/client'

// Helper to convert arrays to JSON strings for storage
function toJsonString(arr: string[]): string {
  return JSON.stringify(arr.filter(Boolean))
}

// Helper to parse JSON string to array
function fromJsonString(str: string): string[] {
  try {
    const parsed = JSON.parse(str)
    return Array.isArray(parsed) ? parsed : str.split(',').map(s => s.trim()).filter(Boolean)
  } catch {
    return str.split(',').map(s => s.trim()).filter(Boolean)
  }
}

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
    // Search in machines JSON array
    if (query.machine) where.machines = { contains: query.machine }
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

    // Parse JSON arrays for response
    const workOrdersWithArrays = workOrders.map(wo => ({
      ...wo,
      machines: fromJsonString(wo.machines),
      finishes: fromJsonString(wo.finishes),
    }))

    return NextResponse.json({
      data: workOrdersWithArrays,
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
        machines: toJsonString(validated.machines),
        finishes: toJsonString(validated.finishes),
        dueDate: new Date(validated.dueDate),
        materials: materials?.length ? {
          create: materials.map((m) => ({
            name: m.name,
            type: m.type,
            widthMeters: m.widthMeters || 0,
            lengthMeters: m.lengthMeters || 0,
            totalMeters: m.totalMeters || 0,
            usedMeters: m.usedMeters || 0,
            remainingMeters: Math.max(0, (m.totalMeters || 0) - (m.usedMeters || 0)),
            unit: m.unit || 'METERS',
            costPerMeter: m.costPerMeter ?? null,
            supplier: m.supplier ?? null,
            format: m.format ?? null,
            finish: m.finish ?? null,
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

    return NextResponse.json({
      ...completeWorkOrder,
      machines: fromJsonString(completeWorkOrder!.machines),
      finishes: fromJsonString(completeWorkOrder!.finishes),
    }, { status: 201 })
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