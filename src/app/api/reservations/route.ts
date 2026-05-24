import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { redis, acquireLock, releaseLock } from '@/lib/redis'
import { CreateReservationSchema } from '@/lib/schemas'
import { err } from '@/lib/api-response'

const TTL_MINUTES = Number(process.env.RESERVATION_TTL_MINUTES ?? 10)

export async function POST(req: NextRequest) {
  const idempotencyKey = req.headers.get('idempotency-key')

  if (idempotencyKey) {
    const cached = await redis.get<{ statusCode: number; body: unknown }>(
      `idempotency:${idempotencyKey}`
    )
    if (cached) {
      return Response.json(cached.body, { status: cached.statusCode })
    }
  }

  const body = await req.json().catch(() => null)
  const parsed = CreateReservationSchema.safeParse(body)
  if (!parsed.success) {
    return err('Invalid request body', 400, parsed.error.flatten())
  }

  const { productId, warehouseId, quantity } = parsed.data
  const lockKey = `stock:${productId}:${warehouseId}`

  const locked = await acquireLock(lockKey)
  if (!locked) {
    return err('Resource is being updated, please retry', 429)
  }

  try {
    const stock = await prisma.stock.findUnique({
      where: { productId_warehouseId: { productId, warehouseId } },
    })

    if (!stock) {
      return err('Stock record not found', 404)
    }

    const available = stock.total - stock.reserved
    if (available < quantity) {
      const responseBody = { success: false, error: 'Insufficient stock available' }
      if (idempotencyKey) {
        await redis.set(`idempotency:${idempotencyKey}`, { statusCode: 409, body: responseBody }, { ex: 86400 })
      }
      return Response.json(responseBody, { status: 409 })
    }

    const expiresAt = new Date(Date.now() + TTL_MINUTES * 60 * 1000)

    const [reservation] = await prisma.$transaction([
      prisma.reservation.create({
        data: {
          productId,
          warehouseId,
          quantity,
          expiresAt,
          status: 'PENDING',
          idempotencyKey,
        },
        include: { product: true, warehouse: true },
      }),
      prisma.stock.update({
        where: { productId_warehouseId: { productId, warehouseId } },
        data: { reserved: { increment: quantity } },
      }),
    ])

    const responseBody = { success: true, data: reservation }
    if (idempotencyKey) {
      await redis.set(`idempotency:${idempotencyKey}`, { statusCode: 201, body: responseBody }, { ex: 86400 })
    }

    return Response.json(responseBody, { status: 201 })
  } finally {
    await releaseLock(lockKey)
  }
}
