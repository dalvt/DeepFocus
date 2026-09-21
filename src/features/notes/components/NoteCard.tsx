import React, { useState } from 'react'
import { Edit2, Trash2, CheckSquare, Clock, ChevronDown, ChevronUp } from 'lucide-react'
import { Card } from '@/components/common/Card'
import type { NoteWithDetails } from '../types'
import { MarkdownRenderer } from './MarkdownRenderer'

interface NoteCardProps {
  note: NoteWithDetails
  onEdit: (note: NoteWithDetails) => void
  onDelete: (id: string) => void
}

export const NoteCard: React.FC<NoteCardProps> = ({ note, onEdit, onDelete }) => {
  const [isExpanded, setIsExpanded] = useState(false)

  const subjectName = note.subject?.name
  const subjectColor = note.subject?.color || '#6366f1'
  const taskTitle = note.task?.title

  const formattedDate = (() => {
    try {
      const d = new Date(note.updated_at || note.created_at)
      return d.toLocaleDateString([], {
        month: 'short',
        day: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
      })
    } catch {
      return ''
    }
  })()

  // Long note check
  const isLong = note.content.length > 280 || note.content.split('\n').length > 5

  return (
    <Card className="group relative flex flex-col justify-between p-4 border-slate-800 bg-slate-900/60 backdrop-blur-sm hover:border-slate-700/80 transition shadow-lg">
      <div className="space-y-3">
        {/* Header Badges */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5 min-w-0">
            {subjectName ? (
              <span
                className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-semibold"
                style={{
                  backgroundColor: `${subjectColor}15`,
                  color: subjectColor,
                  border: `1px solid ${subjectColor}30`,
                }}
              >
                <span
                  className="h-1.5 w-1.5 rounded-full"
                  style={{ backgroundColor: subjectColor }}
                />
                {subjectName}
              </span>
            ) : (
              <span className="inline-flex items-center rounded-md bg-slate-800 border border-slate-700/60 px-2 py-0.5 text-[11px] font-medium text-slate-400">
                General
              </span>
            )}

            {taskTitle && (
              <span className="inline-flex items-center gap-1 rounded-md bg-indigo-500/10 border border-indigo-500/20 px-2 py-0.5 text-[11px] font-medium text-indigo-300 max-w-[150px] truncate">
                <CheckSquare className="h-3 w-3 shrink-0 text-indigo-400" />
                <span className="truncate">{taskTitle}</span>
              </span>
            )}
          </div>

          {/* Action buttons */}
          <div className="flex items-center gap-1 opacity-80 group-hover:opacity-100 transition">
            <button
              onClick={() => onEdit(note)}
              className="p-1 text-slate-400 hover:text-white hover:bg-slate-800 rounded transition cursor-pointer"
              title="Edit Note"
            >
              <Edit2 className="h-3.5 w-3.5" />
            </button>
            <button
              onClick={() => onDelete(note.id)}
              className="p-1 text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 rounded transition cursor-pointer"
              title="Delete Note"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Note Body with Markdown rendering */}
        <div
          className={`overflow-hidden transition-all ${!isExpanded && isLong ? 'max-h-36' : ''}`}
        >
          <MarkdownRenderer content={note.content} />
        </div>

        {/* Expand / Collapse Button for long notes */}
        {isLong && (
          <button
            onClick={() => setIsExpanded(!isExpanded)}
            className="flex items-center gap-1 text-[11px] text-indigo-400 hover:text-indigo-300 pt-1 font-medium cursor-pointer"
          >
            {isExpanded ? (
              <>
                <ChevronUp className="h-3 w-3" /> Show Less
              </>
            ) : (
              <>
                <ChevronDown className="h-3 w-3" /> Show More
              </>
            )}
          </button>
        )}
      </div>

      {/* Footer Timestamp */}
      <div className="mt-4 flex items-center gap-1.5 border-t border-slate-800/80 pt-2 text-[10px] text-slate-500 font-mono">
        <Clock className="h-3 w-3" />
        <span>Updated {formattedDate}</span>
      </div>
    </Card>
  )
}
