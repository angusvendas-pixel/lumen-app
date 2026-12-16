import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { workOrderUpdateSchema, workOrderStatusSchema } from '@/lib/validations'
import { calculateRemainingMeters, calculateTotalMeters } from '@/lib/utils'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params

    const workOrder = await prisma.workOrder.findUnique({
      where: { id },
      include: {
        materials: {
          include: { rolls: true },
          orderBy: { createdAt: 'asc' },
        },
        rolls: {
          include: { material: true },
          orderBy: { createdAt: 'asc' },
        },
      },
    })

    if (!workOrder) {
      return NextResponse.json(
        { error: 'Ordem de trabalho não encontrada' },
        { status: 404 }
      )
    }

    return NextResponse.json(workOrder)
  } catch (error) {
    console.error('GET /api/work-orders/[id] error:', error)
    return NextResponse.json(
      { error: 'Erro ao buscar ordem de trabalho' },
      { status: 500 }
    )
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const body = await request.json()
    const validated = workOrderUpdateSchema.parse(body)

    const { materials, rolls, ...workOrderData } = validated

    // Update work order
    const workOrder = await prisma.workOrder.update({
      where: { id },
      data: {
        ...workOrderData,
        dueDate: validated.dueDate ? new Date(validated.dueDate) : undefined,
      },
      include: {
        materials: true,
        rolls: true,
      },
    })

    // Handle materials updates
    if (materials) {
      for (const material of materials) {
        if (material.id) {
          // Update existing
          const totalMeters = material.totalMeters || calculateTotalMeters(
            material.widthMeters || 0,
            material.lengthMeters || 0
          )
          await prisma.material.update({
            where: { id: material.id },
            data: {
              ...material,
              totalMeters,
              remainingMeters: calculateRemainingMeters(totalMeters, material.usedMeters || 0),
            },
          })
        } else {
          // Create new
          const totalMeters = material.totalMeters || calculateTotalMeters(
            material.widthMeters || 0,
            material.lengthMeters || 0
          )
          await prisma.material.create({
            data: {
              ...material,
              workOrderId: id,
              totalMeters,
              remainingMeters: calculateRemainingMeters(totalMeters, material.usedMeters || 0),
            },
          })
        }
      }
    }

    // Handle rolls updates
    if (rolls) {
      for (const roll of rolls) {
        if (roll.id) {
          // Update existing roll - only include valid fields
          const { id: rollId, ...rollData } = roll
          await prisma.roll.update({
            where: { id: rollId },
            data: rollData,
          })
        } else {
          // For new rolls, need to associate with a material
          // If roll doesn't have materialId, try to get first material of work order
          let materialId: string | undefined
          const firstMaterial = await prisma.material.findFirst({
            where: { workOrderId: id },
          })
          materialId = firstMaterial?.id

          if (materialId) {
            await prisma.roll.create({
              data: {
                rollNumber: roll.rollNumber,
                initialMeters: roll.initialMeters,
                currentMeters: roll.currentMeters || roll.initialMeters,
                status: roll.status,
                location: roll.location,
                notes: roll.notes,
                workOrderId: id,
                materialId,
              },
            })
          }
        }
      }
    }

    // Return updated with relations
    const updated = await prisma.workOrder.findUnique({
      where: { id },
      include: {
        materials: { include: { rolls: true } },
        rolls: { include: { material: true } },
      },
    })

    return NextResponse.json(updated)
  } catch (error) {
    console.error('PUT /api/work-orders/[id] error:', error)
    if (error instanceof Error && error.name === 'ZodError') {
      return NextResponse.json(
        { error: 'Dados inválidos', details: error },
        { status: 400 }
      )
    }
    return NextResponse.json(
      { error: 'Erro ao atualizar ordem de trabalho' },
      { status: 500 }
    )
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const body = await request.json()
    const validated = workOrderStatusSchema.parse(body)

    const workOrder = await prisma.workOrder.update({
      where: { id },
      data: { status: validated.status },
      include: {
        materials: true,
        rolls: true,
      },
    })

    return NextResponse.json(workOrder)
  } catch (error) {
    console.error('PATCH /api/work-orders/[id] error:', error)
    return NextResponse.json(
      { error: 'Erro ao atualizar status' },
      { status: 500 }
    )
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params

    await prisma.workOrder.delete({ where: { id } })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('DELETE /api/work-orders/[id] error:', error)
    return NextResponse.json(
      { error: 'Erro ao excluir ordem de trabalho' },
      { status: 500 }
    )
  }
}