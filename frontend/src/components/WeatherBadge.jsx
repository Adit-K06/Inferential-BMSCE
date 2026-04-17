import { RefreshCw, MapPin, Droplets, Thermometer } from 'lucide-react'
import { getTheme } from '../lib/weatherThemes'

export default function WeatherBadge({ weather, loading, onRefetch }) {
  if (loading && !weather) {
    return (
      <div className="weather-badge" style={{ gap: '0.4rem' }}>
        <div style={{
          width: 16, height: 16, borderRadius: '50%',
          border: '2px solid var(--glass-border)',
          borderTopColor: 'var(--accent)',
          animation: 'spin-slow 1s linear infinite',
        }} />
        <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Fetching weather…</span>
      </div>
    )
  }

  if (!weather) return null

  const theme = getTheme(weather.mood)

  return (
    <div className="weather-badge animate-fade-in" title={`AI Tone: ${theme.aiTone}`}>
      {/* Weather icon or emoji */}
      {weather.icon ? (
        <img
          src={weather.icon}
          alt={weather.description}
          style={{ width: 22, height: 22, filter: 'drop-shadow(0 0 4px rgba(var(--accent-rgb), 0.5))' }}
        />
      ) : (
        <span style={{ fontSize: '1rem' }}>{theme.emoji}</span>
      )}

      {/* Temp */}
      <span style={{ fontWeight: 600, color: 'var(--text-primary)', fontSize: '0.85rem' }}>
        {weather.temp}°C
      </span>

      {/* Divider */}
      <span style={{ color: 'var(--text-muted)', fontSize: '0.7rem' }}>|</span>

      {/* Description */}
      <span style={{ color: 'var(--text-secondary)', fontSize: '0.78rem' }}>
        {weather.description}
      </span>

      {/* City */}
      <span style={{ display: 'flex', alignItems: 'center', gap: '2px', color: 'var(--text-muted)', fontSize: '0.72rem' }}>
        <MapPin size={9} />
        {weather.city}
      </span>

      {/* Mood badge */}
      <span style={{
        padding: '1px 8px',
        borderRadius: '999px',
        fontSize: '0.68rem',
        fontWeight: 700,
        background: `rgba(var(--accent-rgb), 0.2)`,
        color: 'var(--accent)',
        textTransform: 'uppercase',
        letterSpacing: '0.05em',
      }}>
        {weather.mood}
      </span>

      {/* Refresh */}
      <button
        onClick={onRefetch}
        title="Refresh weather"
        style={{
          background: 'none', border: 'none', cursor: 'pointer',
          color: 'var(--text-muted)', padding: '0', display: 'flex',
          alignItems: 'center', marginLeft: '2px',
          transition: 'color 0.2s',
        }}
        onMouseEnter={e => e.currentTarget.style.color = 'var(--accent)'}
        onMouseLeave={e => e.currentTarget.style.color = 'var(--text-muted)'}
      >
        <RefreshCw size={11} />
      </button>

      {weather._note && (
        <span style={{ fontSize: '0.65rem', color: 'var(--text-muted)', fontStyle: 'italic' }}>
          (demo)
        </span>
      )}
    </div>
  )
}
