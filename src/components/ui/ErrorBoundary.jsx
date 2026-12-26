import { Component } from 'react'
import Icon from './Icon'

/**
 * Red de seguridad ante errores de renderizado o reconciliación de React.
 * Sin este límite, cualquier excepción no controlada (por ejemplo un
 * `NotFoundError: removeChild` causado por traductores externos que mutan
 * nodos de texto de React) desmonta toda la aplicación y deja la pantalla
 * en negro.
 */
export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { error: null }
  }

  static getDerivedStateFromError(error) {
    return { error }
  }

  componentDidCatch(error, info) {
    console.error('TaskFlow ErrorBoundary:', error, info?.componentStack)
  }

  handleRetry = () => {
    this.setState({ error: null })
  }

  handleReload = () => {
    window.location.reload()
  }

  render() {
    if (!this.state.error) return this.props.children

    return (
      <div style={{
        minHeight:'100vh', display:'flex', alignItems:'center', justifyContent:'center',
        background:'var(--bg)', color:'var(--text)', padding:24,
      }}>
        <div className="empty-state a-scale" style={{ maxWidth:440 }} role="alert">
          <div className="empty-icon" style={{ color:'var(--amber)', background:'var(--amber-soft)', borderColor:'var(--amber-border)' }}>
            <Icon name="alert" size={26} />
          </div>
          <h1 className="empty-title">Something went wrong</h1>
          <p className="empty-desc">
            The view could not be rendered. Your data is safe; reload the page or try again.
          </p>
          <div style={{ display:'flex', gap:10, justifyContent:'center', flexWrap:'wrap', marginTop:6 }}>
            <button type="button" className="btn-primary" onClick={this.handleReload}>
              <Icon name="refresh" size={14} /> Reload page
            </button>
            <button type="button" className="btn-ghost" onClick={this.handleRetry}>
              Try again
            </button>
          </div>
        </div>
      </div>
    )
  }
}
