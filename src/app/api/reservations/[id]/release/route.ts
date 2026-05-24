import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { ok, err } from '@/lib/api-response'

export async function POST(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params

  const reservation = await prisma.reservation.findUnique({ where: { id } })

  if (!reservation) return err('Reservation not found', 404)

  if (reservation.status !== 'PENDING') return ok(reservation)

  const [released] = await prisma.$transaction([
    prisma.reservation.update({
      where: { id },
      data: { status: 'RELEASED', releasedAt: new Date() },
      include: { product: true, warehouse: true },
    }),
    prisma.stock.update({
      where: {
        productId_warehouseId: {
          productId: reservation.productId,
          warehouseId: reservation.warehouseId,
        },
      },
      data: { reserved: { decrement: reservation.quantity } },
    }),
  ])

  return ok(released)
}
