import { Component, type ReactNode } from 'react'

interface State { hasError: boolean }

export default class ErrorBoundary extends Component<{ children: ReactNode }, State> {
  constructor(props: { children: ReactNode }) {
    super(props)
    this.state = { hasError: false }
  }

  static getDerivedStateFromError() {
    return { hasError: true }
  }

  componentDidCatch(error: unknown) {
    console.error('Task board crashed', error)
  }

  render() {
    if (this.state.hasError) {
      return (
        <main className="app-shell">
          <section className="stat-card">
            <h2>Something went wrong</h2>
            <p>Try refreshing. The error boundary prevented a full crash.</p>
          </section>
        </main>
      )
    }
    return this.props.children
  }
}
