import { Component } from 'react'
import { Button, Icon } from './ui'

/**
 * App-level safety net: if an exercise crashes while rendering, show a friendly
 * fallback instead of a blank screen. (Error boundaries must be class components.)
 */
export class AppErrorBoundary extends Component {
  state = { error: null }

  static getDerivedStateFromError(error) {
    return { error }
  }

  componentDidCatch(error, info) {
    console.error('Exercise crashed:', error, info.componentStack)
  }

  reset = () => this.setState({ error: null })

  render() {
    if (!this.state.error) return this.props.children
    return (
      <div className="crash glass glass-edge">
        <span className="badge" data-tone="rose">
          <Icon name="alert" size={13} /> Something broke in this exercise
        </span>
        <pre>{String(this.state.error?.message ?? this.state.error)}</pre>
        <Button variant="secondary" icon="refresh" onClick={this.reset}>
          Try again
        </Button>
      </div>
    )
  }
}
