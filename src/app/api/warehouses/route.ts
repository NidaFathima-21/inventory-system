import { prisma } from '@/lib/prisma'
import { ok, err } from '@/lib/api-response'

export async function GET() {
  try {
    const warehouses = await prisma.warehouse.findMany({
      orderBy: { name: 'asc' },
    })
    return ok(warehouses)
  } catch (error) {
    console.error(error)
    return err('Failed to fetch warehouses', 500)
  }
}
