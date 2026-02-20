// US-7.2: Bed History Row — single timeline entry with correction support
// EPIC 7: Error Handling & Correction

"use client"

import { Clock, User, ArrowRight, Pencil, ShieldCheck } from "lucide-react"
import type { BedHistoryLogWithCorrections } from "../types/correction"

interface BedHistoryRowProps {
  log: BedHistoryLogWithCorrections
  /** User role — edit icon only shows for supervisor/admin */
  userRole?: string
  /** Callback when the edit icon is clicked */
  onEditClick?: (log: BedHistoryLogWithCorrections) => void
}

/** Format milliseconds into a human-readable duration (e.g., "1h 23m") */
function formatDuration(ms: number): string {
  const minutes = Math.floor(ms / 60000)
  const hours = Math.floor(minutes / 60)
  const remainingMinutes = minutes % 60

  if (hours > 0) {
    return `${hours}h ${remainingMinutes}m`
  }
  return `${minutes}m`
}

export function BedHistoryRow({ log, userRole, onEditClick }: BedHistoryRowProps) {
  const hasCorrections = log.corrections.length > 0
  const latestCorrection = hasCorrections ? log.corrections[0] : null
  const canEdit = userRole === 'supervisor'

  // Show corrected stage name if available, otherwise original
  const displayStageName = latestCorrection?.correctedFields?.toStageName || log.toStageName
  const displayNotes = latestCorrection?.correctedFields?.notes ?? log.notes
  const stageWasCorrected = Boolean(latestCorrection?.correctedFields?.toStageName)
  const notesWereCorrected = latestCorrection?.correctedFields?.notes !== undefined

  return (
    <div className="relative pl-12">
      {/* Timeline Dot */}
      <div className="absolute left-0 top-1.5 w-[36px] flex justify-center">
        <div className={`w-2.5 h-2.5 rounded-full z-10 ring-4 ${
          hasCorrections
            ? 'bg-amber-500 ring-amber-500/10'
            : 'bg-blue-500 ring-blue-500/10'
        }`} />
      </div>

      <div className={`bg-zinc-800/30 border rounded-xl p-4 transition-colors ${
        hasCorrections
          ? 'border-amber-800/50 hover:border-amber-700'
          : 'border-zinc-800/50 hover:border-zinc-700'
      }`}>
        {/* Stage transition + timestamp + edit button */}
        <div className="flex flex-wrap items-center justify-between gap-4 mb-3">
          <div className="flex items-center gap-2">
            <span className="text-zinc-500 text-xs line-through opacity-60">
              {log.fromStageName || "Admission"}
            </span>
            <ArrowRight className="h-3 w-3 text-zinc-600" />
            <span className="text-blue-400 font-bold text-sm bg-blue-500/5 px-2 py-1 rounded">
              {stageWasCorrected ? (
                <>
                  <span className="line-through opacity-50 mr-1">{log.toStageName}</span>
                  <span className="text-amber-400">{displayStageName}</span>
                </>
              ) : (
                displayStageName
              )}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-zinc-500 text-xs font-mono">
              {new Date(log.transitionTime).toLocaleTimeString([], {
                hour: '2-digit', minute: '2-digit', second: '2-digit',
              })}
            </span>
            {canEdit && onEditClick && (
              <button
                onClick={() => onEditClick(log)}
                className="p-1 text-zinc-600 hover:text-blue-400 hover:bg-zinc-800 rounded transition-colors"
                title="Edit this entry"
                aria-label="Edit stage history entry"
              >
                <Pencil className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* User and duration info */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div className="flex items-center gap-2 text-zinc-400">
            <User className="h-3.5 w-3.5 text-zinc-500" />
            <span>Updated by <span className="text-zinc-300">{log.changedByName}</span></span>
          </div>
          {log.durationMs !== null && (
            <div className="flex items-center gap-2 text-zinc-400">
              <Clock className="h-3.5 w-3.5 text-zinc-500" />
              <span>
                Time in <span className="text-zinc-300">&quot;{log.fromStageName || 'Admission'}&quot;</span>
                : <span className="text-white font-medium">{formatDuration(log.durationMs)}</span>
              </span>
            </div>
          )}
        </div>

        {/* Notes — show corrected if available */}
        {displayNotes && (
          <div className="mt-3 pt-3 border-t border-zinc-800/50">
            {notesWereCorrected && log.notes ? (
              <>
                <p className="text-xs text-zinc-600 line-through italic">&quot;{log.notes}&quot;</p>
                <p className="text-xs text-amber-400/80 italic mt-1">&quot;{displayNotes}&quot;</p>
              </>
            ) : (
              <p className="text-xs text-zinc-500 italic">&quot;{displayNotes}&quot;</p>
            )}
          </div>
        )}

        {/* Correction badge */}
        {hasCorrections && latestCorrection && (
          <div className="mt-3 pt-3 border-t border-zinc-800/50 flex items-start gap-2">
            <ShieldCheck className="h-3.5 w-3.5 text-amber-500 mt-0.5 shrink-0" />
            <div className="text-xs">
              <span className="text-amber-400 font-medium">Corrected</span>
              <span className="text-zinc-500">
                {' '}by {latestCorrection.correctedByUsername}
                {' — '}&quot;{latestCorrection.correctionReason}&quot;
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
