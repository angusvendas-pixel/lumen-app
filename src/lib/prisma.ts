import { PrismaClient } from '@prisma/client'
import { PrismaLibSql } from '@prisma/adapter-libsql'

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined
}

function createPrismaClient(): PrismaClient {
  const libsqlUrl = process.env.TURSO_DATABASE_URL
  const authToken = process.env.TURSO_AUTH_TOKEN

  if (libsqlUrl && authToken) {
    // Turso (libSQL) connection for production
    const adapterFactory = new PrismaLibSql({
      url: libsqlUrl,
      authToken: authToken,
    })
    return new PrismaClient({
      adapter: adapterFactory.connect() as any,
    })
  }

  // Local SQLite for development
  if (process.env.NODE_ENV !== 'production') {
    if (!globalForPrisma.prisma) {
      globalForPrisma.prisma = new PrismaClient({
        log: ['query', 'error', 'warn'],
      })
    }
    return globalForPrisma.prisma
  }

  return new PrismaClient({
    log: ['error'],
  })
}

// Lazy singleton - only creates when first accessed
let prismaInstance: PrismaClient | null = null

export const prisma = new Proxy({} as PrismaClient, {
  get(target, prop, receiver) {
    if (!prismaInstance) {
      prismaInstance = createPrismaClient()
    }
    const targetProp = prismaInstance[prop as keyof PrismaClient]
    if (typeof targetProp === 'function') {
      return targetProp.bind(prismaInstance)
    }
    return targetProp
  },
})