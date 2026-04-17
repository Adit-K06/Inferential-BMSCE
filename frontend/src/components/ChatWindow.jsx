import { useState, useRef, useEffect, useCallback } from 'react'
import { Send, Square, MessageSquare, Sparkles } from 'lucide-react'
import MessageBubble from './MessageBubble'

const WELCOME_LINES = [
  'Ask anything about your document.',
  'The AI tone changes with the weather outside.',
  'Upload a PDF to get started.',
]

export default function ChatWindow({ mood, butterflyParams, docLoaded, greeting }) {
  const [messages, setMessages] = useState([])
  const [input, setInput] = useState('')
  const [isStreaming, setIsStreaming] = useState(false)
  const [streamingId, setStreamingId] = useState(null)
  const abortRef = useRef(null)
  const messagesEndRef = useRef(null)
  const inputRef = useRef(null)

  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [])

  useEffect(() => {
    scrollToBottom()
  }, [messages, scrollToBottom])

  const stopStreaming = () => {
    abortRef.current?.abort()
    setIsStreaming(false)
    setStreamingId(null)
  }

  const sendMessage = useCallback(async () => {
    const q = input.trim()
    if (!q || isStreaming) return

    const userMsg = { id: Date.now(), role: 'user', content: q }
    const aiId = Date.now() + 1
    const aiMsg = { id: aiId, role: 'assistant', content: '' }

    setMessages(prev => [...prev, userMsg, aiMsg])
    setInput('')
    setIsStreaming(true)
    setStreamingId(aiId)

    const controller = new AbortController()
    abortRef.current = controller

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          question: q,
          weather_mood: mood ?? 'cloudy',
          tone_description: butterflyParams?.toneDescription ?? 'balanced and neutral',
          answer_instruction: butterflyParams?.answerInstruction ?? 'Give balanced answers.',
          temperature: butterflyParams?.temperature ?? 0.5,
        }),
      })

      if (!res.ok) {
        const err = await res.json()
        throw new Error(err.detail ?? 'Request failed')
      }

      const reader = res.body.getReader()
      const decoder = new TextDecoder()
      let accumulated = ''

      while (true) {
        const { done, value } = await reader.read()
        if (done) break

        const chunk = decoder.decode(value, { stream: true })
        const lines = chunk.split('\n')

        for (const line of lines) {
          if (!line.startsWith('data: ')) continue
          const token = line.slice(6)
          if (token === '[DONE]') break
          accumulated += token
          const snap = accumulated
          setMessages(prev =>
            prev.map(m => m.id === aiId ? { ...m, content: snap } : m)
          )
        }
      }
    } catch (err) {
      if (err.name !== 'AbortError') {
        setMessages(prev =>
          prev.map(m =>
            m.id === aiId
              ? { ...m, content: `❌ ${err.message}` }
              : m
          )
        )
      }
    } finally {
      setIsStreaming(false)
      setStreamingId(null)
      abortRef.current = null
      setTimeout(() => inputRef.current?.focus(), 100)
    }
  }, [input, isStreaming, mood, butterflyParams])

  const onKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      sendMessage()
    }
  }

  const moodInfo = {
    sunny: { hint: 'Concise & confident answers', icon: '☀️' },
    rainy: { hint: 'Verbose & reflective answers', icon: '🌧️' },
    stormy: { hint: 'Urgent bullet-point answers', icon: '⛈️' },
    cloudy: { hint: 'Neutral, balanced answers', icon: '☁️' },
  }
  const currentMoodInfo = moodInfo[mood] ?? moodInfo.cloudy

  return (
    <div style={{
      flex: 1, display: 'flex', flexDirection: 'column',
      height: '100%', overflow: 'hidden', position: 'relative',
    }}>
      {/* Messages area */}
      <div className="chat-messages">
        {messages.length === 0 ? (
          <div style={{
            flex: 1, display: 'flex', flexDirection: 'column',
            alignItems: 'center', justifyContent: 'center',
            minHeight: '60%', gap: '1.5rem', textAlign: 'center',
            padding: '2rem',
          }}>
            {/* Central icon */}
            <div style={{
              width: 72, height: 72, borderRadius: '20px',
              background: 'rgba(var(--accent-rgb), 0.1)',
              border: '1px solid rgba(var(--accent-rgb), 0.2)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              animation: 'float 3s ease-in-out infinite',
              boxShadow: '0 0 40px rgba(var(--accent-rgb), 0.1)',
            }}>
              <span style={{ fontSize: '2rem' }}>{currentMoodInfo.icon}</span>
            </div>

            {/* Greeting */}
            <div style={{ maxWidth: '360px' }}>
              <p style={{
                fontSize: '1rem', fontWeight: 500,
                color: 'var(--text-primary)',
                lineHeight: 1.6, margin: 0,
              }}>
                {docLoaded ? greeting : '🌿 Upload a PDF to begin your conversation'}
              </p>
            </div>

            {/* AI tone hint */}
            <div style={{
              display: 'flex', alignItems: 'center', gap: '0.5rem',
              padding: '0.4rem 1rem', borderRadius: '999px',
              background: 'rgba(var(--accent-rgb), 0.08)',
              border: '1px solid rgba(var(--accent-rgb), 0.15)',
              fontSize: '0.78rem', color: 'var(--text-secondary)',
            }}>
              <Sparkles size={12} style={{ color: 'var(--accent)' }} />
              AI mode: {currentMoodInfo.hint}
            </div>

            {!docLoaded && (
              <div style={{
                display: 'flex', flexDirection: 'column', gap: '0.4rem',
                marginTop: '0.5rem',
              }}>
                {WELCOME_LINES.map((line, i) => (
                  <div key={i} style={{
                    fontSize: '0.78rem', color: 'var(--text-muted)',
                    display: 'flex', alignItems: 'center', gap: '0.4rem',
                  }}>
                    <span style={{ color: 'var(--accent)', fontSize: '0.6rem' }}>◆</span>
                    {line}
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : (
          messages.map(msg => (
            <MessageBubble
              key={msg.id}
              message={msg}
              mood={mood}
              isStreaming={isStreaming && msg.id === streamingId}
            />
          ))
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input area */}
      <div style={{
        padding: '0.75rem 1.25rem 1rem',
        borderTop: '1px solid rgba(255, 255, 255, 0.06)',
        background: 'rgba(0,0,0,0.15)',
        backdropFilter: 'blur(8px)',
      }}>
        {/* Mood indicator strip */}
        <div style={{
          display: 'flex', alignItems: 'center', gap: '0.5rem',
          marginBottom: '0.6rem', fontSize: '0.72rem', color: 'var(--text-muted)',
        }}>
          <div style={{
            width: 6, height: 6, borderRadius: '50%',
            background: 'var(--accent)',
            animation: 'pulse-glow 2s ease-in-out infinite',
          }} />
          <span>
            {isStreaming ? 'AI is thinking…' : `${currentMoodInfo.hint} · ${butterflyParams?.toneDescription ?? 'neutral tone'}`}
          </span>
          {!docLoaded && (
            <span style={{
              marginLeft: 'auto', color: '#F87171',
              display: 'flex', alignItems: 'center', gap: '3px',
            }}>
              ⚠ No document loaded
            </span>
          )}
        </div>

        <div style={{ display: 'flex', gap: '0.6rem', alignItems: 'flex-end' }}>
          <textarea
            ref={inputRef}
            className="chat-input"
            rows={2}
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={onKeyDown}
            placeholder={docLoaded ? 'Ask about your document…' : 'Upload a PDF first…'}
            disabled={!docLoaded || isStreaming}
            style={{ maxHeight: '120px', flex: 1 }}
          />
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
            {isStreaming ? (
              <button
                className="btn-accent"
                onClick={stopStreaming}
                title="Stop generation"
                style={{
                  padding: '0.6rem',
                  background: 'rgba(239, 68, 68, 0.2)',
                  border: '1px solid rgba(239, 68, 68, 0.35)',
                }}
              >
                <Square size={16} style={{ color: '#F87171' }} />
              </button>
            ) : (
              <button
                className="btn-accent"
                onClick={sendMessage}
                disabled={!input.trim() || !docLoaded}
                title="Send (Enter)"
                style={{ padding: '0.6rem' }}
              >
                <Send size={16} />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
