import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { stockFinishRollCreateSchema, stockFinishRollQuerySchema } from '@/lib/validations'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const query = stockFinishRollQuerySchema.parse(Object.fromEntries(searchParams))

    const where: any = {}

    if (query.search) {
      const searchTerm = query.search.toLowerCase()
      where.OR = [
        { material: { contains: searchTerm } },
        { supplier: { contains: searchTerm } },
      ]
    }

    if (query.isActive !== undefined) where.isActive = query.isActive
    if (query.lowStock) where.quantity = { lte: prisma.stockFinishRoll.fields.minStock }

    const [items, total] = await Promise.all([
      prisma.stockFinishRoll.findMany({
        where,
        orderBy: { [query.sortBy]: query.sortOrder },
        skip: (query.page - 1) * query.limit,
        take: query.limit,
      }),
      prisma.stockFinishRoll.count({ where }),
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
    console.error('GET /api/stock-finish-rolls error:', error)
    return NextResponse.json(
      { error: 'Erro ao buscar stock de acabamento (rolos)' },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    console.log('Received body:', JSON.stringify(body, null, 2))
    const validated = stockFinishRollCreateSchema.parse(body)
    console.log('Validated:', JSON.stringify(validated, null, 2))

    const item = await prisma.stockFinishRoll.create({
      data: validated,
    })

    return NextResponse.json(item, { status: 201 })
  } catch (error) {
    console.error('POST /api/stock-finish-rolls error:', error)
    if (error instanceof Error && error.name === 'ZodError') {
      return NextResponse.json(
        { error: 'Dados inválidos', details: (error as any).flatten() },
        { status: 400 }
      )
    }
    if (error instanceof Error) {
      return NextResponse.json(
        { error: error.message },
        { status: 500 }
      )
    }
    return NextResponse.json(
      { error: 'Erro ao criar item' },
      { status: 500 }
    )
  }
}