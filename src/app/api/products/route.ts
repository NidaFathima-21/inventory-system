import { prisma } from '@/lib/prisma'
import { ok, err } from '@/lib/api-response'

export async function GET() {
  try {
    const products = await prisma.product.findMany({
      include: {
        stock: {
          include: { warehouse: true },
        },
      },
      orderBy: { createdAt: 'asc' },
    })

    const result = products.map((p) => ({
      id: p.id,
      name: p.name,
      sku: p.sku,
      description: p.description,
      imageUrl: p.imageUrl,
      stock: p.stock.map((s) => ({
        warehouseId: s.warehouseId,
        warehouseName: s.warehouse.name,
        warehouseLocation: s.warehouse.location,
        total: s.total,
        reserved: s.reserved,
        available: s.total - s.reserved,
      })),
    }))

    return ok(result)
  } catch (error) {
    console.error(error)
    return err('Failed to fetch products', 500)
  }
}
