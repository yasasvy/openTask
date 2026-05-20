import type { Task, TaskDraft, TaskPriority } from '../types'

interface TaskModalProps {
  isCreate: boolean
  draft: TaskDraft
  formError: string
  conflictTaskId: string | null
  editingTask: Task | null
  onClose: () => void
  onSubmit: () => void
  onDraftChange: (patch: Partial<TaskDraft>) => void
}

export default function TaskModal({
  isCreate,
  draft,
  formError,
  conflictTaskId,
  editingTask,
  onClose,
  onSubmit,
  onDraftChange,
}: TaskModalProps) {
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <section
        className="modal-card"
        role="dialog"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()}
      >
        <h2>{isCreate ? 'Create Task' : 'Edit Task'}</h2>

        {conflictTaskId && editingTask?.id === conflictTaskId ? (
          <p className="conflict-note">
            This task was changed externally while you were editing. Saving now keeps your version.
          </p>
        ) : null}

        {formError ? <p className="form-error">{formError}</p> : null}

        <label>
          Title
          <input value={draft.title} onChange={(e) => onDraftChange({ title: e.target.value })} />
        </label>

        <label>
          Description
          <textarea rows={4} value={draft.description} onChange={(e) => onDraftChange({ description: e.target.value })} />
        </label>

        <div className="modal-grid">
          <label>
            Assignee
            <input value={draft.assignee} onChange={(e) => onDraftChange({ assignee: e.target.value })} />
          </label>
          <label>
            Priority
            <select value={draft.priority} onChange={(e) => onDraftChange({ priority: e.target.value as TaskPriority })}>
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </select>
          </label>
        </div>

        <label>
          Tags (optional, comma-separated)
          <input value={draft.tags} onChange={(e) => onDraftChange({ tags: e.target.value })} />
        </label>

        <footer className="modal-actions">
          <button type="button" onClick={onClose}>Cancel</button>
          <button type="button" className="new-task-button" onClick={onSubmit}>
            {isCreate ? 'Create' : 'Save'}
          </button>
        </footer>
      </section>
    </div>
  )
}
