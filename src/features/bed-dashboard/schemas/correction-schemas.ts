// US-7.2: stage History Correction Validation Schemas
// EPIC 7: Error Handling & Correction

import { z } from 'zod'

/**
 * Schema for submitting a correction to a bed stage log entry.
 * At least one corrected field must be provided.
 */
export const SubmitCorrectionSchema = z
  .object({
    bedStageLogId: z.string().uuid('Invalid log entry ID'),
    correctedToStageId: z.string().uuid('Invalid stage ID').optional(),
    correctedNotes: z.string().max(500, 'Notes must be 500 characters or less').optional(),
    correctionReason: z
      .string()
      .min(1, 'A reason for this correction is required')
      .max(500, 'Reason must be 500 characters or less'),
  })
  .refine(
    (data) => data.correctedToStageId !== undefined || data.correctedNotes !== undefined,
    { message: 'At least one field must be corrected (stage or notes)' }
  )

export type SubmitCorrectionInput = z.infer<typeof SubmitCorrectionSchema>
