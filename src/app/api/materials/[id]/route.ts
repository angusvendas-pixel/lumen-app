import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { materialUpdateSchema } from '@/lib/validations'
import { calculateRemainingMeters, calculateTotalMeters } from '@/lib/utils'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params

    const material = await prisma.material.findUnique({
      where: { id },
      include: {
        workOrder: { select: { workOrderNumber: true, client: true } },
      },
    })

    if (!material) {
      return NextResponse.json(
        { error: 'Material não encontrado' },
        { status: 404 }
      )
    }

    return NextResponse.json({
      ...material,
      remainingMeters: calculateRemainingMeters(material.totalMeters, material.usedMeters),
      usagePercentage: material.totalMeters > 0 ? (material.usedMeters / material.totalMeters) * 100 : 0,
    })
  } catch (error) {
    console.error('GET /api/materials/[id] error:', error)
    return NextResponse.json(
      { error: 'Erro ao buscar material' },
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
    const validated = materialUpdateSchema.parse(body)

    // Calculate total meters if width/length changed
    let totalMeters = validated.totalMeters
    if (validated.widthMeters !== undefined || validated.lengthMeters !== undefined) {
      const current = await prisma.material.findUnique({ where: { id } })
      if (current) {
        const width = validated.widthMeters ?? current.widthMeters
        const length = validated.lengthMeters ?? current.lengthMeters
        totalMeters = calculateTotalMeters(width, length)
      }
    }

    const currentMaterial = await prisma.material.findUnique({ where: { id } })
    const usedMeters = validated.usedMeters ?? currentMaterial?.usedMeters ?? 0
    const finalTotalMeters = totalMeters ?? currentMaterial?.totalMeters ?? 0

    const material = await prisma.material.update({
      where: { id },
      data: {
        ...validated,
        totalMeters: finalTotalMeters,
        remainingMeters: calculateRemainingMeters(finalTotalMeters, usedMeters),
      },
      include: {
        workOrder: { select: { workOrderNumber: true, client: true } },
      },
    })

    return NextResponse.json({
      ...material,
      remainingMeters: calculateRemainingMeters(material.totalMeters, material.usedMeters),
      usagePercentage: material.totalMeters > 0 ? (material.usedMeters / material.totalMeters) * 100 : 0,
    })
  } catch (error) {
    console.error('PUT /api/materials/[id] error:', error)
    if (error instanceof Error && error.name === 'ZodError') {
      return NextResponse.json(
        { error: 'Dados inválidos', details: error },
        { status: 400 }
      )
    }
    return NextResponse.json(
      { error: 'Erro ao atualizar material' },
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

    await prisma.material.delete({ where: { id } })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('DELETE /api/materials/[id] error:', error)
    return NextResponse.json(
      { error: 'Erro ao excluir material' },
      { status: 500 }
    )
  }
}