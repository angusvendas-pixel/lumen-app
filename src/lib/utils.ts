import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatDate(date: Date | string): string {
  const d = new Date(date)
  return d.toLocaleDateString('pt-PT', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  })
}

export function formatDateTime(date: Date | string): string {
  const d = new Date(date)
  return d.toLocaleString('pt-PT', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export function calculateRemainingMeters(total: number, used: number): number {
  return Math.max(0, total - used)
}

export function calculateTotalMeters(widthCm: number, lengthM: number): number {
  return (widthCm / 100) * lengthM
}

export function getPriorityColor(priority: string): string {
  switch (priority) {
    case 'HIGH':
      return 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200'
    case 'MEDIUM':
      return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200'
    case 'LOW':
      return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200'
    default:
      return 'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200'
  }
}

export function getStatusColor(status: string): string {
  switch (status) {
    case 'DONE':
      return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200'
    case 'IN_PROGRESS':
      return 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200'
    case 'PENDING':
      return 'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200'
    case 'CANCELLED':
      return 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200'
    default:
      return 'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200'
  }
}

export function getMachineLabel(machine: string): string {
  const labels: Record<string, string> = {
    'P20000': 'P20000',
    'MACHINE_9900': '9900',
    'MACHINE_80600': '80600',
    'SUMMA': 'SUMMA',
    'IECHO': 'IECHO',
    'OTHER': 'Outro',
  }
  return labels[machine] || machine
}

export function parseMachine(machine: string): string {
  const normalized = machine.toUpperCase().trim()
  if (normalized.includes('P20000')) return 'P20000'
  if (normalized.includes('9900')) return 'MACHINE_9900'
  if (normalized.includes('80600')) return 'MACHINE_80600'
  if (normalized.includes('SUMMA')) return 'SUMMA'
  if (normalized.includes('IECHO')) return 'IECHO'
  if (normalized.includes('P2000')) return 'P20000'
  return 'OTHER'
}

export function parsePriority(priority: string): 'HIGH' | 'MEDIUM' | 'LOW' {
  const normalized = priority.toLowerCase().trim()
  if (normalized.includes('elevada') || normalized.includes('alta') || normalized.includes('high')) return 'HIGH'
  if (normalized.includes('baixa') || normalized.includes('low')) return 'LOW'
  return 'MEDIUM'
}

export function parseStatus(status: string): 'PENDING' | 'IN_PROGRESS' | 'DONE' | 'CANCELLED' {
  const normalized = status.toUpperCase().trim()
  if (normalized === 'OK' || normalized === 'DONE' || normalized === 'CONCLUÍDO') return 'DONE'
  if (normalized === 'EM ANDAMENTO' || normalized === 'IN_PROGRESS') return 'IN_PROGRESS'
  if (normalized === 'CANCELADO' || normalized === 'CANCELLED') return 'CANCELLED'
  return 'PENDING'
}

export function parseDate(dateStr: string): Date | null {
  if (!dateStr) return null

  // Try DD/MM/YYYY
  const parts = dateStr.split(/[\/\-]/)
  if (parts.length === 3) {
    const day = parseInt(parts[0], 10)
    const month = parseInt(parts[1], 10) - 1
    let year = parseInt(parts[2], 10)

    // Fix year if it's 2 digits or clearly wrong
    if (year < 100) year += 2000
    if (year < 2020) year = 2026 // Default to 2026 for old dates

    const date = new Date(year, month, day)
    if (!isNaN(date.getTime())) return date
  }

  // Try ISO format
  const isoDate = new Date(dateStr)
  if (!isNaN(isoDate.getTime())) return isoDate

  return null
}

export function generateWorkOrderNumber(): string {
  const now = new Date()
  const year = now.getFullYear().toString().slice(-2)
  const month = (now.getMonth() + 1).toString().padStart(2, '0')
  const random = Math.floor(Math.random() * 10000).toString().padStart(4, '0')
  return `${year}${month}${random}`
}