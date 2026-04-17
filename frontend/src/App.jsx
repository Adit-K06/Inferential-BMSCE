import { useState, useEffect, useCallback } from 'react'
import { Zap, Settings } from 'lucide-react'

import { useWeather } from './hooks/useWeather'
import { useButterflyEffect } from './hooks/useButterflyEffect'
import { Country, City as CSCity } from 'country-state-city'
import Select from 'react-select'
import { getTheme } from './lib/weatherThemes'

import WeatherBadge from './components/WeatherBadge'
import WeatherParticles from './components/WeatherParticles'
import PDFUpload from './components/PDFUpload'
import ChatWindow from './components/ChatWindow'
import ButterflyToast from './components/ButterflyToast'

const API = '/api'

export default function App() {
  const [city, setCity] = useState('Mumbai')
  const [docStatus, setDocStatus] = useState({ doc_loaded: false, doc_name: '', chunk_count: 0 })
  const [ollamaStatus, setOllamaStatus] = useState(null)
  const [showSettings, setShowSettings] = useState(false)
  const [selectedCountry, setSelectedCountry] = useState(null)
  const [selectedCity, setSelectedCity] = useState(null)

  const { weather, loading: weatherLoading, refetch: refetchWeather } = useWeather(city)
  const butterfly = useButterflyEffect()

  const mood = weather?.mood ?? 'cloudy'
  const theme = getTheme(mood)

  // Apply weather CSS variables to root
  useEffect(() => {
    if (!weather?.config) return
    const cfg = weather.config
    const root = document.documentElement
    root.style.setProperty('--accent', cfg.accent_color)
    root.style.setProperty('--accent-rgb', cfg.accent_rgb)
    root.style.setProperty('--glass-bg', cfg.glass_bg)
    root.style.setProperty('--glass-border', cfg.border_color)
    root.style.setProperty('--text-primary', cfg.text_primary)
    root.style.setProperty('--text-secondary', cfg.text_secondary)
  }, [weather])

  // Apply butterfly accent override (higher priority than weather)
  useEffect(() => {
    if (!butterfly.params?.accentHex) return
    // Only override if butterfly has triggered at least once
    if (butterfly.lastChanges?.some(c => c.param === 'accentColor')) {
      document.documentElement.style.setProperty('--accent', butterfly.params.accentHex)
      document.documentElement.style.setProperty('--accent-rgb', butterfly.params.accentRgb)
    }
  }, [butterfly.params, butterfly.lastChanges])

  // Check LM Studio on mount
  useEffect(() => {
    fetch(`${API}/health`)
      .then(r => r.json())
      .then(d => setOllamaStatus(d.lm_studio))
      .catch(() => setOllamaStatus({ available: false }))
  }, [])

  const handleUploadSuccess = useCallback(async (data) => {
    setDocStatus({
      doc_loaded: true,
      doc_name: data.filename,
      chunk_count: data.chunks_added,
      total_chunks: data.total_chunks,
    })
    // Trigger butterfly effect
    await butterfly.trigger()
  }, [butterfly.trigger])

  const handleReset = useCallback(async () => {
    await fetch(`${API}/reset`, { method: 'DELETE' })
    setDocStatus({ doc_loaded: false, doc_name: '', chunk_count: 0 })
  }, [])

  const countryOptions = Country.getAllCountries().map(c => ({ value: c.isoCode, label: c.name }))
  const availableCities = selectedCountry ? CSCity.getCitiesOfCountry(selectedCountry.value) : []
  const cityOptions = availableCities.map(c => ({ value: c.name, label: c.name }))

  const handleCountryChange = (option) => {
    setSelectedCountry(option)
    setSelectedCity(null) // reset city when country changes
  }

  const handleCitySubmit = (e) => {
    e.preventDefault()
    const location = selectedCity ? selectedCity.label : (selectedCountry ? selectedCountry.label : null)
    if (location) {
      setCity(location)
      setShowSettings(false)
    }
  }

  const selectStyles = {
    control: (base, state) => ({ ...base, background: 'rgba(255,255,255,0.04)', borderColor: state.isFocused ? 'rgba(255,255,255,0.3)' : 'rgba(255,255,255,0.1)', borderRadius: '8px', boxShadow: 'none', minHeight: '34px' }),
    menu: (base) => ({ ...base, background: '#111520', border: '1px solid rgba(255,255,255,0.1)', zIndex: 100 }),
    option: (base, state) => ({ ...base, background: state.isFocused ? 'rgba(255,255,255,0.1)' : 'transparent', color: '#e2e8f0', cursor: 'pointer', fontSize: '0.8rem' }),
    singleValue: (base) => ({ ...base, color: 'var(--text-primary)' }),
    input: (base) => ({ ...base, color: 'var(--text-primary)' }),
    placeholder: (base) => ({ ...base, color: 'var(--text-muted)' })
  }

  const densityStyle = {
    tight: { gap: '0.5rem' },
    normal: { gap: '0.75rem' },
    relaxed: { gap: '1rem' },
  }[butterfly.params.layoutDensity] ?? { gap: '0.75rem' }

  return (
    <div
      id="app-root"
      className={theme.moodClass}
      style={{ height: '100vh', display: 'flex', flexDirection: 'column', position: 'relative' }}
    >
      {/* Weather Particles (behind everything) */}
      <WeatherParticles mood={mood} />

      {/* ─── Header ─────────────────────────────────────────────────── */}
      <header className="header" style={{ position: 'relative', zIndex: 10 }}>
        {/* Logo */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginRight: 'auto' }}>
          <div style={{
            width: 34, height: 34, borderRadius: '10px',
            background: 'rgba(var(--accent-rgb), 0.15)',
            border: '1px solid rgba(var(--accent-rgb), 0.25)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: '1.1rem',
          }}>
            🌧️
          </div>
          <div>
            <div style={{
              fontSize: '0.95rem', fontWeight: 800,
              letterSpacing: '-0.02em',
              color: 'var(--text-primary)',
              lineHeight: 1,
            }}
              className={mood === 'stormy' ? 'glitch-text' : ''}
            >
              RainDrop RAG
            </div>
            <div style={{ fontSize: '0.65rem', color: 'var(--text-muted)', letterSpacing: '0.05em' }}>
              LOCAL PDF · WEATHER SYNCED
            </div>
          </div>
        </div>

        {/* Weather Badge */}
        <WeatherBadge
          weather={weather}
          loading={weatherLoading}
          onRefetch={refetchWeather}
        />

        {/* Ollama status */}
        {ollamaStatus && (
          <div style={{
            display: 'flex', alignItems: 'center', gap: '5px',
            fontSize: '0.72rem',
            color: ollamaStatus.available ? 'var(--text-muted)' : '#F87171',
          }}>
            <div style={{
              width: 6, height: 6, borderRadius: '50%',
              background: ollamaStatus.available ? '#10B981' : '#EF4444',
              boxShadow: ollamaStatus.available ? '0 0 6px #10B981' : '0 0 6px #EF4444',
            }} />
            {ollamaStatus.available ? 'LM Studio live' : 'LM Studio offline'}
          </div>
        )}

        {/* Settings */}
        <button
          className="btn-ghost"
          style={{ padding: '0.4rem', display: 'flex', alignItems: 'center' }}
          onClick={() => setShowSettings(s => !s)}
          title="Settings"
          id="settings-btn"
        >
          <Settings size={15} />
        </button>
      </header>

      {/* Settings Panel (dropdown) */}
      {showSettings && (
        <div
          className="glass animate-fade-slide-up"
          style={{
            position: 'absolute', top: '65px', right: '1rem',
            width: '280px', padding: '1rem', zIndex: 50,
            boxShadow: '0 8px 32px rgba(0,0,0,0.4)',
          }}
        >
          <div style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '0.75rem' }}>
            ⚙️ Settings
          </div>
          <form onSubmit={handleCitySubmit}>
            <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginBottom: '0.35rem' }}>
              Weather Location
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              <Select
                options={countryOptions}
                value={selectedCountry}
                onChange={handleCountryChange}
                placeholder="Select Country..."
                styles={selectStyles}
              />

              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <div style={{ flex: 1 }}>
                  <Select
                    options={cityOptions}
                    value={selectedCity}
                    onChange={setSelectedCity}
                    placeholder={selectedCountry ? "Select City..." : "Select Country first"}
                    isDisabled={!selectedCountry}
                    styles={selectStyles}
                  />
                </div>

                <button type="submit" className="btn-accent" style={{ padding: '0.4rem 0.75rem', fontSize: '0.75rem' }} disabled={!selectedCountry}>
                  Set
                </button>
              </div>
            </div>
          </form>

          {ollamaStatus && (
            <div style={{ marginTop: '0.75rem', padding: '0.6rem', borderRadius: '8px', background: 'rgba(255,255,255,0.03)', fontSize: '0.72rem', color: 'var(--text-muted)' }}>
              <div style={{ marginBottom: '0.25rem', fontWeight: 600, color: 'var(--text-secondary)' }}>LM Studio</div>
              {ollamaStatus.available
                ? <div>✅ Models: {(ollamaStatus.models ?? []).join(', ') || 'none loaded'}</div>
                : <div>❌ Not connected — open LM Studio and <code style={{ color: 'var(--accent)' }}>Start Server</code></div>
              }
            </div>
          )}

          <div style={{ marginTop: '0.75rem', fontSize: '0.68rem', color: 'var(--text-muted)' }}>
            🦋 Current butterfly params:
            <div style={{ marginTop: '0.3rem', display: 'flex', flexWrap: 'wrap', gap: '0.3rem' }}>
              {[
                butterfly.params.fontId,
                butterfly.params.toneId,
                butterfly.params.accentId,
                butterfly.params.answerLengthId,
              ].map(p => (
                <span key={p} style={{
                  padding: '1px 6px', borderRadius: '999px',
                  background: 'rgba(var(--accent-rgb), 0.12)',
                  color: 'var(--accent)', fontSize: '0.65rem',
                }}>
                  {p}
                </span>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ─── Main Layout ─────────────────────────────────────────────── */}
      <div style={{
        flex: 1, display: 'flex', overflow: 'hidden',
        position: 'relative', zIndex: 5,
      }}>
        {/* ─── Sidebar ─────────────────────────────────────────────── */}
        <aside className="sidebar">
          {/* PDF Upload */}
          <div>
            <div style={{
              fontSize: '0.68rem', fontWeight: 700, letterSpacing: '0.1em',
              color: 'var(--text-muted)', textTransform: 'uppercase',
              marginBottom: '0.5rem', paddingLeft: '2px',
            }}>
              Document
            </div>
            <PDFUpload
              onUploadSuccess={handleUploadSuccess}
              onReset={handleReset}
              docStatus={docStatus}
            />
          </div>

          {/* Weather Info Card */}
          <div className="glass" style={{ padding: '0.85rem' }}>
            <div style={{
              fontSize: '0.68rem', fontWeight: 700, letterSpacing: '0.1em',
              color: 'var(--text-muted)', textTransform: 'uppercase',
              marginBottom: '0.6rem',
            }}>
              Weather Mode
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
              <span style={{ fontSize: '1.4rem' }}>{theme.emoji}</span>
              <div>
                <div style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                  {theme.label}
                </div>
                <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)' }}>
                  {theme.uiTheme}
                </div>
              </div>
            </div>
            <div style={{
              padding: '0.4rem 0.6rem', borderRadius: '8px',
              background: 'rgba(var(--accent-rgb), 0.08)',
              border: '1px solid rgba(var(--accent-rgb), 0.12)',
              fontSize: '0.72rem', color: 'var(--text-secondary)',
            }}>
              🤖 {theme.aiTone}
            </div>
          </div>

          {/* Butterfly State */}
          <div className="glass" style={{ padding: '0.85rem' }}>
            <div style={{
              fontSize: '0.68rem', fontWeight: 700, letterSpacing: '0.1em',
              color: 'var(--text-muted)', textTransform: 'uppercase',
              marginBottom: '0.6rem',
            }}>
              🦋 Butterfly State
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
              {[
                ['Font', butterfly.params.fontId],
                ['Tone', butterfly.params.toneId],
                ['Color', butterfly.params.accentId],
                ['Length', butterfly.params.answerLengthId],
                ['Density', butterfly.params.densityId],
              ].map(([label, value]) => (
                <div key={label} style={{
                  display: 'flex', justifyContent: 'space-between',
                  fontSize: '0.72rem',
                }}>
                  <span style={{ color: 'var(--text-muted)' }}>{label}</span>
                  <span style={{
                    color: 'var(--accent)', fontWeight: 600,
                    textTransform: 'capitalize',
                  }}>{value}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Footer */}
          <div style={{ marginTop: 'auto', fontSize: '0.65rem', color: 'var(--text-muted)', textAlign: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.4rem', marginBottom: '0.25rem' }}>
              <Zap size={9} style={{ color: 'var(--accent)' }} />
              Fully local · No cloud LLM
              <Zap size={9} style={{ color: 'var(--accent)' }} />
            </div>
            <div>Powered by Ollama + FAISS</div>
          </div>
        </aside>

        {/* ─── Chat Area ───────────────────────────────────────────── */}
        <main style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', minWidth: 0 }}>
          <ChatWindow
            mood={mood}
            butterflyParams={butterfly.params}
            docLoaded={docStatus.doc_loaded}
            greeting={butterfly.params.greeting}
          />
        </main>
      </div>

      {/* ─── Butterfly Toast ─────────────────────────────────────── */}
      <ButterflyToast
        message={butterfly.toastMessage}
        visible={butterfly.toastVisible}
        onDismiss={butterfly.dismissToast}
        changes={butterfly.lastChanges ?? []}
      />
    </div>
  )
}
