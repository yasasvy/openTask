import type { HistoryEntry } from '../types'

interface HistoryToolbarProps {
  past: HistoryEntry[]
  future: HistoryEntry[]
  onUndo: () => void
  onRedo: () => void
}

export default function HistoryToolbar({ past, future, onUndo, onRedo }: HistoryToolbarProps) {
  return (
    <section className="history-toolbar" aria-label="Undo and redo">
      <button
        type="button"
        className="history-button"
        disabled={past.length === 0}
        onClick={onUndo}
        title={past.length ? past[past.length - 1].undoLabel : 'Nothing to undo'}
      >
        Undo
      </button>
      <button
        type="button"
        className="history-button"
        disabled={future.length === 0}
        onClick={onRedo}
        title={future.length ? future[0].redoLabel : 'Nothing to redo'}
      >
        Redo
      </button>
      <p className="history-meta">
        {past.length} back · {future.length} forward · Ctrl+Z / Ctrl+Shift+Z
      </p>
    </section>
  )
}
