import { z } from 'zod'

// Work Order Schemas
const materialItemSchema = z.object({
  id: z.string().cuid().optional(),
  name: z.string().min(1),
  type: z.enum(['PAPER', 'VINYL', 'CANVAS', 'BACKLIT', 'FABRIC', 'OTHER']),
  widthMeters: z.number().min(0).default(0),
  lengthMeters: z.number().min(0).default(0),
  totalMeters: z.number().min(0).default(0),
  usedMeters: z.number().min(0).default(0),
  unit: z.enum(['METERS']).default('METERS'),
  costPerMeter: z.number().min(0).optional(),
  supplier: z.string().optional(),
  rollId: z.string().cuid().optional(),
})

const rollItemSchema = z.object({
  id: z.string().cuid().optional(),
  rollNumber: z.string().min(1),
  initialMeters: z.number().min(0).default(0),
  currentMeters: z.number().min(0).default(0),
  status: z.enum(['ACTIVE', 'FINISHED', 'ARCHIVED']).default('ACTIVE'),
  location: z.string().optional(),
  notes: z.string().optional(),
})

export const workOrderCreateSchema = z.object({
  workOrderNumber: z.string().min(1, 'Número da ficha é obrigatório').max(50),
  machine: z.enum(['P20000', 'MACHINE_9900', 'MACHINE_80600', 'SUMMA', 'IECHO', 'OTHER']),
  client: z.string().min(1, 'Cliente é obrigatório').max(200),
  dueDate: z.string().refine((val) => !isNaN(Date.parse(val)), 'Data inválida'),
  description: z.string().min(1, 'Descrição é obrigatória').max(1000),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH']).default('MEDIUM'),
  finishType: z.string().max(200).optional(),
  finishes: z.string().max(500).optional(),
  formats: z.string().max(500).optional(),
  notes: z.string().max(1000).optional(),
  status: z.enum(['PENDING', 'IN_PROGRESS', 'DONE', 'CANCELLED']).default('PENDING'),
  materials: z.array(materialItemSchema).optional(),
  rolls: z.array(rollItemSchema).optional(),
})

export const workOrderUpdateSchema = workOrderCreateSchema.partial().omit({ workOrderNumber: true })

export const workOrderStatusSchema = z.object({
  status: z.enum(['PENDING', 'IN_PROGRESS', 'DONE', 'CANCELLED']),
})

// Material Schemas
export const materialCreateSchema = z.object({
  name: z.string().min(1, 'Nome do material é obrigatório').max(200),
  type: z.enum(['PAPER', 'VINYL', 'CANVAS', 'BACKLIT', 'FABRIC', 'OTHER']),
  widthMeters: z.number().min(0, 'Largura deve ser positiva').default(0),
  lengthMeters: z.number().min(0, 'Comprimento deve ser positivo').default(0),
  totalMeters: z.number().min(0).default(0),
  usedMeters: z.number().min(0, 'Metros utilizados não pode ser negativo').default(0),
  unit: z.enum(['METERS']).default('METERS'),
  costPerMeter: z.number().min(0).optional(),
  supplier: z.string().max(200).optional(),
  workOrderId: z.string().cuid('ID da ordem de trabalho inválido').optional(),
  rollId: z.string().cuid().optional(),
}).refine((data) => data.usedMeters <= data.totalMeters, {
  message: 'Metros utilizados não pode exceder metros totais',
  path: ['usedMeters'],
})

export const materialUpdateSchema = z.object({
  name: z.string().min(1, 'Nome do material é obrigatório').max(200).optional(),
  type: z.enum(['PAPER', 'VINYL', 'CANVAS', 'BACKLIT', 'FABRIC', 'OTHER']).optional(),
  widthMeters: z.number().min(0, 'Largura deve ser positiva').optional(),
  lengthMeters: z.number().min(0, 'Comprimento deve ser positivo').optional(),
  totalMeters: z.number().min(0).optional(),
  usedMeters: z.number().min(0, 'Metros utilizados não pode ser negativo').optional(),
  unit: z.enum(['METERS', 'SQUARE_METERS']).optional(),
  costPerMeter: z.number().min(0).optional(),
  supplier: z.string().max(200).optional(),
  rollId: z.string().cuid().optional(),
}).refine((data) => {
  if (data.usedMeters !== undefined && data.totalMeters !== undefined) {
    return data.usedMeters <= data.totalMeters
  }
  return true
}, {
  message: 'Metros utilizados não pode exceder metros totais',
  path: ['usedMeters'],
})

// Roll Schemas
export const rollCreateSchema = z.object({
  rollNumber: z.string().min(1, 'Número do rolo é obrigatório').max(50),
  materialId: z.string().cuid('ID do material inválido'),
  workOrderId: z.string().cuid('ID da ordem de trabalho inválido'),
  initialMeters: z.number().min(0).default(0),
  currentMeters: z.number().min(0).default(0),
  status: z.enum(['ACTIVE', 'FINISHED', 'ARCHIVED']).default('ACTIVE'),
  location: z.string().max(200).optional(),
  notes: z.string().max(500).optional(),
}).refine((data) => data.currentMeters <= data.initialMeters, {
  message: 'Metros atuais não pode exceder metros iniciais',
  path: ['currentMeters'],
})

export const rollUpdateSchema = z.object({
  rollNumber: z.string().min(1, 'Número do rolo é obrigatório').max(50).optional(),
  initialMeters: z.number().min(0).optional(),
  currentMeters: z.number().min(0).optional(),
  status: z.enum(['ACTIVE', 'FINISHED', 'ARCHIVED']).optional(),
  location: z.string().max(200).optional(),
  notes: z.string().max(500).optional(),
}).refine((data) => {
  if (data.currentMeters !== undefined && data.initialMeters !== undefined) {
    return data.currentMeters <= data.initialMeters
  }
  return true
}, {
  message: 'Metros atuais não pode exceder metros iniciais',
  path: ['currentMeters'],
})

// Query Schemas
export const workOrderQuerySchema = z.object({
  page: z.coerce.number().min(1).default(1),
  limit: z.coerce.number().min(1).max(100).default(20),
  search: z.string().optional(),
  status: z.enum(['PENDING', 'IN_PROGRESS', 'DONE', 'CANCELLED']).optional(),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH']).optional(),
  machine: z.enum(['P20000', 'MACHINE_9900', 'MACHINE_80600', 'SUMMA', 'IECHO', 'OTHER']).optional(),
  client: z.string().optional(),
  dateFrom: z.string().optional(),
  dateTo: z.string().optional(),
  sortBy: z.enum(['createdAt', 'dueDate', 'client', 'priority', 'status']).default('dueDate'),
  sortOrder: z.enum(['asc', 'desc']).default('asc'),
})

export const materialQuerySchema = z.object({
  page: z.coerce.number().min(1).default(1),
  limit: z.coerce.number().min(1).max(100).default(20),
  search: z.string().optional(),
  type: z.enum(['PAPER', 'VINYL', 'CANVAS', 'BACKLIT', 'FABRIC', 'OTHER']).optional(),
  workOrderId: z.string().cuid().optional(),
  lowStock: z.coerce.boolean().default(false),
})

export const rollQuerySchema = z.object({
  page: z.coerce.number().min(1).default(1),
  limit: z.coerce.number().min(1).max(100).default(20),
  search: z.string().optional(),
  status: z.enum(['ACTIVE', 'FINISHED', 'ARCHIVED']).optional(),
  workOrderId: z.string().cuid().optional(),
  materialId: z.string().cuid().optional(),
})

// Stock Material Schemas
export const stockMaterialCreateSchema = z.object({
  name: z.string().min(1, 'Nome é obrigatório').max(200),
  type: z.enum(['PAPER', 'VINYL', 'CANVAS', 'BACKLIT', 'FABRIC', 'OTHER']),
  widthMeters: z.number().min(0).default(0),
  lengthMeters: z.number().min(0).default(0),
  totalMeters: z.number().min(0).default(0),
  usedMeters: z.number().min(0).default(0),
  unit: z.enum(['METERS']).default('METERS'),
  location: z.string().max(200).optional(),
  minStock: z.number().min(0).default(3),
  finishes: z.string().max(500).optional(),
  notes: z.string().max(1000).optional(),
  isActive: z.boolean().default(true),
}).refine((data) => data.usedMeters <= data.totalMeters, {
  message: 'Metros utilizados não pode exceder metros totais',
  path: ['usedMeters'],
})

export const stockMaterialUpdateSchema = z.object({
  name: z.string().min(1, 'Nome é obrigatório').max(200).optional(),
  type: z.enum(['PAPER', 'VINYL', 'CANVAS', 'BACKLIT', 'FABRIC', 'OTHER']).optional(),
  widthMeters: z.number().min(0).optional(),
  lengthMeters: z.number().min(0).optional(),
  totalMeters: z.number().min(0).optional(),
  usedMeters: z.number().min(0).optional(),
  unit: z.enum(['METERS']).optional(),
  location: z.string().max(200).optional(),
  minStock: z.number().min(0).optional(),
  finishes: z.string().max(500).optional(),
  notes: z.string().max(1000).optional(),
  isActive: z.boolean().optional(),
}).refine((data) => {
  if (data.usedMeters !== undefined && data.totalMeters !== undefined) {
    return data.usedMeters <= data.totalMeters
  }
  return true
}, {
  message: 'Metros utilizados não pode exceder metros totais',
  path: ['usedMeters'],
})

export const stockMaterialQuerySchema = z.object({
  page: z.coerce.number().min(1).default(1),
  limit: z.coerce.number().min(1).max(100).default(20),
  search: z.string().optional(),
  type: z.enum(['PAPER', 'VINYL', 'CANVAS', 'BACKLIT', 'FABRIC', 'OTHER']).optional(),
  isActive: z.coerce.boolean().optional(),
  lowStock: z.coerce.boolean().default(false),
})

// Types
export type WorkOrderCreate = z.infer<typeof workOrderCreateSchema>
export type WorkOrderUpdate = z.infer<typeof workOrderUpdateSchema>
export type WorkOrderStatus = z.infer<typeof workOrderStatusSchema>
export type MaterialCreate = z.infer<typeof materialCreateSchema>
export type MaterialUpdate = z.infer<typeof materialUpdateSchema>
export type RollCreate = z.infer<typeof rollCreateSchema>
export type RollUpdate = z.infer<typeof rollUpdateSchema>
export type WorkOrderQuery = z.infer<typeof workOrderQuerySchema>
export type MaterialQuery = z.infer<typeof materialQuerySchema>
export type RollQuery = z.infer<typeof rollQuerySchema>
export type StockMaterialCreate = z.infer<typeof stockMaterialCreateSchema>
export type StockMaterialUpdate = z.infer<typeof stockMaterialUpdateSchema>
export type StockMaterialQuery = z.infer<typeof stockMaterialQuerySchema>