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
  unit: z.enum(['METERS', 'SQUARE_METERS']).default('METERS'),
  costPerMeter: z.number().min(0).optional(),
  supplier: z.string().optional(),
  rollId: z.string().cuid().optional(),
  // Novos campos por linha: formato e acabamento
  format: z.string().max(50).optional(),  // Ex: "50x70", "60x90"
  finish: z.string().max(100).optional(), // Ex: "Aparado", "PVC 5mm"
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

// Helper to parse JSON array string
const jsonArrayString = z.string().transform((val) => {
  try {
    const parsed = JSON.parse(val)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    // If not valid JSON, treat as comma-separated
    return val.split(',').map(s => s.trim()).filter(Boolean)
  }
})

const machineEnum = z.enum(['P20000', 'MACHINE_9900', 'MACHINE_80600', 'SUMMA', 'IECHO', 'OTHER'])

export const workOrderCreateSchema = z.object({
  workOrderNumber: z.string().min(1, 'Número da ficha é obrigatório').max(50),
  machines: z.array(machineEnum).min(1, 'Pelo menos uma máquina é obrigatória').default(['P20000']),
  client: z.string().min(1, 'Cliente é obrigatório').max(200),
  dueDate: z.string().refine((val) => !isNaN(Date.parse(val)), 'Data inválida'),
  description: z.string().min(1, 'Descrição é obrigatória').max(1000),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH']).default('MEDIUM'),
  finishType: z.string().max(200).optional(),
  finishes: z.array(z.string().max(100)).default([]),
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
  unit: z.enum(['METERS', 'SQUARE_METERS']).default('METERS'),
  costPerMeter: z.number().min(0).optional(),
  supplier: z.string().max(200).optional(),
  workOrderId: z.string().cuid('ID da ordem de trabalho inválido').optional(),
  rollId: z.string().cuid().optional(),
  // Novos campos por linha: formato e acabamento
  format: z.string().max(50).optional(),
  finish: z.string().max(100).optional(),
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
  // Novos campos por linha: formato e acabamento
  format: z.string().max(50).optional(),
  finish: z.string().max(100).optional(),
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

// Stock Finish Roll Schemas
export const stockFinishRollCreateSchema = z.object({
  material: z.string().min(1, 'Material é obrigatório').max(200),
  widthCm: z.number().min(0, 'Medida deve ser positiva').default(0),
  lengthMeters: z.number().min(0, 'Comprimento deve ser positivo').default(0),
  quantity: z.number().int().min(0, 'Quantidade não pode ser negativa').default(0),
  unit: z.enum(['ROLOS']).default('ROLOS'),
  costPerRoll: z.number().min(0).optional(),
  supplier: z.string().max(200).optional(),
  location: z.string().max(200).optional(),
  minStock: z.number().int().min(0).default(5),
  notes: z.string().max(1000).optional(),
  isActive: z.boolean().default(true),
})

export const stockFinishRollUpdateSchema = z.object({
  material: z.string().min(1, 'Material é obrigatório').max(200).optional(),
  widthCm: z.number().min(0, 'Medida deve ser positiva').optional(),
  lengthMeters: z.number().min(0, 'Comprimento deve ser positivo').optional(),
  quantity: z.number().int().min(0, 'Quantidade não pode ser negativa').optional(),
  unit: z.enum(['ROLOS']).optional(),
  costPerRoll: z.number().min(0).optional(),
  supplier: z.string().max(200).optional(),
  location: z.string().max(200).optional(),
  minStock: z.number().int().min(0).optional(),
  notes: z.string().max(1000).optional(),
  isActive: z.boolean().optional(),
})

export const stockFinishRollQuerySchema = z.object({
  page: z.coerce.number().min(1).default(1),
  limit: z.coerce.number().min(1).max(100).default(20),
  search: z.string().optional(),
  isActive: z.coerce.boolean().optional(),
  lowStock: z.coerce.boolean().default(false),
  sortBy: z.enum(['createdAt', 'material', 'quantity', 'widthCm']).default('createdAt'),
  sortOrder: z.enum(['asc', 'desc']).default('desc'),
})

// Stock Finish Plate Schemas
export const stockFinishPlateCreateSchema = z.object({
  material: z.string().min(1, 'Material é obrigatório').max(200),
  widthCm: z.number().min(0, 'Largura deve ser positiva').default(0),
  heightCm: z.number().min(0, 'Altura deve ser positiva').default(0),
  quantity: z.number().int().min(0, 'Quantidade não pode ser negativa').default(0),
  unit: z.enum(['PLACAS']).default('PLACAS'),
  costPerPlate: z.number().min(0).optional(),
  supplier: z.string().max(200).optional(),
  location: z.string().max(200).optional(),
  minStock: z.number().int().min(0).default(5),
  notes: z.string().max(1000).optional(),
  isActive: z.boolean().default(true),
})

export const stockFinishPlateUpdateSchema = z.object({
  material: z.string().min(1, 'Material é obrigatório').max(200).optional(),
  widthCm: z.number().min(0, 'Largura deve ser positiva').optional(),
  heightCm: z.number().min(0, 'Altura deve ser positiva').optional(),
  quantity: z.number().int().min(0, 'Quantidade não pode ser negativa').optional(),
  unit: z.enum(['PLACAS']).optional(),
  costPerPlate: z.number().min(0).optional(),
  supplier: z.string().max(200).optional(),
  location: z.string().max(200).optional(),
  minStock: z.number().int().min(0).optional(),
  notes: z.string().max(1000).optional(),
  isActive: z.boolean().optional(),
})

export const stockFinishPlateQuerySchema = z.object({
  page: z.coerce.number().min(1).default(1),
  limit: z.coerce.number().min(1).max(100).default(20),
  search: z.string().optional(),
  isActive: z.coerce.boolean().optional(),
  lowStock: z.coerce.boolean().default(false),
  sortBy: z.enum(['createdAt', 'material', 'quantity', 'widthCm']).default('createdAt'),
  sortOrder: z.enum(['asc', 'desc']).default('desc'),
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
export type StockFinishRollCreate = z.infer<typeof stockFinishRollCreateSchema>
export type StockFinishRollUpdate = z.infer<typeof stockFinishRollUpdateSchema>
export type StockFinishRollQuery = z.infer<typeof stockFinishRollQuerySchema>
export type StockFinishPlateCreate = z.infer<typeof stockFinishPlateCreateSchema>
export type StockFinishPlateUpdate = z.infer<typeof stockFinishPlateUpdateSchema>
export type StockFinishPlateQuery = z.infer<typeof stockFinishPlateQuerySchema>