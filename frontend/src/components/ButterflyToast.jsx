import { useEffect, useState } from 'react'
import { X } from 'lucide-react'

export default function ButterflyToast({ message, visible, onDismiss, changes = [] }) {
  const [animating, setAnimating] = useState(false)
  const [show, setShow] = useState(false)

  useEffect(() => {
    if (visible) {
      setShow(true)
      setAnimating(false)
    } else if (show) {
      setAnimating(true)
      const t = setTimeout(() => { setShow(false); setAnimating(false) }, 320)
      return () => clearTimeout(t)
    }
  }, [visible])

  if (!show) return null

  const paramIcons = {
    font: '🔤',
    tone: '🎭',
    accentColor: '🎨',
    answerLength: '📏',
    layoutDensity: '⚡',
    greeting: '👋',
  }

  return (
    <div
      className={`butterfly-toast ${animating ? 'animate-slide-out-right' : 'animate-slide-in-right'}`}
      style={{ zIndex: 9999 }}
    >
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.75rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <span style={{ fontSize: '1.25rem', animation: 'butterfly-wing 0.3s ease-in-out infinite' }}>🦋</span>
          <span style={{
            fontWeight: 700,
            fontSize: '0.875rem',
            background: 'linear-gradient(90deg, var(--accent), var(--text-secondary))',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
          }}>
            Butterfly Effect
          </span>
        </div>
        <button
          onClick={onDismiss}
          style={{
            background: 'none', border: 'none', cursor: 'pointer',
            color: 'var(--text-muted)', padding: '2px', display: 'flex',
            alignItems: 'center', borderRadius: '4px',
          }}
        >
          <X size={14} />
        </button>
      </div>

      {/* Changes list */}
      {changes.length > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', marginBottom: '0.75rem' }}>
          {changes.map((change, i) => (
            <div key={i} style={{
              display: 'flex', alignItems: 'center', gap: '0.5rem',
              padding: '0.35rem 0.6rem',
              background: 'rgba(var(--accent-rgb), 0.1)',
              borderRadius: '8px',
              border: '1px solid rgba(var(--accent-rgb), 0.15)',
              fontSize: '0.8rem',
            }}>
              <span>{paramIcons[change.param] ?? '✨'}</span>
              <span style={{ color: 'var(--text-secondary)' }}>{change.label}</span>
              <span style={{ color: 'var(--text-muted)' }}>→</span>
              <span style={{ color: 'var(--accent)', fontWeight: 600 }}>{change.value}</span>
            </div>
          ))}
        </div>
      )}

      {/* Progress bar */}
      <div style={{ height: '2px', background: 'rgba(255,255,255,0.06)', borderRadius: '2px', overflow: 'hidden' }}>
        <div
          className="progress-bar"
          style={{ height: '100%', animationDuration: '5.5s', animationTimingFunction: 'linear' }}
        />
      </div>
    </div>
  )
}
