import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function fix() {
  const materials = await prisma.stockMaterial.findMany()
  console.log('Total materials:', materials.length)

  for (const m of materials) {
    const remaining = Math.max(0, m.totalMeters - m.usedMeters)
    if (m.remainingMeters !== remaining) {
      await prisma.stockMaterial.update({
        where: { id: m.id },
        data: { remainingMeters: remaining }
      })
      console.log(`Fixed: ${m.name} - was ${m.remainingMeters}, now ${remaining}`)
    }
  }

  // Show low stock
  const lowStock = materials.filter(m => Math.max(0, m.totalMeters - m.usedMeters) <= m.minStock)
  console.log('Low stock materials:', lowStock.map(m => `${m.name}: rem=${Math.max(0, m.totalMeters - m.usedMeters)}, min=${m.minStock}`))

  await prisma.$disconnect()
}

fix().catch(console.error)