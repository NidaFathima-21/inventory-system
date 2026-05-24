import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { redis } from '@/lib/redis'
import { ok, err } from '@/lib/api-response'

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const idempotencyKey = req.headers.get('idempotency-key')

  if (idempotencyKey) {
    const cached = await redis.get<{ statusCode: number; body: unknown }>(
      `idempotency:${idempotencyKey}`
    )
    if (cached) {
      return Response.json(cached.body, { status: cached.statusCode })
    }
  }

  const reservation = await prisma.reservation.findUnique({ where: { id } })

  if (!reservation) return err('Reservation not found', 404)

  if (reservation.status === 'CONFIRMED') return ok(reservation)

  if (reservation.status === 'RELEASED' || reservation.expiresAt < new Date()) {
    if (reservation.status === 'PENDING' && reservation.expiresAt < new Date()) {
      await prisma.$transaction([
        prisma.reservation.update({
          where: { id },
          data: { status: 'RELEASED', releasedAt: new Date() },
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
    }
    const responseBody = { success: false, error: 'Reservation has expired' }
    if (idempotencyKey) {
      await redis.set(`idempotency:${idempotencyKey}`, { statusCode: 410, body: responseBody }, { ex: 86400 })
    }
    return Response.json(responseBody, { status: 410 })
  }

  const [confirmed] = await prisma.$transaction([
    prisma.reservation.update({
      where: { id },
      data: { status: 'CONFIRMED', confirmedAt: new Date() },
      include: { product: true, warehouse: true },
    }),
    prisma.stock.update({
      where: {
        productId_warehouseId: {
          productId: reservation.productId,
          warehouseId: reservation.warehouseId,
        },
      },
      data: {
        total: { decrement: reservation.quantity },
        reserved: { decrement: reservation.quantity },
      },
    }),
  ])

  const responseBody = { success: true, data: confirmed }
  if (idempotencyKey) {
    await redis.set(`idempotency:${idempotencyKey}`, { statusCode: 200, body: responseBody }, { ex: 86400 })
  }
  return Response.json(responseBody, { status: 200 })
}
