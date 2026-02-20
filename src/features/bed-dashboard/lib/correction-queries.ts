// US-7.2: Correction Database Queries
// EPIC 7: Error Handling & Correction
// Handles inserts & reads for bed_stage_log_corrections table.

import { query } from '@/shared/lib/db'
import { logger } from '@/shared/config/logger'
import type { StageLogCorrection, CorrectedFields } from '../types/correction'

/**
 * Insert a new correction for a bed stage log entry.
 * The original log row remains immutable — this is a metadata overlay.
 */
export async function insertCorrection(
  bedStageLogId: string,
  correctedByUserId: string,
  correctionReason: string,
  correctedFields: CorrectedFields
): Promise<StageLogCorrection> {
  try {
    const result = await query<{
      id: string
      bed_stage_log_id: string
      corrected_by_user_id: string
      correction_reason: string
      corrected_fields: CorrectedFields
      corrected_at: string
    }>(
      `INSERT INTO bed_stage_log_corrections
        (bed_stage_log_id, corrected_by_user_id, correction_reason, corrected_fields)
       VALUES ($1, $2, $3, $4)
       RETURNING
        id,
        bed_stage_log_id,
        corrected_by_user_id,
        correction_reason,
        corrected_fields,
        corrected_at`,
      [bedStageLogId, correctedByUserId, correctionReason, JSON.stringify(correctedFields)]
    )

    const row = result.rows[0]

    return {
      id: row.id,
      bedStageLogId: row.bed_stage_log_id,
      correctedByUserId: row.corrected_by_user_id,
      correctedByUsername: '', // Caller enriches via audit
      correctionReason: row.correction_reason,
      correctedFields: row.corrected_fields,
      correctedAt: row.corrected_at,
    }
  } catch (error) {
    logger.error('Failed to insert correction', error as Error, { bedStageLogId })
    throw new Error('Failed to save correction')
  }
}

/**
 * Batch-fetch all corrections for a set of log IDs.
 * Returns a map of logId → corrections[] for efficient lookup.
 */
export async function getCorrectionsByLogIds(
  logIds: string[]
): Promise<Record<string, StageLogCorrection[]>> {
  if (logIds.length === 0) return {}

  try {
    const result = await query<{
      id: string
      bed_stage_log_id: string
      corrected_by_user_id: string
      correction_reason: string
      corrected_fields: CorrectedFields
      corrected_at: string
      username: string
    }>(
      `SELECT
        c.id,
        c.bed_stage_log_id,
        c.corrected_by_user_id,
        c.correction_reason,
        c.corrected_fields,
        c.corrected_at,
        u.username
       FROM bed_stage_log_corrections c
       JOIN users u ON c.corrected_by_user_id = u.id
       WHERE c.bed_stage_log_id = ANY($1)
       ORDER BY c.corrected_at DESC`,
      [logIds]
    )

    const map: Record<string, StageLogCorrection[]> = {}

    for (const row of result.rows) {
      const correction: StageLogCorrection = {
        id: row.id,
        bedStageLogId: row.bed_stage_log_id,
        correctedByUserId: row.corrected_by_user_id,
        correctedByUsername: row.username,
        correctionReason: row.correction_reason,
        correctedFields: row.corrected_fields,
        correctedAt: row.corrected_at,
      }

      if (!map[row.bed_stage_log_id]) {
        map[row.bed_stage_log_id] = []
      }
      map[row.bed_stage_log_id].push(correction)
    }

    return map
  } catch (error) {
    logger.error('Failed to fetch corrections', error as Error)
    return {}
  }
}

/**
 * Verify a bed_stage_log entry exists and return its basic info.
 */
export async function getLogEntryById(logId: string): Promise<{
  id: string
  bedId: string
  toStageId: string
  notes: string | null
} | null> {
  try {
    const result = await query<{
      id: string
      bed_id: string
      to_stage_id: string
      notes: string | null
    }>(
      `SELECT id, bed_id, to_stage_id, notes
       FROM bed_stage_logs
       WHERE id = $1
       LIMIT 1`,
      [logId]
    )

    if (result.rows.length === 0) return null

    const row = result.rows[0]
    return {
      id: row.id,
      bedId: row.bed_id,
      toStageId: row.to_stage_id,
      notes: row.notes,
    }
  } catch (error) {
    logger.error('Failed to fetch log entry', error as Error, { logId })
    return null
  }
}
