import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { stockFinishPlateCreateSchema, stockFinishPlateQuerySchema } from '@/lib/validations'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const query = stockFinishPlateQuerySchema.parse(Object.fromEntries(searchParams))

    const where: any = {}

    if (query.search) {
      const searchTerm = query.search.toLowerCase()
      where.OR = [
        { material: { contains: searchTerm } },
        { supplier: { contains: searchTerm } },
      ]
    }

    if (query.isActive !== undefined) where.isActive = query.isActive
    if (query.lowStock) where.quantity = { lte: prisma.stockFinishPlate.fields.minStock }

    const [items, total] = await Promise.all([
      prisma.stockFinishPlate.findMany({
        where,
        orderBy: { [query.sortBy]: query.sortOrder },
        skip: (query.page - 1) * query.limit,
        take: query.limit,
      }),
      prisma.stockFinishPlate.count({ where }),
    ])

    return NextResponse.json({
      data: items,
      pagination: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.ceil(total / query.limit),
      },
    })
  } catch (error) {
    console.error('GET /api/stock-finish-plates error:', error)
    return NextResponse.json(
      { error: 'Erro ao buscar stock de acabamento (placas)' },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const validated = stockFinishPlateCreateSchema.parse(body)

    const item = await prisma.stockFinishPlate.create({
      data: validated,
    })

    return NextResponse.json(item, { status: 201 })
  } catch (error) {
    console.error('POST /api/stock-finish-plates error:', error)
    if (error instanceof Error && error.name === 'ZodError') {
      return NextResponse.json(
        { error: 'Dados inválidos', details: error },
        { status: 400 }
      )
    }
    return NextResponse.json(
      { error: 'Erro ao criar item' },
      { status: 500 }
    )
  }
}