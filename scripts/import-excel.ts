import { PrismaClient } from '@prisma/client'
import * as XLSX from 'xlsx'
import * as path from 'path'

// Inline the utility functions to avoid import issues
function parseMachine(machine: string): 'P20000' | 'MACHINE_9900' | 'MACHINE_80600' | 'SUMMA' | 'IECHO' | 'OTHER' {
  const normalized = machine.toUpperCase().trim()
  if (normalized.includes('P20000') || normalized.includes('P2000')) return 'P20000'
  if (normalized.includes('9900')) return 'MACHINE_9900'
  if (normalized.includes('80600')) return 'MACHINE_80600'
  if (normalized.includes('SUMMA')) return 'SUMMA'
  if (normalized.includes('IECHO')) return 'IECHO'
  return 'OTHER'
}

function parsePriority(priority: string): 'HIGH' | 'MEDIUM' | 'LOW' {
  const normalized = priority.toLowerCase().trim()
  if (normalized.includes('elevada') || normalized.includes('alta') || normalized.includes('high')) return 'HIGH'
  if (normalized.includes('baixa') || normalized.includes('low')) return 'LOW'
  return 'MEDIUM'
}

function parseStatus(status: string): 'PENDING' | 'IN_PROGRESS' | 'DONE' | 'CANCELLED' {
  const normalized = status.toUpperCase().trim()
  if (normalized === 'OK' || normalized === 'DONE' || normalized === 'CONCLUÍDO' || normalized === 'CONCLUIDO') return 'DONE'
  if (normalized === 'EM ANDAMENTO' || normalized === 'IN_PROGRESS') return 'IN_PROGRESS'
  if (normalized === 'CANCELADO' || normalized === 'CANCELLED') return 'CANCELLED'
  return 'PENDING'
}

function parseDate(dateStr: string): Date | null {
  if (!dateStr) return null

  const str = String(dateStr).trim()
  if (!str) return null

  // Try DD/MM/YYYY or DD-MM-YYYY
  const parts = str.split(/[\/\-]/)
  if (parts.length === 3) {
    const day = parseInt(parts[0], 10)
    const month = parseInt(parts[1], 10) - 1
    let year = parseInt(parts[2], 10)

    if (year < 100) year += 2000
    if (year < 2020 || year > 2030) year = 2026
    if (day < 1 || day > 31 || month < 0 || month > 11) return null

    const date = new Date(year, month, day)
    if (!isNaN(date.getTime())) return date
  }

  // Try ISO or other formats
  const isoDate = new Date(str)
  if (!isNaN(isoDate.getTime()) && isoDate.getFullYear() > 2020 && isoDate.getFullYear() < 2030) {
    return isoDate
  }

  return null
}

function cleanString(value: unknown): string | undefined {
  if (value === undefined || value === null) return undefined
  const str = String(value).trim()
  return str || undefined
}

function extractMaterialName(description: string): string {
  const patterns = [
    /C\.\s*([A-Za-z\s]+)\s+\d+g/i,
    /([A-Za-z\s]+)\s+\d+g/i,
    /Vinil\s+([A-Za-z\s]+)/i,
    /Backlit\s+([A-Za-z\s]+)/i,
    /Canvas\s+([A-Za-z\s]+)/i,
    /Papel\s+([A-Za-z\s]+)/i,
  ]

  for (const pattern of patterns) {
    const match = description.match(pattern)
    if (match && match[1]) {
      return match[1].trim()
    }
  }

  const words = description.split(/\s+/).slice(0, 4).join(' ')
  return words.length > 50 ? words.substring(0, 50) : words
}

function determineMaterialType(description: string): 'PAPER' | 'VINYL' | 'CANVAS' | 'BACKLIT' | 'FABRIC' | 'OTHER' {
  const desc = description.toLowerCase()
  if (desc.includes('vinil') || desc.includes('ritrama') || desc.includes('orafol')) return 'VINYL'
  if (desc.includes('canvas') || desc.includes('lona')) return 'CANVAS'
  if (desc.includes('backlit') || desc.includes('lynx')) return 'BACKLIT'
  if (desc.includes('tecido') || desc.includes('fabric')) return 'FABRIC'
  if (desc.includes('papel') || desc.includes('paper') || desc.includes('baryta') ||
      desc.includes('photo') || desc.includes('rag') || desc.includes('etching') ||
      desc.includes('matte') || desc.includes('luster') || desc.includes('gloss') ||
      desc.includes('studio') || desc.includes('enhanced') || desc.includes('radiant') ||
      desc.includes('platine') || desc.includes('fibre') || desc.includes('cotton') ||
      desc.includes('museum') || desc.includes('velvet') || desc.includes('smooth') ||
      desc.includes('pearl') || desc.includes('satin') || desc.includes('prestige') ||
      desc.includes('photographique') || desc.includes('art') || desc.includes('pro') ||
      desc.includes('duo') || desc.includes('kozo') || desc.includes('rice') ||
      desc.includes('printmaking') || desc.includes('fineart') || desc.includes('ultra')) {
    return 'PAPER'
  }
  return 'OTHER'
}

function estimateRollSize(materialType: string, formats: string): { width: number; length: number } {
  const defaults: Record<string, { width: number; length: number }> = {
    'PAPER': { width: 1.118, length: 30 },
    'VINYL': { width: 1.37, length: 50 },
    'CANVAS': { width: 1.118, length: 20 },
    'BACKLIT': { width: 1.37, length: 30 },
    'FABRIC': { width: 1.5, length: 25 },
    'OTHER': { width: 1.0, length: 50 },
  }

  const formatMatch = formats?.match(/(\d+)x(\d+)/)
  if (formatMatch) {
    const w = parseInt(formatMatch[1]) / 100
    const l = parseInt(formatMatch[2]) / 100
    if (w > 0.5 && w < 3) return { width: w, length: 30 }
  }

  return defaults[materialType] || defaults['OTHER']
}

const prisma = new PrismaClient()

interface ExcelRow {
  'Concluído'?: string
  'Ficha de Trabalho'?: string
  'Máquinas'?: string
  'Cliente'?: string
  'Data Para Conclusão'?: string
  'Descrição'?: string
  'Prioridade'?: string
  'Acabamento'?: string
  'Acabamentos'?: string
  'Formatos'?: string
  'Observações2'?: string
}

async function importExcel() {
  console.log('🔄 Iniciando importação do Excel...')

  const filePath = path.resolve('C:\\Users\\Toninho\\Desktop\\Base de Dados Lumen\\Lista de trabalhos.xlsx')

  try {
    const workbook = XLSX.readFile(filePath)
    const sheetName = workbook.SheetNames[0]
    const worksheet = workbook.Sheets[sheetName]
    const jsonData = XLSX.utils.sheet_to_json<ExcelRow>(worksheet, { header: 1 })

    console.log(`📊 Total de linhas no Excel: ${jsonData.length}`)

    // Find header row
    let headerRowIndex = -1
    jsonData.forEach((row, index) => {
      if (Array.isArray(row) && row.includes('Ficha de Trabalho')) {
        headerRowIndex = index
      }
    })

    if (headerRowIndex === -1) {
      throw new Error('Cabeçalho não encontrado')
    }

    const headers = jsonData[headerRowIndex] as string[]
    console.log('📋 Cabeçalhos:', headers)

    // Process data rows
    const dataRows = jsonData.slice(headerRowIndex + 1) as ExcelRow[][]

    let imported = 0
    let skipped = 0
    let errors = 0

    for (let i = 0; i < dataRows.length; i++) {
      const rowArray = dataRows[i]
      if (!rowArray || rowArray.length < headers.length) continue

      // Convert array to object
      const row: ExcelRow = {}
      headers.forEach((header, idx) => {
        row[header as keyof ExcelRow] = rowArray[idx] as string
      })

      // Skip empty rows or header-like rows
      const fichaValue = row['Ficha de Trabalho']
      const fichaStr = fichaValue ? String(fichaValue).trim() : ''
      if (!fichaStr ||
          fichaStr.includes('Sugestão') ||
          fichaStr.includes('Concluído') ||
          fichaStr.includes('Para Hoje') ||
          fichaStr.includes('Em Atraso') ||
          fichaStr.includes('Lista')) {
        continue
      }

      const workOrderNumber = cleanString(row['Ficha de Trabalho'])
      if (!workOrderNumber) {
        skipped++
        continue
      }

      // Check if already exists
      const existing = await prisma.workOrder.findUnique({
        where: { workOrderNumber },
      })

      if (existing) {
        skipped++
        continue
      }

      try {
        const client = cleanString(row['Cliente']) || 'Cliente não informado'
        const machine = parseMachine(cleanString(row['Máquinas']) || '')
        const priority = parsePriority(cleanString(row['Prioridade']) || '')
        const status = parseStatus(cleanString(row['Concluído']) || '')
        const dueDate = parseDate(cleanString(row['Data Para Conclusão']) || '') || new Date('2026-12-31')
        const description = cleanString(row['Descrição']) || 'Sem descrição'
        const finishType = cleanString(row['Acabamento'])
        const finishes = cleanString(row['Acabamentos']) ? [cleanString(row['Acabamentos'])!] : []
        const formats = cleanString(row['Formatos'])
        const notes = cleanString(row['Observações2'])

        // Create material from description
        const materialName = extractMaterialName(description)
        const materialType = determineMaterialType(description)
        const rollSize = estimateRollSize(materialType, formats || '')
        const totalMeters = rollSize.width * rollSize.length

        // Create work order with material first, then add roll with materialId
        const workOrder = await prisma.workOrder.create({
          data: {
            workOrderNumber,
            machines: JSON.stringify([machine]),
            client,
            dueDate,
            description,
            priority,
            finishType,
            finishes: JSON.stringify(finishes),
            formats,
            notes,
            status,
            materials: {
              create: {
                name: materialName,
                type: materialType,
                widthMeters: rollSize.width,
                lengthMeters: rollSize.length,
                totalMeters,
                usedMeters: 0,
                remainingMeters: totalMeters,
                unit: 'METERS',
              },
            },
          },
          include: {
            materials: true,
          },
        })

        // Create roll associated with the material
        if (workOrder.materials.length > 0) {
          await prisma.roll.create({
            data: {
              rollNumber: `${workOrderNumber}-R1`,
              initialMeters: totalMeters,
              currentMeters: totalMeters,
              status: 'ACTIVE',
              workOrderId: workOrder.id,
              materialId: workOrder.materials[0].id,
            },
          })
        }

        imported++

        if (imported % 50 === 0) {
          console.log(`✅ Importados: ${imported}`)
        }
      } catch (error) {
        console.error(`❌ Erro na linha ${i} (${workOrderNumber}):`, error)
        errors++
      }
    }

    console.log('\n📈 Resumo da importação:')
    console.log(`   ✅ Importados: ${imported}`)
    console.log(`   ⏭️  Pulados (duplicados/vazios): ${skipped}`)
    console.log(`   ❌ Erros: ${errors}`)

  } catch (error) {
    console.error('❌ Erro fatal:', error)
  } finally {
    await prisma.$disconnect()
  }
}

importExcel()