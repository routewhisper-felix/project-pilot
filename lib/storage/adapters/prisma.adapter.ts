/**
 * Prisma database adapter implementation
 * 
 * Implements StorageAdapter using Prisma Client.
 * Uses Prisma relations for joins and handles transactions for complex operations.
 */

import type { StorageAdapter } from '../storage.interface'
import type {
  User,
  Business,
  BusinessModule,
  CreateUserInput,
  CreateBusinessInput,
  CreateModuleInput,
} from '../types'

/**
 * Prisma Client type definition
 * Since Prisma Client is dynamically imported, we use a minimal interface
 */
interface PrismaClientType {
  user: {
    findUnique: (args: { where: { id: string } }) => Promise<unknown>
    create: (args: { data: unknown }) => Promise<unknown>
  }
  business: {
    findMany: (args: { where: { userId: string } }) => Promise<unknown[]>
    findUnique: (args: { where: { id: string } }) => Promise<unknown>
    create: (args: { data: unknown }) => Promise<unknown>
    update: (args: { where: { id: string }; data: unknown }) => Promise<unknown>
    delete: (args: { where: { id: string } }) => Promise<unknown>
  }
  businessModule: {
    findMany: (args: { where: { businessId: string } }) => Promise<unknown[]>
    create: (args: { data: unknown }) => Promise<unknown>
    update: (args: { where: { id: string }; data: unknown }) => Promise<unknown>
    delete: (args: { where: { id: string } }) => Promise<unknown>
  }
  $connect: () => Promise<void>
}

type PrismaClientConstructor = new () => PrismaClientType

// Dynamic import for Prisma Client to handle cases where it's not installed yet
let PrismaClient: PrismaClientConstructor | null = null
let prismaInstance: PrismaClientType | null = null

async function getPrismaClient(): Promise<PrismaClientType | null> {
  if (typeof window !== 'undefined') {
    // Client-side: Prisma Client should not be used directly
    // Use API routes instead
    return null
  }

  if (!PrismaClient) {
    try {
      // Dynamic import using Function to avoid TypeScript compile-time analysis
      const importPrisma = new Function('return import("@prisma/client")')
      const prismaModule = await importPrisma() as { PrismaClient: PrismaClientConstructor }
      PrismaClient = prismaModule.PrismaClient
    } catch {
      // Prisma Client not installed or not generated yet
      // Return null instead of throwing to allow graceful fallback
      return null
    }
  }

  if (!PrismaClient) {
    return null
  }

  if (!prismaInstance) {
    prismaInstance = new PrismaClient()
  }

  return prismaInstance
}

export class PrismaAdapter implements StorageAdapter {
  private prisma: PrismaClientType | null

  constructor(prisma?: PrismaClientType) {
    this.prisma = prisma ?? null
  }

  async isAvailable(): Promise<boolean> {
    if (typeof window !== 'undefined') {
      return false // Prisma Client cannot be used on the client side
    }

    try {
      const prisma = this.prisma || (await getPrismaClient())
      if (!prisma) {
        return false
      }
      await prisma.$connect()
      return true
    } catch {
      return false
    }
  }

  private async getPrisma(): Promise<PrismaClientType> {
    if (this.prisma) {
      return this.prisma
    }
    const prisma = await getPrismaClient()
    if (!prisma) {
      throw new Error(
        'Prisma Client is not available. Please run "npx prisma generate" to generate the client.'
      )
    }
    return prisma
  }

  // User operations
  async getUser(userId: string): Promise<User | null> {
    const prisma = await this.getPrisma()
    const user = await prisma.user.findUnique({
      where: { id: userId },
    })
    return user as User | null
  }

  async createUser(user: CreateUserInput): Promise<User> {
    const prisma = await this.getPrisma()
    const newUser = await prisma.user.create({
      data: user,
    })
    return newUser as User
  }

  // Business operations
  async getBusinesses(userId: string): Promise<Business[]> {
    const prisma = await this.getPrisma()
    const businesses = await prisma.business.findMany({
      where: { userId },
    })
    return businesses as Business[]
  }

  async getBusiness(businessId: string): Promise<Business | null> {
    const prisma = await this.getPrisma()
    const business = await prisma.business.findUnique({
      where: { id: businessId },
    })
    return business as Business | null
  }

  async createBusiness(business: CreateBusinessInput): Promise<Business> {
    const prisma = await this.getPrisma()
    const newBusiness = await prisma.business.create({
      data: business,
    })
    return newBusiness as Business
  }

  async updateBusiness(businessId: string, updates: Partial<Business>): Promise<Business> {
    const prisma = await this.getPrisma()
    const updated = await prisma.business.update({
      where: { id: businessId },
      data: updates,
    })
    return updated as Business
  }

  async deleteBusiness(businessId: string): Promise<void> {
    const prisma = await this.getPrisma()
    // Cascade delete will handle related modules
    await prisma.business.delete({
      where: { id: businessId },
    })
  }

  // Module operations
  async getModules(businessId: string): Promise<BusinessModule[]> {
    const prisma = await this.getPrisma()
    const modules = await prisma.businessModule.findMany({
      where: { businessId },
    })
    return modules as BusinessModule[]
  }

  async addModule(businessId: string, module: CreateModuleInput): Promise<BusinessModule> {
    const prisma = await this.getPrisma()
    const newModule = await prisma.businessModule.create({
      data: {
        ...module,
        businessId,
      },
    })
    return newModule as BusinessModule
  }

  async updateModule(moduleId: string, updates: Partial<BusinessModule>): Promise<BusinessModule> {
    const prisma = await this.getPrisma()
    const updated = await prisma.businessModule.update({
      where: { id: moduleId },
      data: updates,
    })
    return updated as BusinessModule
  }

  async deleteModule(moduleId: string): Promise<void> {
    const prisma = await this.getPrisma()
    await prisma.businessModule.delete({
      where: { id: moduleId },
    })
  }
}

