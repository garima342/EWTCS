// US-7.2: Correction Form Modal — supervisor enters correction details
// EPIC 7: Error Handling & Correction

"use client"

import { useState, useCallback } from "react"
import { ShieldCheck } from "lucide-react"
import type { BedHistoryLogWithCorrections } from "../types/correction"
import type { Stage } from "../types/bed"
import { OriginalDataSection } from "./OriginalDataSection"

interface CorrectionFormModalProps {
  isOpen: boolean
  logEntry: BedHistoryLogWithCorrections | null
  stages: Stage[]
  onSubmit: (data: {
    correctedToStageId?: string
    correctedNotes?: string
    correctionReason: string
  }) => void
  onClose: () => void
  isSubmitting?: boolean
}

export function CorrectionFormModal({
  isOpen,
  logEntry,
  stages,
  onSubmit,
  onClose,
  isSubmitting = false,
}: CorrectionFormModalProps) {
  const [correctedToStageId, setCorrectedToStageId] = useState("")
  const [correctedNotes, setCorrectedNotes] = useState("")
  const [correctionReason, setCorrectionReason] = useState("")
  const [error, setError] = useState<string | null>(null)

  const resetForm = useCallback(() => {
    setCorrectedToStageId("")
    setCorrectedNotes("")
    setCorrectionReason("")
    setError(null)
  }, [])

  const handleClose = useCallback(() => {
    resetForm()
    onClose()
  }, [onClose, resetForm])

  const handleSubmit = useCallback(() => {
    if (!correctionReason.trim()) {
      setError("A reason for this correction is required")
      return
    }
    if (correctionReason.length > 500) {
      setError("Reason must be 500 characters or less")
      return
    }
    if (!correctedToStageId && !correctedNotes.trim()) {
      setError("Please correct at least one field (stage or notes)")
      return
    }
    if (correctedToStageId && logEntry && correctedToStageId === logEntry.toStageId) {
      setError("Corrected stage must be different from the original")
      return
    }

    setError(null)
    const data: { correctedToStageId?: string; correctedNotes?: string; correctionReason: string } = {
      correctionReason: correctionReason.trim(),
    }
    if (correctedToStageId) data.correctedToStageId = correctedToStageId
    if (correctedNotes.trim()) data.correctedNotes = correctedNotes.trim()

    onSubmit(data)
    resetForm()
  }, [correctedToStageId, correctedNotes, correctionReason, logEntry, onSubmit, resetForm])

  if (!isOpen || !logEntry) return null

  const activeStages = stages.filter((s) => s.isActive && s.id !== logEntry.toStageId)

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-lg max-w-md w-full mx-4 p-6 space-y-4 max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div>
          <h2 className="text-lg font-semibold text-gray-900">Correct Stage History</h2>
          <p className="text-sm text-gray-600 mt-1">
            Submit a correction for this stage transition entry
          </p>
        </div>

        {/* Original Data (read-only) */}
        <OriginalDataSection logEntry={logEntry} />

        {/* Corrected Stage */}
        <div>
          <label htmlFor="corrected-stage" className="block text-sm font-medium text-gray-700 mb-1">
            Correct Stage To (optional)
          </label>
          <select
            id="corrected-stage"
            value={correctedToStageId}
            onChange={(e) => {
              setCorrectedToStageId(e.target.value)
              if (error) setError(null)
            }}
            disabled={isSubmitting}
            className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-50"
          >
            <option value="">— Keep original stage —</option>
            {activeStages.map((s) => (
              <option key={s.id} value={s.id}>{s.name}</option>
            ))}
          </select>
        </div>

        {/* Corrected Notes */}
        <div>
          <label htmlFor="corrected-notes" className="block text-sm font-medium text-gray-700 mb-1">
            Correct Notes (optional)
          </label>
          <textarea
            id="corrected-notes"
            value={correctedNotes}
            onChange={(e) => {
              setCorrectedNotes(e.target.value)
              if (error) setError(null)
            }}
            placeholder={logEntry.notes || "Add corrected notes..."}
            disabled={isSubmitting}
            className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm text-gray-900 resize-none focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-50"
            rows={2}
          />
        </div>

        {/* Reason (required) */}
        <div>
          <label htmlFor="correction-reason" className="block text-sm font-medium text-gray-700 mb-1">
            Reason for Correction <span className="text-red-600">*</span>
          </label>
          <textarea
            id="correction-reason"
            value={correctionReason}
            onChange={(e) => {
              setCorrectionReason(e.target.value)
              if (error) setError(null)
            }}
            placeholder="Explain why this entry needs correction..."
            maxLength={500}
            disabled={isSubmitting}
            className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm text-gray-900 resize-none focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-50"
            rows={3}
          />
          <div className="flex justify-between mt-1">
            <span className="text-xs text-red-600">{error || ""}</span>
            <span className="text-xs text-gray-500">{correctionReason.length}/500</span>
          </div>
        </div>

        {/* Audit Warning */}
        <div className="bg-amber-50 border border-amber-200 rounded p-3 text-xs text-amber-800">
          <p className="font-medium mb-1">⚠️ Important</p>
          <p>This correction will be logged and audited. The original entry will be preserved.</p>
        </div>

        {/* Actions */}
        <div className="flex gap-3 pt-2">
          <button
            onClick={handleClose}
            disabled={isSubmitting}
            className="flex-1 px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50 disabled:bg-gray-50 disabled:text-gray-500 font-medium text-sm"
          >
            Cancel
          </button>
          <button
            onClick={handleSubmit}
            disabled={isSubmitting || !correctionReason.trim()}
            className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:bg-gray-300 disabled:text-gray-500 font-medium text-sm flex items-center justify-center gap-2"
          >
            <ShieldCheck className="h-4 w-4" />
            {isSubmitting ? "Submitting..." : "Submit Correction"}
          </button>
        </div>
      </div>
    </div>
  )
}
