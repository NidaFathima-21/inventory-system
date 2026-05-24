'use client'

import { use, useEffect, useState, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { formatDistanceToNow, differenceInSeconds } from 'date-fns'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'

type Reservation = {
  id: string
  status: 'PENDING' | 'CONFIRMED' | 'RELEASED'
  quantity: number
  expiresAt: string
  confirmedAt: string | null
  releasedAt: string | null
  product: { name: string; sku: string; imageUrl: string | null }
  warehouse: { name: string; location: string }
}

function CountdownTimer({ expiresAt, onExpired }: { expiresAt: string; onExpired: () => void }) {
  const [seconds, setSeconds] = useState(() =>
    Math.max(0, differenceInSeconds(new Date(expiresAt), new Date()))
  )

  useEffect(() => {
    if (seconds <= 0) { onExpired(); return }
    const t = setInterval(() => {
      setSeconds((s) => {
        if (s <= 1) { clearInterval(t); onExpired(); return 0 }
        return s - 1
      })
    }, 1000)
    return () => clearInterval(t)
  }, [expiresAt])

  const mins = Math.floor(seconds / 60)
  const secs = seconds % 60
  const isUrgent = seconds < 60
  const isExpiring = seconds < 300

  return (
    <div className={`relative rounded-2xl p-8 text-center border-2 transition-all duration-500 ${
      isUrgent 
        ? 'border-red-300 bg-gradient-to-br from-red-50 to-orange-50 shadow-lg shadow-red-200/50' 
        : isExpiring
        ? 'border-amber-300 bg-gradient-to-br from-amber-50 to-yellow-50 shadow-lg shadow-amber-200/30'
        : 'border-emerald-300 bg-gradient-to-br from-emerald-50 to-green-50 shadow-lg shadow-emerald-200/30'
    }`}>
      <p className={`text-xs font-semibold uppercase tracking-widest mb-3 ${
        isUrgent ? 'text-red-600' : isExpiring ? 'text-amber-600' : 'text-emerald-600'
      }`}>
        ⏱️ Time remaining
      </p>
      <p className={`text-6xl font-mono font-bold tabular-nums ${
        isUrgent ? 'text-red-600 animate-pulse' : isExpiring ? 'text-amber-600' : 'text-emerald-600'
      }`}>
        {String(mins).padStart(2, '0')}:{String(secs).padStart(2, '0')}
      </p>
      {isUrgent && <p className="text-sm text-red-600 mt-3 font-semibold">⚠️ Complete checkout quickly!</p>}
    </div>
  )
}

export default function ReservationPage({ params }: { params: Promise<{ id: string }> }) {
  // ✅ Unwrap params with React.use() — required in Next.js 15+
  const { id } = use(params)
  
  const router = useRouter()
  const [reservation, setReservation] = useState<Reservation | null>(null)
  const [loading, setLoading] = useState(true)
  const [acting, setActing] = useState(false)

  const fetchReservation = useCallback(async () => {
    const res = await fetch(`/api/reservations/${id}`)
    const json = await res.json()
    if (json.success) setReservation(json.data)
    setLoading(false)
  }, [id])

  useEffect(() => { fetchReservation() }, [fetchReservation])

  async function handleConfirm() {
    setActing(true)
    const idempotencyKey = crypto.randomUUID()
    try {
      const res = await fetch(`/api/reservations/${id}/confirm`, {
        method: 'POST',
        headers: { 'idempotency-key': idempotencyKey },
      })
      const json = await res.json()

      if (res.status === 410) {
        toast.error('Your reservation expired before payment could complete.')
        await fetchReservation()
        return
      }

      if (!res.ok) {
        toast.error(json.error ?? 'Confirmation failed')
        return
      }

      toast.success('Purchase confirmed! Thank you.')
      setReservation(json.data)
    } finally {
      setActing(false)
    }
  }

  async function handleRelease() {
    setActing(true)
    try {
      const res = await fetch(`/api/reservations/${id}/release`, {
        method: 'POST',
      })
      const json = await res.json()
      if (!res.ok) { toast.error(json.error ?? 'Release failed'); return }
      toast.info('Reservation cancelled. Units returned to stock.')
      setReservation(json.data)
    } finally {
      setActing(false)
    }
  }

  function handleExpired() {
    toast.warning('Time is up — your reservation has expired.')
    fetchReservation()
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-black" />
      </div>
    )
  }

  if (!reservation) {
    return <div className="text-center py-16 text-gray-400">Reservation not found.</div>
  }

  const isPending = reservation.status === 'PENDING'
  const isConfirmed = reservation.status === 'CONFIRMED'
  const isReleased = reservation.status === 'RELEASED'

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-lg mx-auto px-4">
        <Button variant="ghost" onClick={() => router.push('/')} className="mb-4 -ml-2">
          ← Back to products
        </Button>

      <h1 className="text-3xl font-black text-gray-900 mb-6 tracking-tight">Checkout</h1>

      <Card>
        {reservation.product.imageUrl && (
          <img
            src={reservation.product.imageUrl}
            alt={reservation.product.name}
            className="w-full h-48 object-cover rounded-t-lg"
          />
        )}
        <CardHeader className="pb-2">
          <div className="flex items-start justify-between">
            <CardTitle className="text-lg">{reservation.product.name}</CardTitle>
            <Badge
              variant={isConfirmed ? 'default' : isReleased ? 'destructive' : 'secondary'}
              className="capitalize"
            >
              {reservation.status.toLowerCase()}
            </Badge>
          </div>
          <p className="text-sm text-gray-500 font-mono">{reservation.product.sku}</p>
        </CardHeader>

        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <p className="text-gray-400 text-xs uppercase tracking-wide">Warehouse</p>
              <p className="font-medium">{reservation.warehouse.name}</p>
              <p className="text-gray-400 text-xs">{reservation.warehouse.location}</p>
            </div>
            <div>
              <p className="text-gray-400 text-xs uppercase tracking-wide">Quantity</p>
              <p className="font-medium">{reservation.quantity} unit{reservation.quantity > 1 ? 's' : ''}</p>
            </div>
          </div>

          <Separator />

          {isPending && (
            <>
              <CountdownTimer expiresAt={reservation.expiresAt} onExpired={handleExpired} />
              <div className="flex gap-3">
                <Button className="flex-1" onClick={handleConfirm} disabled={acting}>
                  {acting ? 'Processing...' : '✓ Confirm Purchase'}
                </Button>
                <Button variant="outline" onClick={handleRelease} disabled={acting}>
                  Cancel
                </Button>
              </div>
            </>
          )}

          {isConfirmed && (
            <div className="bg-green-50 border border-green-200 rounded-lg p-4 text-center">
              <p className="text-2xl mb-1">🎉</p>
              <p className="font-semibold text-green-800">Purchase confirmed!</p>
              <p className="text-sm text-green-600 mt-1">
                Confirmed {formatDistanceToNow(new Date(reservation.confirmedAt!), { addSuffix: true })}
              </p>
              <Button variant="outline" className="mt-3" onClick={() => router.push('/')}>
                Continue shopping
              </Button>
            </div>
          )}

          {isReleased && (
            <div className="bg-gray-50 border border-gray-200 rounded-lg p-4 text-center">
              <p className="text-2xl mb-1">🔓</p>
              <p className="font-semibold text-gray-700">Reservation released</p>
              <p className="text-sm text-gray-500 mt-1">
                The units have been returned to available stock.
              </p>
              <Button variant="outline" className="mt-3" onClick={() => router.push('/')}>
                Back to products
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
      </div>
    </div>
  )
}