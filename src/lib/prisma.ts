import { PrismaClient } from '@prisma/client'
import { PrismaLibSql } from '@prisma/adapter-libsql'

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined
}

const libsqlUrl = process.env.TURSO_DATABASE_URL
const authToken = process.env.TURSO_AUTH_TOKEN

let prismaPromise: Promise<PrismaClient>

if (libsqlUrl) {
  // Turso (libSQL) connection for production
  const adapterFactory = new PrismaLibSql({
    url: libsqlUrl,
    authToken: authToken,
  })
  // PrismaLibSql is a factory, need to get the driver adapter
  prismaPromise = adapterFactory.connect().then(adapter => new PrismaClient({
    adapter: adapter as any
  }))
} else {
  // Local SQLite for development
  prismaPromise = Promise.resolve(
    globalForPrisma.prisma ?? new PrismaClient({
      log: process.env.NODE_ENV === 'development' ? ['query', 'error', 'warn'] : ['error'],
    })
  )
}

if (process.env.NODE_ENV !== 'production') {
  prismaPromise.then(p => { globalForPrisma.prisma = p })
}

export const prisma = await prismaPromise