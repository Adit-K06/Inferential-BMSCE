import { useState, useCallback } from 'react'

const DEFAULT_PARAMS = {
  fontId: 'default',
  fontCss: "'Inter', 'Segoe UI', sans-serif",
  toneId: 'casual',
  toneDescription: 'friendly and conversational',
  accentId: 'teal',
  accentHex: '#14B8A6',
  accentRgb: '20, 184, 166',
  answerLengthId: 'medium',
  answerInstruction: 'Give balanced, paragraph-length answers.',
  densityId: 'comfortable',
  layoutDensity: 'normal',
  temperature: 0.5,
  greeting: '🌿 A new chapter begins — drop your PDF and let\'s explore.',
}

export function useButterflyEffect() {
  const [params, setParams] = useState(DEFAULT_PARAMS)
  const [lastChanges, setLastChanges] = useState(null)
  const [toastVisible, setToastVisible] = useState(false)
  const [toastMessage, setToastMessage] = useState('')
  const [isTriggering, setIsTriggering] = useState(false)

  const trigger = useCallback(async () => {
    try {
      setIsTriggering(true)
      const currentForApi = {
        fontId: params.fontId,
        toneId: params.toneId,
        accentId: params.accentId,
        answerLengthId: params.answerLengthId,
        densityId: params.densityId,
        greeting: params.greeting,
      }

      const res = await fetch('/api/butterfly', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ current_params: currentForApi }),
      })
      const data = await res.json()

      const newParams = {
        fontId: data.font_id ?? params.fontId,
        fontCss: data.font_css ?? params.fontCss,
        toneId: data.tone_id ?? params.toneId,
        toneDescription: data.tone_description ?? params.toneDescription,
        accentId: data.accent_id ?? params.accentId,
        accentHex: data.accent_hex ?? params.accentHex,
        accentRgb: data.accent_rgb ?? params.accentRgb,
        answerLengthId: data.answer_length_id ?? params.answerLengthId,
        answerInstruction: data.answer_instruction ?? params.answerInstruction,
        densityId: data.density_id ?? params.densityId,
        layoutDensity: data.layout_density ?? params.layoutDensity,
        temperature: data.temperature ?? params.temperature,
        greeting: data.greeting ?? params.greeting,
      }

      setParams(newParams)
      setLastChanges(data.changes)
      setToastMessage(data.toast)
      setToastVisible(true)

      // Apply butterfly CSS overrides
      document.documentElement.style.setProperty('--butterfly-font', newParams.fontCss)

      // Auto-hide toast
      setTimeout(() => setToastVisible(false), 5500)

      return newParams
    } catch (err) {
      console.error('Butterfly effect failed:', err)
    } finally {
      setIsTriggering(false)
    }
  }, [params])

  const dismissToast = useCallback(() => setToastVisible(false), [])

  return {
    params,
    lastChanges,
    toastVisible,
    toastMessage,
    isTriggering,
    trigger,
    dismissToast,
  }
}
