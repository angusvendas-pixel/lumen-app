import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { stockFinishPlateUpdateSchema } from '@/lib/validations'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const item = await prisma.stockFinishPlate.findUnique({ where: { id } })
    if (!item) {
      return NextResponse.json({ error: 'Item não encontrado' }, { status: 404 })
    }
    return NextResponse.json(item)
  } catch (error) {
    console.error('GET /api/stock-finish-plates/[id] error:', error)
    return NextResponse.json(
      { error: 'Erro ao buscar item' },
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
    const validated = stockFinishPlateUpdateSchema.parse(body)

    const item = await prisma.stockFinishPlate.update({
      where: { id },
      data: validated,
    })

    return NextResponse.json(item)
  } catch (error) {
    console.error('PUT /api/stock-finish-plates/[id] error:', error)
    if (error instanceof Error && error.name === 'ZodError') {
      return NextResponse.json(
        { error: 'Dados inválidos', details: error },
        { status: 400 }
      )
    }
    return NextResponse.json(
      { error: 'Erro ao atualizar item' },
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
    await prisma.stockFinishPlate.delete({ where: { id } })
    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('DELETE /api/stock-finish-plates/[id] error:', error)
    return NextResponse.json(
      { error: 'Erro ao excluir item' },
      { status: 500 }
    )
  }
}