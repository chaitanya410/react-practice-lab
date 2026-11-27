import { Link } from 'react-router'
import { Icon } from '../components/ui'

export default function NotFound() {
  return (
    <section className="hero glass glass-edge rise" style={{ gridTemplateColumns: '1fr', textAlign: 'center', justifyItems: 'center' }}>
      <div className="big-number" style={{ fontSize: 96 }}>
        404
      </div>
      <h1 className="section-title">This page wandered off the component tree.</h1>
      <p className="muted">The exercise you are looking for does not exist (yet).</p>
      <Link to="/" className="btn btn-primary">
        <Icon name="home" size={17} /> Back to all exercises
      </Link>
    </section>
  )
}
