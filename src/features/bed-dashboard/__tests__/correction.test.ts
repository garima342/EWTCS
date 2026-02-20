// US-7.2: Tests for Stage History Correction (schemas + types)
// EPIC 7: Error Handling & Correction

import { describe, it, expect } from 'vitest'
import { SubmitCorrectionSchema } from '../schemas/correction-schemas'
import type {
  StageLogCorrection,
  CorrectedFields,
  BedHistoryLogWithCorrections,
} from '../types/correction'

// ---------------------------------------------------------------------------
// Schema Validation Tests
// ---------------------------------------------------------------------------

describe('SubmitCorrectionSchema', () => {
  const validUuid = '550e8400-e29b-41d4-a716-446655440000'
  const validUuid2 = '660e8400-e29b-41d4-a716-446655440000'

  describe('valid inputs', () => {
    it('accepts correction with stage change only', () => {
      const result = SubmitCorrectionSchema.safeParse({
        bedStageLogId: validUuid,
        correctedToStageId: validUuid2,
        correctionReason: 'Wrong stage selected by mistake',
      })
      expect(result.success).toBe(true)
    })

    it('accepts correction with notes change only', () => {
      const result = SubmitCorrectionSchema.safeParse({
        bedStageLogId: validUuid,
        correctedNotes: 'Updated patient notes',
        correctionReason: 'Notes had a typo',
      })
      expect(result.success).toBe(true)
    })

    it('accepts correction with both stage and notes', () => {
      const result = SubmitCorrectionSchema.safeParse({
        bedStageLogId: validUuid,
        correctedToStageId: validUuid2,
        correctedNotes: 'Corrected notes',
        correctionReason: 'Multiple errors in original entry',
      })
      expect(result.success).toBe(true)
    })

    it('accepts reason at max length (500 chars)', () => {
      const result = SubmitCorrectionSchema.safeParse({
        bedStageLogId: validUuid,
        correctedNotes: 'fix',
        correctionReason: 'a'.repeat(500),
      })
      expect(result.success).toBe(true)
    })
  })

  describe('invalid inputs', () => {
    it('rejects when no corrected field is provided', () => {
      const result = SubmitCorrectionSchema.safeParse({
        bedStageLogId: validUuid,
        correctionReason: 'No field to correct',
      })
      expect(result.success).toBe(false)
    })

    it('rejects empty reason', () => {
      const result = SubmitCorrectionSchema.safeParse({
        bedStageLogId: validUuid,
        correctedNotes: 'Some note',
        correctionReason: '',
      })
      expect(result.success).toBe(false)
    })

    it('rejects reason over 500 characters', () => {
      const result = SubmitCorrectionSchema.safeParse({
        bedStageLogId: validUuid,
        correctedNotes: 'fix',
        correctionReason: 'a'.repeat(501),
      })
      expect(result.success).toBe(false)
    })

    it('rejects invalid UUID for bedStageLogId', () => {
      const result = SubmitCorrectionSchema.safeParse({
        bedStageLogId: 'not-a-uuid',
        correctedNotes: 'fix',
        correctionReason: 'reason',
      })
      expect(result.success).toBe(false)
    })

    it('rejects invalid UUID for correctedToStageId', () => {
      const result = SubmitCorrectionSchema.safeParse({
        bedStageLogId: validUuid,
        correctedToStageId: 'bad',
        correctionReason: 'reason',
      })
      expect(result.success).toBe(false)
    })

    it('rejects notes over 500 characters', () => {
      const result = SubmitCorrectionSchema.safeParse({
        bedStageLogId: validUuid,
        correctedNotes: 'x'.repeat(501),
        correctionReason: 'reason',
      })
      expect(result.success).toBe(false)
    })

    it('rejects missing bedStageLogId', () => {
      const result = SubmitCorrectionSchema.safeParse({
        correctedNotes: 'fix',
        correctionReason: 'reason',
      })
      expect(result.success).toBe(false)
    })
  })
})

// ---------------------------------------------------------------------------
// Type Shape Tests — ensure interfaces are usable at compile-time
// ---------------------------------------------------------------------------

describe('Correction types', () => {
  it('CorrectedFields allows partial fields', () => {
    const stageOnly: CorrectedFields = { toStageId: 'abc', toStageName: 'Triage' }
    const notesOnly: CorrectedFields = { notes: 'Updated note' }
    const both: CorrectedFields = { toStageId: 'x', toStageName: 'Y', notes: 'z' }
    const empty: CorrectedFields = {}

    expect(stageOnly.toStageId).toBeDefined()
    expect(notesOnly.notes).toBeDefined()
    expect(both.toStageName).toBe('Y')
    expect(empty.toStageId).toBeUndefined()
  })

  it('BedHistoryLogWithCorrections has corrections array', () => {
    const log: BedHistoryLogWithCorrections = {
      id: '1',
      fromStageName: null,
      toStageName: 'Triage',
      toStageId: 'stage-1',
      changedByName: 'Nurse A',
      transitionTime: new Date().toISOString(),
      durationMs: 60000,
      notes: null,
      corrections: [],
    }

    expect(log.corrections).toHaveLength(0)
    expect(log.toStageId).toBe('stage-1')
  })

  it('StageLogCorrection contains audit fields', () => {
    const correction: StageLogCorrection = {
      id: 'c1',
      bedStageLogId: 'log1',
      correctedByUserId: 'u1',
      correctedByUsername: 'Supervisor X',
      correctionReason: 'Wrong stage',
      correctedFields: { toStageId: 's2', toStageName: 'Discharge' },
      correctedAt: new Date().toISOString(),
    }

    expect(correction.correctedByUsername).toBe('Supervisor X')
    expect(correction.correctedFields.toStageName).toBe('Discharge')
  })
})
