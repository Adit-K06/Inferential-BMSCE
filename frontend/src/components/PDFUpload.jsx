import { useState, useRef, useCallback } from 'react'
import { Upload, FileText, CheckCircle, Loader2, AlertCircle, Trash2 } from 'lucide-react'

export default function PDFUpload({ onUploadSuccess, onReset, docStatus }) {
  const [isDragging, setIsDragging] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [uploadError, setUploadError] = useState(null)
  const inputRef = useRef(null)

  const handleFile = useCallback(async (file) => {
    if (!file) return
    if (!file.name.toLowerCase().endsWith('.pdf')) {
      setUploadError('Please upload a PDF file.')
      return
    }
    setUploadError(null)
    setUploading(true)
    try {
      const form = new FormData()
      form.append('file', file)
      const res = await fetch('/api/upload', { method: 'POST', body: form })
      const data = await res.json()
      if (!res.ok) throw new Error(data.detail ?? 'Upload failed')
      onUploadSuccess(data)
    } catch (err) {
      setUploadError(err.message)
    } finally {
      setUploading(false)
    }
  }, [onUploadSuccess])

  const onDrop = useCallback((e) => {
    e.preventDefault()
    setIsDragging(false)
    const file = e.dataTransfer.files[0]
    handleFile(file)
  }, [handleFile])

  const onDragOver = (e) => { e.preventDefault(); setIsDragging(true) }
  const onDragLeave = () => setIsDragging(false)
  const onInputChange = (e) => handleFile(e.target.files[0])

  // Loaded state
  if (docStatus?.doc_loaded && !uploading) {
    return (
      <div className="glass" style={{ padding: '1rem' }}>
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.75rem' }}>
          <div style={{
            width: 36, height: 36, borderRadius: '10px',
            background: 'rgba(var(--accent-rgb), 0.15)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            flexShrink: 0,
          }}>
            <CheckCircle size={18} style={{ color: 'var(--accent)' }} />
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '2px' }}>
              Document Ready
            </div>
            <div style={{
              fontSize: '0.72rem', color: 'var(--text-secondary)',
              overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
            }} title={docStatus.doc_name}>
              📄 {docStatus.doc_name}
            </div>
            <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)', marginTop: '3px' }}>
              {docStatus.chunk_count} chunks indexed
            </div>
          </div>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.75rem' }}>
          <button
            className="btn-ghost"
            style={{ flex: 1, fontSize: '0.72rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '4px' }}
            onClick={() => inputRef.current?.click()}
          >
            <Upload size={11} /> New PDF
          </button>
          <button
            className="btn-ghost"
            style={{ fontSize: '0.72rem', display: 'flex', alignItems: 'center', gap: '4px', color: '#F87171' }}
            onClick={onReset}
            title="Clear document"
          >
            <Trash2 size={11} />
          </button>
        </div>
        <input ref={inputRef} type="file" accept=".pdf" onChange={onInputChange} style={{ display: 'none' }} />
      </div>
    )
  }

  return (
    <div>
      <div
        className={`upload-zone ${isDragging ? 'drag-over' : ''}`}
        style={{
          padding: '1.5rem 1rem',
          display: 'flex', flexDirection: 'column',
          alignItems: 'center', gap: '0.75rem',
          textAlign: 'center',
          transition: 'all 0.3s ease',
          position: 'relative', overflow: 'hidden',
        }}
        onDrop={onDrop}
        onDragOver={onDragOver}
        onDragLeave={onDragLeave}
        onClick={() => !uploading && inputRef.current?.click()}
      >
        {/* Animated bg on drag */}
        {isDragging && (
          <div style={{
            position: 'absolute', inset: 0,
            background: 'rgba(var(--accent-rgb), 0.05)',
            animation: 'fadeIn 0.2s ease',
          }} />
        )}

        {uploading ? (
          <>
            <div style={{ position: 'relative' }}>
              <Loader2
                size={32}
                style={{ color: 'var(--accent)', animation: 'spin-slow 1s linear infinite' }}
              />
            </div>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', fontWeight: 500 }}>
              Processing PDF…
            </div>
            <div style={{ width: '80%', height: '3px', background: 'rgba(255,255,255,0.06)', borderRadius: '2px', overflow: 'hidden' }}>
              <div className="progress-bar" style={{ height: '100%' }} />
            </div>
          </>
        ) : (
          <>
            <div style={{
              width: 44, height: 44, borderRadius: '12px',
              background: 'rgba(var(--accent-rgb), 0.12)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              animation: isDragging ? 'float 1s ease-in-out infinite' : 'float 3s ease-in-out infinite',
              transition: 'transform 0.3s',
            }}>
              <Upload size={20} style={{ color: 'var(--accent)' }} />
            </div>
            <div>
              <div style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '3px' }}>
                Drop your PDF here
              </div>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                or click to browse · max 50MB
              </div>
            </div>
            <div style={{
              fontSize: '0.68rem', color: 'var(--text-muted)',
              padding: '3px 10px', borderRadius: '999px',
              background: 'rgba(var(--accent-rgb), 0.08)',
              border: '1px solid rgba(var(--accent-rgb), 0.12)',
            }}>
              🦋 Upload triggers butterfly effect
            </div>
          </>
        )}
      </div>

      {uploadError && (
        <div style={{
          marginTop: '0.5rem', padding: '0.5rem 0.75rem',
          borderRadius: '8px', background: 'rgba(239, 68, 68, 0.1)',
          border: '1px solid rgba(239, 68, 68, 0.2)',
          display: 'flex', alignItems: 'center', gap: '0.5rem',
          fontSize: '0.75rem', color: '#FCA5A5',
        }}>
          <AlertCircle size={13} />
          {uploadError}
        </div>
      )}

      <input ref={inputRef} type="file" accept=".pdf" onChange={onInputChange} style={{ display: 'none' }} />
    </div>
  )
}
