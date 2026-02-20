// US-7.2: Stage History Correction Types
// EPIC 7: Error Handling & Correction

/**
 * A correction record from bed_stage_log_corrections table.
 * Each correction preserves the original data while recording
 * what the corrected values should have been.
 */
export interface StageLogCorrection {
  id: string
  bedStageLogId: string
  correctedByUserId: string
  correctedByUsername: string
  correctionReason: string
  correctedFields: CorrectedFields
  correctedAt: string
}

/**
 * Fields that can be corrected on a bed_stage_log entry.
 * V1 scope: toStageId and notes only.
 */
export interface CorrectedFields {
  toStageId?: string
  toStageName?: string
  notes?: string
}

/**
 * A history log entry with any associated corrections attached.
 * Extends the existing BedHistoryLog shape used by BedHistoryModal.
 */
export interface BedHistoryLogWithCorrections {
  id: string
  fromStageName: string | null
  toStageName: string
  toStageId: string
  changedByName: string
  transitionTime: string
  durationMs: number | null
  notes: string | null
  corrections: StageLogCorrection[]
}
