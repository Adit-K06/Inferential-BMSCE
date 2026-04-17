import { Bot, User, Copy, Check } from 'lucide-react'
import { useState } from 'react'

export default function MessageBubble({ message, mood, isStreaming }) {
  const [copied, setCopied] = useState(false)
  const isUser = message.role === 'user'

  const handleCopy = async () => {
    await navigator.clipboard.writeText(message.content)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  // Format markdown-ish content for AI responses
  const formatContent = (text) => {
    if (isUser) return <span style={{ whiteSpace: 'pre-wrap' }}>{text}</span>

    // Split by newlines and apply simple formatting
    const lines = text.split('\n')
    return lines.map((line, i) => {
      // Bullet points
      if (line.startsWith('• ') || line.startsWith('- ') || line.startsWith('* ')) {
        return (
          <div key={i} style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.2rem' }}>
            <span style={{ color: 'var(--accent)', flexShrink: 0, marginTop: '1px' }}>▸</span>
            <span>{line.slice(2)}</span>
          </div>
        )
      }
      // Numbered list
      if (/^\d+\.\s/.test(line)) {
        const num = line.match(/^(\d+)\./)[1]
        return (
          <div key={i} style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.2rem' }}>
            <span style={{
              color: 'var(--accent)', fontWeight: 700, fontSize: '0.75rem',
              minWidth: '1.2rem', textAlign: 'right', flexShrink: 0,
            }}>{num}.</span>
            <span>{line.replace(/^\d+\.\s/, '')}</span>
          </div>
        )
      }
      // Bold headers
      if (line.startsWith('**') && line.endsWith('**')) {
        return <div key={i} style={{ fontWeight: 700, color: 'var(--text-primary)', marginTop: '0.5rem', marginBottom: '0.2rem' }}>{line.slice(2, -2)}</div>
      }
      // Empty line = paragraph break
      if (!line.trim()) return <div key={i} style={{ height: '0.5rem' }} />
      return <div key={i}>{line}</div>
    })
  }

  return (
    <div
      className="animate-fade-slide-up"
      style={{
        display: 'flex',
        flexDirection: isUser ? 'row-reverse' : 'row',
        gap: '0.6rem',
        alignItems: 'flex-start',
      }}
    >
      {/* Avatar */}
      <div style={{
        width: 28, height: 28,
        borderRadius: isUser ? '8px 8px 4px 8px' : '8px 8px 8px 4px',
        background: isUser
          ? `rgba(var(--accent-rgb), 0.25)`
          : 'rgba(255, 255, 255, 0.07)',
        border: `1px solid ${isUser ? 'rgba(var(--accent-rgb), 0.35)' : 'rgba(255,255,255,0.1)'}`,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        flexShrink: 0,
      }}>
        {isUser
          ? <User size={13} style={{ color: 'var(--accent)' }} />
          : <Bot size={13} style={{ color: 'var(--text-secondary)' }} />
        }
      </div>

      {/* Bubble */}
      <div
        className={isUser ? 'message-user' : `message-ai ${mood === 'rainy' ? 'mood-rainy-bubble' : ''}`}
        style={{
          maxWidth: '78%',
          padding: '0.65rem 0.9rem',
          fontSize: '0.875rem',
          lineHeight: '1.65',
          color: isUser ? 'var(--text-primary)' : 'var(--text-primary)',
          position: 'relative',
        }}
      >
        {/* Streaming indicator */}
        {isStreaming && !message.content && (
          <div style={{ display: 'flex', gap: '4px', alignItems: 'center', padding: '4px 0' }}>
            <div className="typing-dot" />
            <div className="typing-dot" />
            <div className="typing-dot" />
          </div>
        )}

        {/* Content */}
        <div className={isStreaming ? 'streaming-cursor' : ''}>
          {formatContent(message.content)}
        </div>

        {/* Copy button for AI messages */}
        {!isUser && message.content && !isStreaming && (
          <button
            onClick={handleCopy}
            title="Copy response"
            style={{
              position: 'absolute', bottom: '0.4rem', right: '0.4rem',
              background: 'none', border: 'none', cursor: 'pointer',
              color: 'var(--text-muted)', padding: '3px', borderRadius: '5px',
              opacity: 0, transition: 'opacity 0.2s, color 0.2s',
              display: 'flex', alignItems: 'center',
            }}
            className="copy-btn"
            onMouseEnter={e => e.currentTarget.style.opacity = '1'}
            onMouseLeave={e => e.currentTarget.style.opacity = '0'}
          >
            {copied ? <Check size={11} style={{ color: 'var(--accent)' }} /> : <Copy size={11} />}
          </button>
        )}
      </div>
    </div>
  )
}
