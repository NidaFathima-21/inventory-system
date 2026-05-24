import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
  await prisma.reservation.deleteMany()
  await prisma.stock.deleteMany()
  await prisma.product.deleteMany()
  await prisma.warehouse.deleteMany()

  const [delhi, mumbai, bangalore] = await Promise.all([
    prisma.warehouse.create({ data: { name: 'Delhi Hub', location: 'New Delhi, IN' } }),
    prisma.warehouse.create({ data: { name: 'Mumbai Central', location: 'Mumbai, IN' } }),
    prisma.warehouse.create({ data: { name: 'Bangalore Tech Park', location: 'Bengaluru, IN' } }),
  ])

  const products = await Promise.all([
    prisma.product.create({
      data: {
        name: 'Sony WH-1000XM5 Headphones',
        sku: 'SONY-WH1000XM5',
        description: 'Industry-leading noise cancelling wireless headphones',
        imageUrl: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=400',
      },
    }),
    prisma.product.create({
      data: {
        name: 'Apple AirPods Pro (2nd Gen)',
        sku: 'APPLE-APP2',
        description: 'Active Noise Cancellation, Transparency mode, Personalized Spatial Audio',
        imageUrl: 'https://images.unsplash.com/photo-1588423771073-b8903fbb85b5?w=400',
      },
    }),
    prisma.product.create({
      data: {
        name: 'Samsung Galaxy S24 Ultra',
        sku: 'SAMSNG-S24U',
        description: '200MP Camera, S Pen, Titanium Frame',
        imageUrl: 'https://images.unsplash.com/photo-1610945265064-0e34e5519bbf?w=400',
      },
    }),
    prisma.product.create({
      data: {
        name: 'MacBook Air M3',
        sku: 'APPLE-MBA-M3',
        description: '13-inch, 8GB RAM, 256GB SSD, Midnight',
        imageUrl: 'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?w=400',
      },
    }),
    prisma.product.create({
      data: {
        name: 'Dyson V15 Detect',
        sku: 'DYSON-V15',
        description: 'Cordless vacuum with laser dust detection',
        imageUrl: 'https://images.unsplash.com/photo-1558317374-067fb5f30001?w=400',
      },
    }),
  ])

  const stockData = [
    { productId: products[0].id, warehouseId: delhi.id, total: 3, reserved: 0 },
    { productId: products[0].id, warehouseId: mumbai.id, total: 1, reserved: 0 },
    { productId: products[0].id, warehouseId: bangalore.id, total: 5, reserved: 0 },
    { productId: products[1].id, warehouseId: delhi.id, total: 8, reserved: 0 },
    { productId: products[1].id, warehouseId: mumbai.id, total: 2, reserved: 0 },
    { productId: products[2].id, warehouseId: bangalore.id, total: 4, reserved: 0 },
    { productId: products[2].id, warehouseId: delhi.id, total: 1, reserved: 0 },
    { productId: products[3].id, warehouseId: mumbai.id, total: 3, reserved: 0 },
    { productId: products[3].id, warehouseId: bangalore.id, total: 2, reserved: 0 },
    { productId: products[4].id, warehouseId: delhi.id, total: 6, reserved: 0 },
    { productId: products[4].id, warehouseId: mumbai.id, total: 1, reserved: 0 },
  ]

  await prisma.stock.createMany({ data: stockData })

  console.log(`✅ Seeded: ${products.length} products, 3 warehouses, ${stockData.length} stock records`)
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(() => prisma.$disconnect())
