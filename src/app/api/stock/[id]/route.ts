import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { stockMaterialUpdateSchema } from '@/lib/validations'
import { calculateRemainingMeters } from '@/lib/utils'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params

    const stockMaterial = await prisma.stockMaterial.findUnique({
      where: { id },
    })

    if (!stockMaterial) {
      return NextResponse.json(
        { error: 'Material não encontrado' },
        { status: 404 }
      )
    }

    return NextResponse.json({
      ...stockMaterial,
      remainingMeters: calculateRemainingMeters(stockMaterial.totalMeters, stockMaterial.usedMeters),
      usagePercentage: stockMaterial.totalMeters > 0 ? (stockMaterial.usedMeters / stockMaterial.totalMeters) * 100 : 0,
      isLowStock: stockMaterial.remainingMeters <= stockMaterial.minStock,
    })
  } catch (error) {
    console.error('GET /api/stock/[id] error:', error)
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

    // Fetch current record first for validation
    const current = await prisma.stockMaterial.findUnique({ where: { id } })
    if (!current) {
      return NextResponse.json(
        { error: 'Material não encontrado' },
        { status: 404 }
      )
    }

    // Validate with current values merged in
    const validationResult = stockMaterialUpdateSchema.safeParse({
      ...current,
      ...body,
    })
    if (!validationResult.success) {
      console.error('Validation error:', validationResult.error.flatten())
      return NextResponse.json(
        { error: 'Dados inválidos', details: validationResult.error.flatten() },
        { status: 400 }
      )
    }
    const validated = validationResult.data

    // All fields are independent - use exactly what user provides
    // remainingMeters is calculated from totalMeters - usedMeters
    const totalMeters = validated.totalMeters ?? current.totalMeters
    const usedMeters = validated.usedMeters ?? current.usedMeters

    const stockMaterial = await prisma.stockMaterial.update({
      where: { id },
      data: {
        ...validated,
        totalMeters,
        usedMeters,
        remainingMeters: calculateRemainingMeters(totalMeters, usedMeters),
      },
    })

    return NextResponse.json({
      ...stockMaterial,
      remainingMeters: calculateRemainingMeters(stockMaterial.totalMeters, stockMaterial.usedMeters),
      usagePercentage: stockMaterial.totalMeters > 0 ? (stockMaterial.usedMeters / stockMaterial.totalMeters) * 100 : 0,
      isLowStock: stockMaterial.remainingMeters <= stockMaterial.minStock,
    })
  } catch (error) {
    console.error('PUT /api/stock/[id] error:', error)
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

    await prisma.stockMaterial.delete({ where: { id } })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('DELETE /api/stock/[id] error:', error)
    return NextResponse.json(
      { error: 'Erro ao excluir material' },
      { status: 500 }
    )
  }
}