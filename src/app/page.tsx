'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

type StockEntry = {
  warehouseId: string
  warehouseName: string
  warehouseLocation: string
  total: number
  reserved: number
  available: number
}

type Product = {
  id: string
  name: string
  sku: string
  description: string | null
  imageUrl: string | null
  stock: StockEntry[]
}

export default function ProductsPage() {
  const router = useRouter()
  const [products, setProducts] = useState<Product[]>([])
  const [loading, setLoading] = useState(true)
  const [reserving, setReserving] = useState<string | null>(null)

  async function fetchProducts() {
    const res = await fetch('/api/products')
    const json = await res.json()
    setProducts(json.data ?? [])
    setLoading(false)
  }

  useEffect(() => {
    async function loadProducts() {
      await fetchProducts()
    }

    void loadProducts()
    const interval = setInterval(fetchProducts, 15000)
    return () => clearInterval(interval)
  }, [])

  async function handleReserve(productId: string, warehouseId: string) {
    const key = `${productId}-${warehouseId}`
    setReserving(key)
    const idempotencyKey = crypto.randomUUID()

    try {
      const res = await fetch('/api/reservations', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'idempotency-key': idempotencyKey,
        },
        body: JSON.stringify({ productId, warehouseId, quantity: 1 }),
      })

      const json = await res.json()

      if (res.status === 409) {
        toast.error('Out of stock — someone else just grabbed the last unit!')
        await fetchProducts()
        return
      }

      if (!res.ok) {
        toast.error(json.error ?? 'Reservation failed')
        return
      }

      toast.success('Reserved! Redirecting to checkout...')
      router.push(`/reservation/${json.data.id}`)
    } catch {
      toast.error('Network error, please try again')
    } finally {
      setReserving(null)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-black" />
      </div>
    )
  }

  const totalProducts = products.length
  const totalWarehouses = new Set(products.flatMap(p => p.stock.map(s => s.warehouseId))).size
  const totalAvailable = products.reduce((sum, p) => sum + p.stock.reduce((s, st) => s + st.available, 0), 0)

  return (
    <div>
      {/* Hero Section */}
      <div className="mb-10">
        <div className="inline-flex items-center gap-2 bg-gray-900 text-white text-xs font-semibold px-4 py-2 rounded-full mb-5 shadow-md">
          <span>🏭</span>
          <span>Multi-Warehouse Fulfillment</span>
        </div>
        <h1 className="text-5xl font-black tracking-tight text-gray-900 mb-4" style={{letterSpacing: '-0.03em'}}>
          Reserve your product
        </h1>
        <p className="text-gray-500 text-lg max-w-xl leading-relaxed">
          Units are held for <span className="font-semibold text-gray-900">10 minutes</span> while you complete checkout. Real-time stock across all warehouses.
        </p>
      </div>

      {/* Stats Bar */}
      <div className="grid grid-cols-3 gap-4 mb-10">
        <div className="bg-white border border-gray-200 rounded-xl p-5 shadow-sm">
          <p className="text-gray-500 text-xs font-semibold uppercase tracking-wide mb-1">Total Products</p>
          <p className="text-3xl font-bold text-gray-900">{totalProducts}</p>
        </div>
        <div className="bg-white border border-gray-200 rounded-xl p-5 shadow-sm">
          <p className="text-gray-500 text-xs font-semibold uppercase tracking-wide mb-1">Warehouses</p>
          <p className="text-3xl font-bold text-gray-900">{totalWarehouses}</p>
        </div>
        <div className="bg-white border border-gray-200 rounded-xl p-5 shadow-sm">
          <p className="text-gray-500 text-xs font-semibold uppercase tracking-wide mb-1">Available Units</p>
          <p className="text-3xl font-bold text-emerald-600">{totalAvailable}</p>
        </div>
      </div>

      {/* Product Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {products.map((product) => (
          <div key={product.id} className="group transition-all duration-300 hover:-translate-y-1 hover:shadow-xl">
            <Card className="flex flex-col overflow-hidden h-full bg-white border border-gray-200">
              {/* eslint-disable @next/next/no-img-element */}
              {product.imageUrl && (
                <img
                  src={product.imageUrl}
                  alt={product.name}
                  className="w-full h-48 object-cover group-hover:brightness-105 transition-all duration-300"
                />
              )}
              {/* eslint-enable @next/next/no-img-element */}
              <CardHeader className="pb-2">
                <div className="flex items-start justify-between gap-2">
                  <CardTitle className="text-base leading-snug text-gray-900">{product.name}</CardTitle>
                  <div className="shrink-0 inline-flex items-center gap-1.5 px-2.5 py-1 bg-gradient-to-r from-gray-900 to-gray-700 text-white text-xs font-mono font-semibold rounded-full shadow-sm">
                    {product.sku}
                  </div>
                </div>
                {product.description && (
                  <p className="text-sm text-gray-600 leading-relaxed">{product.description}</p>
                )}
              </CardHeader>

              <CardContent className="flex-1 flex flex-col">
                <p className="text-xs font-semibold text-gray-500 uppercase tracking-widest mb-3">
                  Stock by warehouse
                </p>
                <div className="space-y-4 flex-1">
                  {product.stock.map((s) => (
                    <div key={s.warehouseId}>
                      <div className="flex items-start justify-between gap-3 mb-2">
                        <div className="flex-1">
                          <span className="font-medium text-gray-900">{s.warehouseName}</span>
                          <span className="text-gray-500 text-xs ml-1 block">📍 {s.warehouseLocation}</span>
                        </div>
                      </div>
                      
                      {/* Stock Indicator */}
                      <div className="flex items-center gap-2 mb-2">
                        <div className="flex-1 h-2 bg-gray-100 rounded-full overflow-hidden">
                          <div 
                            className={`h-full rounded-full transition-all duration-300 ${
                              s.available === 0 ? 'bg-red-500 w-0' 
                              : s.available <= 2 ? 'bg-amber-500 w-1/3' 
                              : 'bg-emerald-500 w-full'
                            }`}
                          />
                        </div>
                        <div className={`px-2.5 py-1 rounded-lg text-xs font-semibold flex-shrink-0 ${
                          s.available === 0 
                            ? 'text-red-700 bg-red-50 border border-red-200'
                            : s.available <= 2 
                            ? 'text-amber-700 bg-amber-50 border border-amber-200'
                            : 'text-emerald-700 bg-emerald-50 border border-emerald-200'
                        }`}>
                          {s.available === 0 ? '0' : s.available}
                        </div>
                      </div>

                      {/* Reserve Button */}
                      <button
                        disabled={s.available === 0 || reserving === `${product.id}-${s.warehouseId}`}
                        onClick={() => handleReserve(product.id, s.warehouseId)}
                        className={`w-full py-2.5 px-3 rounded-lg font-semibold text-sm transition-all duration-200 flex items-center justify-center gap-2 ${
                          s.available === 0
                            ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                            : reserving === `${product.id}-${s.warehouseId}`
                            ? 'bg-black text-white hover:bg-gray-900'
                            : 'bg-black text-white hover:bg-gray-900 hover:shadow-lg hover:-translate-y-0.5 active:translate-y-0'
                        }`}
                      >
                        {reserving === `${product.id}-${s.warehouseId}` ? (
                          <>
                            <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                            Holding...
                          </>
                        ) : (
                          <>🛍️ Reserve</>
                        )}
                      </button>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        ))}
      </div>
    </div>
  )
}
