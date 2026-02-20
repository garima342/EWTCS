// US-7.2: Submit Stage History Correction
// EPIC 7: Error Handling & Correction

'use server'

import { logger } from '@/shared/config/logger'
import { requireRole } from '@/shared/lib/auth'
import { logAudit } from '@/shared/lib/audit'
import { SubmitCorrectionSchema } from '../schemas/correction-schemas'
import { insertCorrection, getLogEntryById } from '../lib/correction-queries'
import { getStageById } from '../lib/stage-queries'
import type { SubmitCorrectionInput } from '../schemas/correction-schemas'
import type { CorrectedFields } from '../types/correction'

/**
 * Submit a correction to a bed stage log entry (US-7.2 AC-1..5).
 * Only supervisors and admins can submit corrections.
 * Original data is preserved — correction is a metadata overlay.
 */
export async function submitStageCorrection(input: SubmitCorrectionInput): Promise<{
  success: boolean
  error?: string
  errors?: Record<string, string[]>
}> {
  try {
    // AC-1: Only supervisors can access
    const session = await requireRole(['supervisor'])

    // Validate input with Zod
    const parsed = SubmitCorrectionSchema.safeParse(input)
    if (!parsed.success) {
      return {
        success: false,
        errors: parsed.error.flatten().fieldErrors,
      }
    }

    const { bedStageLogId, correctedToStageId, correctedNotes, correctionReason } = parsed.data

    // Verify the target log entry exists
    const logEntry = await getLogEntryById(bedStageLogId)
    if (!logEntry) {
      return { success: false, error: 'Stage log entry not found' }
    }

    // If correcting the stage, verify the new stage is valid
    let correctedStageName: string | undefined
    if (correctedToStageId) {
      const stage = await getStageById(correctedToStageId)
      if (!stage) {
        return { success: false, error: 'Corrected stage not found or inactive' }
      }
      // Don't allow "correcting" to the same stage
      if (correctedToStageId === logEntry.toStageId) {
        return { success: false, error: 'Corrected stage is the same as the original' }
      }
      correctedStageName = stage.name
    }

    // Build corrected fields object
    const correctedFields: CorrectedFields = {}
    if (correctedToStageId) {
      correctedFields.toStageId = correctedToStageId
      correctedFields.toStageName = correctedStageName
    }
    if (correctedNotes !== undefined) {
      correctedFields.notes = correctedNotes
    }

    // AC-3: Original data preserved — INSERT into corrections table (not UPDATE)
    const correction = await insertCorrection(
      bedStageLogId,
      session.userId,
      correctionReason,
      correctedFields
    )

    // AC-4 & AC-5: Log correction with supervisor ID in audit trail
    try {
      await logAudit({
        actionType: 'CORRECTION',
        entityType: 'bed_stage_log',
        entityId: bedStageLogId,
        performedBy: session.userId,
        changes: {
          originalToStageId: logEntry.toStageId,
          originalNotes: logEntry.notes,
          ...correctedFields,
        },
        reason: correctionReason,
        metadata: {
          correctionId: correction.id,
          bedId: logEntry.bedId,
        },
      })
    } catch (auditError) {
      // Graceful degradation — correction was saved, audit failure is secondary
      logger.error('Audit logging failed for correction', auditError as Error, {
        correctionId: correction.id,
      })
    }

    logger.info('Stage history correction submitted', {
      correctionId: correction.id,
      logEntryId: bedStageLogId,
      supervisorId: session.userId,
    })

    return { success: true }
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to submit correction'
    logger.error('Failed to submit stage correction', error as Error)
    return { success: false, error: message }
  }
}
