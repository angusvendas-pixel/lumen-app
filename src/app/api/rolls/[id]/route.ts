import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { rollUpdateSchema } from '@/lib/validations'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params

    const roll = await prisma.roll.findUnique({
      where: { id },
      include: {
        material: { select: { name: true, type: true, workOrderId: true } },
        workOrder: { select: { workOrderNumber: true, client: true } },
      },
    })

    if (!roll) {
      return NextResponse.json(
        { error: 'Rolo não encontrado' },
        { status: 404 }
      )
    }

    return NextResponse.json({
      ...roll,
      usedMeters: roll.initialMeters - roll.currentMeters,
      usagePercentage: roll.initialMeters > 0 ? ((roll.initialMeters - roll.currentMeters) / roll.initialMeters) * 100 : 0,
    })
  } catch (error) {
    console.error('GET /api/rolls/[id] error:', error)
    return NextResponse.json(
      { error: 'Erro ao buscar rolo' },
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
    const validated = rollUpdateSchema.parse(body)

    const roll = await prisma.roll.update({
      where: { id },
      data: validated,
      include: {
        material: { select: { name: true, type: true } },
        workOrder: { select: { workOrderNumber: true, client: true } },
      },
    })

    return NextResponse.json({
      ...roll,
      usedMeters: roll.initialMeters - roll.currentMeters,
      usagePercentage: roll.initialMeters > 0 ? ((roll.initialMeters - roll.currentMeters) / roll.initialMeters) * 100 : 0,
    })
  } catch (error) {
    console.error('PUT /api/rolls/[id] error:', error)
    if (error instanceof Error && error.name === 'ZodError') {
      return NextResponse.json(
        { error: 'Dados inválidos', details: error },
        { status: 400 }
      )
    }
    return NextResponse.json(
      { error: 'Erro ao atualizar rolo' },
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

    await prisma.roll.delete({ where: { id } })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('DELETE /api/rolls/[id] error:', error)
    return NextResponse.json(
      { error: 'Erro ao excluir rolo' },
      { status: 500 }
    )
  }
}