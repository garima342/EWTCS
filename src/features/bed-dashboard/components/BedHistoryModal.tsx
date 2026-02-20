// US-7.2: Enhanced Bed History Modal with correction support
// EPIC 7: Error Handling & Correction

"use client"

import { useState, useCallback } from "react"
import { Clock, History, X } from "lucide-react"
import type { BedHistoryLogWithCorrections } from "../types/correction"
import type { Stage } from "../types/bed"
import { BedHistoryRow } from "./BedHistoryRow"
import { CorrectionFormModal } from "./CorrectionFormModal"
import { submitStageCorrection } from "../actions/correction-actions"
import { fetchBedHistory } from "../actions/history-actions"

interface BedHistoryModalProps {
    isOpen: boolean
    onClose: () => void
    bedNumber: string | null
    bedId: string | null
    history: BedHistoryLogWithCorrections[]
    stages: Stage[]
    userRole?: string
    isLoading?: boolean
    /** Called after a correction is submitted so parent can refresh */
    onHistoryUpdated?: (updated: BedHistoryLogWithCorrections[]) => void
}

export function BedHistoryModal({
    isOpen,
    onClose,
    bedNumber,
    bedId,
    history,
    stages,
    userRole,
    isLoading = false,
    onHistoryUpdated,
}: BedHistoryModalProps) {
    const [editingLog, setEditingLog] = useState<BedHistoryLogWithCorrections | null>(null)
    const [isSubmitting, setIsSubmitting] = useState(false)

    const handleEditClick = useCallback((log: BedHistoryLogWithCorrections) => {
        setEditingLog(log)
    }, [])

    const handleCorrectionSubmit = useCallback(async (data: {
        correctedToStageId?: string
        correctedNotes?: string
        correctionReason: string
    }) => {
        if (!editingLog || !bedId) return

        setIsSubmitting(true)
        try {
            const result = await submitStageCorrection({
                bedStageLogId: editingLog.id,
                correctedToStageId: data.correctedToStageId,
                correctedNotes: data.correctedNotes,
                correctionReason: data.correctionReason,
            })

            if (result.success) {
                setEditingLog(null)
                // Refresh history to show the new correction
                const refreshed = await fetchBedHistory(bedId)
                if (refreshed.success && refreshed.data) {
                    onHistoryUpdated?.(refreshed.data)
                }
            }
        } finally {
            setIsSubmitting(false)
        }
    }, [editingLog, bedId, onHistoryUpdated])

    if (!isOpen) return null

    return (
        <>
            <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4" onClick={onClose}>
                <div className="bg-zinc-900 border border-zinc-800 rounded-xl shadow-2xl max-w-2xl w-full max-h-[85vh] flex flex-col overflow-hidden" onClick={e => e.stopPropagation()}>
                    {/* Header */}
                    <div className="p-6 border-b border-zinc-800 flex items-center justify-between bg-zinc-900/50">
                        <div className="flex items-center gap-3">
                            <div className="p-2 bg-blue-500/10 rounded-lg">
                                <History className="h-5 w-5 text-blue-400" />
                            </div>
                            <div>
                                <h2 className="text-xl font-bold text-white">Patient Journey: {bedNumber}</h2>
                                <p className="text-sm text-zinc-400">Chronological history of all stage transitions</p>
                            </div>
                        </div>
                        <button
                            onClick={onClose}
                            className="text-zinc-500 hover:text-white transition-colors p-2 hover:bg-zinc-800 rounded-full"
                        >
                            <X className="h-6 w-6" />
                        </button>
                    </div>

                    {/* Content */}
                    <div className="flex-1 overflow-y-auto p-6 space-y-6">
                        {isLoading ? (
                            <div className="flex flex-col items-center justify-center py-12 space-y-4">
                                <div className="w-10 h-10 border-4 border-blue-500/20 border-t-blue-500 rounded-full animate-spin"></div>
                                <p className="text-zinc-500 animate-pulse">Retrieving history...</p>
                            </div>
                        ) : history.length === 0 ? (
                            <div className="text-center py-12">
                                <div className="inline-flex p-4 bg-zinc-800/50 rounded-full mb-4">
                                    <Clock className="h-8 w-8 text-zinc-600" />
                                </div>
                                <p className="text-zinc-400">No transition history found for the current patient.</p>
                            </div>
                        ) : (
                            <div className="relative">
                                <div className="absolute left-[17px] top-2 bottom-2 w-0.5 bg-zinc-800" />
                                <div className="space-y-8">
                                    {history.map((log) => (
                                        <BedHistoryRow
                                            key={log.id}
                                            log={log}
                                            userRole={userRole}
                                            onEditClick={handleEditClick}
                                        />
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Footer */}
                    <div className="p-4 bg-zinc-950/50 border-t border-zinc-800 text-center">
                        <button
                            onClick={onClose}
                            className="w-full sm:w-auto px-8 py-2.5 bg-zinc-800 hover:bg-zinc-700 text-white rounded-lg transition-colors font-medium text-sm"
                        >
                            Close Timeline
                        </button>
                    </div>
                </div>
            </div>

            {/* Correction Form Modal */}
            <CorrectionFormModal
                isOpen={editingLog !== null}
                logEntry={editingLog}
                stages={stages}
                onSubmit={handleCorrectionSubmit}
                onClose={() => setEditingLog(null)}
                isSubmitting={isSubmitting}
            />
        </>
    )
}
