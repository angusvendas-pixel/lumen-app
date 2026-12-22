import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { workOrderUpdateSchema, workOrderStatusSchema } from '@/lib/validations'
import { calculateRemainingMeters } from '@/lib/utils'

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

    return NextResponse.json({
      ...workOrder,
      machines: fromJsonString(workOrder.machines),
      finishes: fromJsonString(workOrder.finishes),
    })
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

    const { materials, rolls, machines, finishes, ...workOrderData } = validated

    // Update work order
    const workOrder = await prisma.workOrder.update({
      where: { id },
      data: {
        ...workOrderData,
        machines: machines ? toJsonString(machines) : undefined,
        finishes: finishes ? toJsonString(finishes) : undefined,
        dueDate: validated.dueDate ? new Date(validated.dueDate) : undefined,
      },
      include: {
        materials: true,
        rolls: true,
      },
    })

    // Handle materials updates - all fields independent, no auto-calculation
    if (materials) {
      for (const material of materials) {
        if (material.id) {
          // Update existing
          const currentMaterial = await prisma.material.findUnique({ where: { id: material.id } })
          const totalMeters = material.totalMeters ?? currentMaterial?.totalMeters ?? 0
          const usedMeters = material.usedMeters ?? currentMaterial?.usedMeters ?? 0

          await prisma.material.update({
            where: { id: material.id },
            data: {
              ...material,
              totalMeters,
              usedMeters,
              remainingMeters: calculateRemainingMeters(totalMeters, usedMeters),
            },
          })
        } else {
          // Create new - use exactly what user provides
          const totalMeters = material.totalMeters ?? 0
          const usedMeters = material.usedMeters ?? 0

          await prisma.material.create({
            data: {
              ...material,
              workOrderId: id,
              totalMeters,
              usedMeters,
              remainingMeters: calculateRemainingMeters(totalMeters, usedMeters),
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

    return NextResponse.json({
      ...updated,
      machines: fromJsonString(updated!.machines),
      finishes: fromJsonString(updated!.finishes),
    })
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