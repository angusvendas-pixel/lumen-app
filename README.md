# Lumen Work Management

Sistema de gestão de ordens de trabalho e materiais para a Lumen.

## Funcionalidades

- **Gestão de Ordens de Trabalho**: Criar, editar, listar e acompanhar ordens de trabalho
- **Controlo de Materiais**: Registo de materiais com cálculo automático de metros totais, usados e restantes
- **Gestão de Rolos**: Acompanhamento de rolos com consumo e stock
- **Dashboard**: Visão geral com estatísticas, ordens em atraso, materiais com stock baixo
- **Importação de Dados**: Script para migrar dados do Excel existente

## Novos Campos Adicionados

- **Metros do Material** (`totalMeters`): Calculado automaticamente (largura × comprimento)
- **Metros Utilizados** (`usedMeters`): Inserido manualmente
- **Metros Restantes** (`remainingMeters`): Calculado automaticamente (total - usado)
- **Número de Rolos** (`Roll` model): Gestão individual de rolos por material

## Stack Tecnológica

- **Frontend**: Next.js 14 (App Router), React 19, TypeScript
- **Styling**: Tailwind CSS
- **Database**: PostgreSQL com Prisma ORM
- **Forms**: React Hook Form + Zod
- **Tables**: TanStack Table
- **Icons**: Lucide React

## Instalação

```bash
# Instalar dependências
npm install

# Configurar base de dados (criar .env com DATABASE_URL)
# Gerar cliente Prisma
npm run prisma:generate

# Criar tabelas na base de dados
npm run prisma:push

# (Opcional) Abrir Prisma Studio
npm run prisma:studio

# Importar dados do Excel (requer PostgreSQL a correr)
npm run db:import

# Iniciar servidor de desenvolvimento
npm run dev
```

## Variáveis de Ambiente

Criar ficheiro `.env` na raiz:

```env
DATABASE_URL="postgresql://user:password@localhost:5432/lumen_db?schema=public"
NEXTAUTH_SECRET="your-secret-key"
NEXTAUTH_URL="http://localhost:3000"
```

## Estrutura do Projeto

```
src/
├── app/                    # App Router pages
│   ├── api/               # API Routes
│   │   ├── work-orders/   # CRUD ordens de trabalho
│   │   ├── materials/     # CRUD materiais
│   │   ├── rolls/         # CRUD rolos
│   │   └── dashboard/     # Estatísticas
│   ├── work-orders/       # Páginas de ordens
│   ├── materials/         # Página de materiais
│   ├── rolls/             # Página de rolos
│   └── page.tsx           # Dashboard
├── components/
│   ├── ui/                # Componentes base (Button, Input, Table, etc.)
│   ├── layout/            # Sidebar, Header
│   └── forms/             # Formulários específicos
├── lib/
│   ├── prisma.ts          # Cliente Prisma
│   ├── utils.ts           # Utilitários
│   └── validations.ts     # Schemas Zod
scripts/
├── import-excel.ts        # Script de importação
prisma/
└── schema.prisma          # Schema da base de dados
```

## Modelos de Dados

### WorkOrder (Ordem de Trabalho)
- `workOrderNumber`: Número único da ficha
- `machine`: Máquina (P20000, 9900, 80600, SUMMA, IECHO)
- `client`: Cliente
- `dueDate`: Data de entrega
- `description`: Descrição do material/trabalho
- `priority`: Prioridade (HIGH, MEDIUM, LOW)
- `status`: Estado (PENDING, IN_PROGRESS, DONE, CANCELLED)
- Relações: materials[], rolls[]

### Material
- `name`: Nome do material
- `type`: Tipo (PAPER, VINYL, CANVAS, BACKLIT, FABRIC, OTHER)
- `widthMeters`: Largura em metros
- `lengthMeters`: Comprimento em metros
- `totalMeters`: **Calculado automaticamente** (width × length)
- `usedMeters`: Metros utilizados (input manual)
- `remainingMeters`: **Calculado automaticamente** (total - used)
- `unit`: Unidade (METERS, SQUARE_METERS)
- `costPerMeter`: Custo por metro (opcional)
- `supplier`: Fornecedor (opcional)

### Roll (Rolo)
- `rollNumber`: Número único do rolo
- `initialMeters`: Metros iniciais
- `currentMeters`: Metros atuais
- `status`: ACTIVE, FINISHED, ARCHIVED
- `location`: Localização
- Relações: material, workOrder

## Cálculos Automáticos

```typescript
// Total = largura × comprimento
totalMeters = widthMeters × lengthMeters

// Restante = total - usado
remainingMeters = Math.max(0, totalMeters - usedMeters)

// % Uso
usagePercentage = (usedMeters / totalMeters) × 100
```

## Importação do Excel

O script `scripts/import-excel.ts` lê o ficheiro `Lista de trabalhos.xlsx` e:
1. Extrai dados de cada linha
2. Cria WorkOrder com status baseado na coluna "Concluído" (OK = DONE)
3. Cria Material baseado na descrição (extrai nome e tipo)
4. Cria Roll padrão (1 rolo por ordem)
5. Calcula metros automaticamente baseado em formatos

## Comandos Úteis

```bash
# Desenvolvimento
npm run dev

# Build produção
npm run build

# Lint
npm run lint

# Prisma
npm run prisma:generate   # Gerar cliente
npm run prisma:push       # Push schema para DB
npm run prisma:studio     # Interface visual

# Importação
npm run db:import         # Importar Excel
```