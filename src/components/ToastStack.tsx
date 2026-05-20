import type { Toast } from '../types'

export default function ToastStack({ toasts }: { toasts: Toast[] }) {
  return (
    <section className="toast-stack" aria-live="polite">
      {toasts.map((toast) => (
        <article key={toast.id} className={`toast ${toast.type}`}>
          {toast.message}
        </article>
      ))}
    </section>
  )
}
