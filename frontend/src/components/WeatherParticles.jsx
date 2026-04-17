import { useEffect, useRef } from 'react'

export default function WeatherParticles({ mood }) {
  const containerRef = useRef(null)

  useEffect(() => {
    const container = containerRef.current
    if (!container) return
    container.innerHTML = ''

    if (mood === 'rainy') {
      for (let i = 0; i < 35; i++) {
        const drop = document.createElement('div')
        drop.className = 'rain-particle'
        const left = Math.random() * 100
        const delay = Math.random() * 4
        const duration = 0.8 + Math.random() * 1.2
        const height = 12 + Math.random() * 20
        const opacity = 0.3 + Math.random() * 0.4
        drop.style.cssText = `
          left: ${left}%;
          height: ${height}px;
          opacity: ${opacity};
          animation-duration: ${duration}s;
          animation-delay: ${delay}s;
          top: -${height}px;
        `
        container.appendChild(drop)
      }
    } else if (mood === 'sunny') {
      for (let i = 0; i < 18; i++) {
        const spark = document.createElement('div')
        spark.className = 'sparkle-particle'
        const left = Math.random() * 100
        const top = Math.random() * 100
        const delay = Math.random() * 4
        const dur = 2 + Math.random() * 3
        const size = 2 + Math.random() * 4
        spark.style.cssText = `
          left: ${left}%;
          top: ${top}%;
          width: ${size}px;
          height: ${size}px;
          animation-duration: ${dur}s;
          animation-delay: ${delay}s;
          opacity: 0.6;
        `
        container.appendChild(spark)
      }
    } else if (mood === 'stormy') {
      for (let i = 0; i < 25; i++) {
        const streak = document.createElement('div')
        streak.className = 'stormy-particle'
        const left = Math.random() * 100
        const delay = Math.random() * 3
        const duration = 0.5 + Math.random() * 0.8
        const height = 30 + Math.random() * 60
        streak.style.cssText = `
          left: ${left}%;
          height: ${height}px;
          opacity: ${0.2 + Math.random() * 0.4};
          animation-duration: ${duration}s;
          animation-delay: ${delay}s;
          top: -${height}px;
          transform: skewX(-15deg);
        `
        container.appendChild(streak)
      }
    } else if (mood === 'cloudy') {
      // Subtle floating motes
      for (let i = 0; i < 8; i++) {
        const mote = document.createElement('div')
        const left = Math.random() * 100
        const top = 10 + Math.random() * 80
        const size = 2 + Math.random() * 6
        const delay = Math.random() * 5
        const dur = 4 + Math.random() * 4
        mote.style.cssText = `
          position: absolute;
          left: ${left}%;
          top: ${top}%;
          width: ${size}px;
          height: ${size}px;
          border-radius: 50%;
          background: rgba(107, 114, 128, 0.25);
          animation: float ${dur}s ease-in-out ${delay}s infinite;
        `
        container.appendChild(mote)
      }
    } else if (mood === 'snowy') {
      for (let i = 0; i < 40; i++) {
        const flake = document.createElement('div')
        flake.className = 'snow-particle'
        const left = Math.random() * 100
        const delay = Math.random() * 5
        const duration = 2.5 + Math.random() * 3
        const size = 2 + Math.random() * 5
        flake.style.cssText = `
          left: ${left}%;
          width: ${size}px;
          height: ${size}px;
          opacity: ${0.4 + Math.random() * 0.6};
          animation-duration: ${duration}s;
          animation-delay: ${delay}s;
          top: -20px;
        `
        container.appendChild(flake)
      }
    }
  }, [mood])

  return (
    <div ref={containerRef} className="particles-container" aria-hidden="true" />
  )
}
