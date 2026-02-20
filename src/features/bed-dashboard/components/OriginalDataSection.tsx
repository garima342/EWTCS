// US-7.2: Read-only display of original log entry data (used in CorrectionFormModal)
// EPIC 7: Error Handling & Correction

import type { BedHistoryLogWithCorrections } from "../types/correction"

interface OriginalDataSectionProps {
  logEntry: BedHistoryLogWithCorrections
}

export function OriginalDataSection({ logEntry }: OriginalDataSectionProps) {
  return (
    <div className="bg-gray-50 rounded p-4 space-y-2 text-sm">
      <p className="text-xs text-gray-500 font-medium uppercase tracking-wide mb-1">Original Entry</p>
      <div className="flex justify-between">
        <span className="text-gray-600">From:</span>
        <span className="font-medium text-gray-900">{logEntry.fromStageName || "Admission"}</span>
      </div>
      <div className="flex justify-between">
        <span className="text-gray-600">To:</span>
        <span className="font-medium text-gray-900">{logEntry.toStageName}</span>
      </div>
      <div className="flex justify-between">
        <span className="text-gray-600">Time:</span>
        <span className="font-medium text-gray-900">
          {new Date(logEntry.transitionTime).toLocaleString()}
        </span>
      </div>
      {logEntry.notes && (
        <div className="flex justify-between">
          <span className="text-gray-600">Notes:</span>
          <span className="font-medium text-gray-900 text-right max-w-[60%]">{logEntry.notes}</span>
        </div>
      )}
    </div>
  )
}
