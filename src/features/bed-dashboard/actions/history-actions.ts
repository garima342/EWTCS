// US-7.2: History Actions — fetch bed stage history with corrections
// EPIC 7: Error Handling & Correction

'use server'

import { query } from '@/shared/lib/db'
import { logger } from '@/shared/config/logger'
import { requireRole } from '@/shared/lib/auth'
import { getCorrectionsByLogIds } from '../lib/correction-queries'
import type { BedHistoryLogWithCorrections } from '../types/correction'

/**
 * Fetch the stage transition history for a bed, enriched with corrections.
 * Accessible by all authenticated roles (nurses see read-only, supervisors can edit).
 */
export async function fetchBedHistory(bedId: string): Promise<{
  success: boolean
  data?: BedHistoryLogWithCorrections[]
  error?: string
}> {
  try {
    await requireRole(['nurse', 'supervisor', 'admin'])

    const result = await query<{
      id: string
      from_stage_name: string | null
      to_stage_name: string
      to_stage_id: string
      changed_by_name: string
      transition_time: string
      duration_ms: number | null
      notes: string | null
    }>(
      `SELECT
        bsl.id,
        fs.name AS from_stage_name,
        ts.name AS to_stage_name,
        bsl.to_stage_id,
        u.username AS changed_by_name,
        bsl.transition_time,
        bsl.duration_in_previous_stage_ms AS duration_ms,
        bsl.notes
       FROM bed_stage_logs bsl
       LEFT JOIN stages fs ON bsl.from_stage_id = fs.id
       JOIN stages ts ON bsl.to_stage_id = ts.id
       JOIN users u ON bsl.changed_by_user_id = u.id
       WHERE bsl.bed_id = $1
       ORDER BY bsl.transition_time DESC`,
      [bedId]
    )

    const logIds = result.rows.map((r) => r.id)
    const correctionsMap = await getCorrectionsByLogIds(logIds)

    const history: BedHistoryLogWithCorrections[] = result.rows.map((row) => ({
      id: row.id,
      fromStageName: row.from_stage_name,
      toStageName: row.to_stage_name,
      toStageId: row.to_stage_id,
      changedByName: row.changed_by_name,
      transitionTime: row.transition_time,
      durationMs: row.duration_ms,
      notes: row.notes,
      corrections: correctionsMap[row.id] || [],
    }))

    return { success: true, data: history }
  } catch (error) {
    logger.error('Failed to fetch bed history', error as Error, { bedId })
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fetch history',
    }
  }
}
