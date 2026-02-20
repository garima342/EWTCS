// Supervisor Bed Overview Component
// Epic 1: Nurse Desk Bed Dashboard (US-1.7)
// US-7.2: Added bed history access for correction workflow
// Purpose: Read-only bed status view for supervisors — shows delays,
//   bottleneck beds, and recorded reasons for delay.

'use client'

import { useTransition } from 'react'
import { BedGridStats } from './BedGridStats'
import { BedStatusLegend } from './BedStatusLegend'
import { BottleneckPanel } from './BottleneckPanel'
import { BedCard } from './BedCard'
import { BedHistoryModal } from './BedHistoryModal'
import { Button } from '@/shared/components/ui/button'
import { RefreshCw, History } from 'lucide-react'
import type { BedGridData, BedWithElapsedTime } from '../types/bed'
import type { BedHistoryLogWithCorrections } from '../types/correction'
import { getBedGridData } from '../actions/bed-grid-actions'
import { fetchBedHistory } from '../actions/history-actions'
import { getBedStatistics } from '../lib/utils'
import { useState, useCallback, useMemo } from 'react'

interface SupervisorBedOverviewProps {
  initialData: BedGridData
}

export function SupervisorBedOverview({ initialData }: SupervisorBedOverviewProps) {
  const [data, setData] = useState<BedGridData>(initialData)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [, startTransition] = useTransition()

  // US-7.2: History modal state
  const [historyBed, setHistoryBed] = useState<BedWithElapsedTime | null>(null)
  const [historyLogs, setHistoryLogs] = useState<BedHistoryLogWithCorrections[]>([])
  const [isHistoryLoading, setIsHistoryLoading] = useState(false)

  const stats = useMemo(() => getBedStatistics(data.beds), [data.beds])

  const handleRefresh = useCallback(async () => {
    setIsRefreshing(true)
    try {
      const result = await getBedGridData()
      if (result.success && result.data) {
        startTransition(() => setData(result.data!))
      }
    } finally {
      setIsRefreshing(false)
    }
  }, [])

  // US-7.2: Open bed history modal
  const handleViewHistory = useCallback(async (bed: BedWithElapsedTime) => {
    setHistoryBed(bed)
    setIsHistoryLoading(true)
    try {
      const result = await fetchBedHistory(bed.id)
      if (result.success && result.data) {
        setHistoryLogs(result.data)
      }
    } finally {
      setIsHistoryLoading(false)
    }
  }, [])

  const delayedBeds = useMemo(
    () => data.beds.filter(b => b.isDelayed || b.isDispositionBottleneck),
    [data.beds]
  )

  return (
    <div className="space-y-6">
      {/* Stats */}
      <BedGridStats
        total={stats.total}
        occupied={stats.occupied}
        available={stats.available}
        delayed={stats.delayed}
        bottleneckCount={data.bottleneckCount}
      />

      {/* Legend */}
      <BedStatusLegend stages={data.stages} />

      {/* Bottleneck panel — supervisor can see + trigger refresh after update */}
      <BottleneckPanel beds={data.beds} onReasonRecorded={handleRefresh} />

      {/* Delayed / bottleneck bed cards (read-only — no stage update controls) */}
      {delayedBeds.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-zinc-300 uppercase tracking-wider">
              Beds Requiring Attention ({delayedBeds.length})
            </h2>
            <Button
              variant="ghost"
              size="sm"
              onClick={handleRefresh}
              disabled={isRefreshing}
            >
              <RefreshCw className={`h-4 w-4 mr-2 ${isRefreshing ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {delayedBeds.map(bed => (
              <div key={bed.id} className="relative group">
                <BedCard bed={bed} />
                <button
                  onClick={() => handleViewHistory(bed)}
                  className="absolute top-2 right-2 p-1.5 bg-zinc-800/80 hover:bg-zinc-700 text-zinc-400 hover:text-blue-400 rounded-md opacity-0 group-hover:opacity-100 transition-all"
                  title="View history"
                  aria-label={`View history for bed ${bed.bedNumber}`}
                >
                  <History className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {delayedBeds.length === 0 && (
        <div className="rounded-lg border border-zinc-800 bg-zinc-900/30 py-10 text-center">
          <p className="text-zinc-400">🎉 No delayed beds — all patients are on track.</p>
        </div>
      )}

      {/* US-7.2: Bed History with corrections */}
      <BedHistoryModal
        isOpen={historyBed !== null}
        onClose={() => { setHistoryBed(null); setHistoryLogs([]) }}
        bedNumber={historyBed?.bedNumber ?? null}
        bedId={historyBed?.id ?? null}
        history={historyLogs}
        stages={data.stages}
        userRole="supervisor"
        isLoading={isHistoryLoading}
        onHistoryUpdated={setHistoryLogs}
      />
    </div>
  )
}
