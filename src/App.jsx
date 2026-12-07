import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { X } from 'lucide-react'
import './App.css'

const FlowerCanvas = lazy(() => import('./FlowerCanvas.jsx'))
const memories = Array.from({ length: 12 }, (_, index) => {
  const number = String(index + 1).padStart(2, '0')
  return {
    id: `memory-${number}`,
    src: `${import.meta.env.BASE_URL}photos/memory-${number}.jpg`,
  }
})

const loveSymbols = [
  { kind: 'heart', motion: 'linger', finish: 'solid', tone: 'rose', left: '8%', top: '16%', size: 44, delay: '0s', duration: '8.5s', sway: '12px', tilt: '-16deg', glow: 0.92 },
  { kind: 'heart', motion: 'linger', finish: 'glass', tone: 'gold', left: '82%', top: '20%', size: 36, delay: '-3s', duration: '10s', sway: '-14px', tilt: '14deg', glow: 0.8 },
  { kind: 'rings', motion: 'linger', finish: 'line', tone: 'blush', left: '74%', top: '70%', size: 40, delay: '-1.4s', duration: '12s', sway: '8px', tilt: '-8deg', glow: 0.72 },
  { kind: 'heart', motion: 'rise', finish: 'solid', tone: 'rose', left: '5%', size: 26, delay: '-4s', duration: '17s', sway: '22px', tilt: '-10deg', glow: 0.88 },
  { kind: 'heart', motion: 'rise', finish: 'line', tone: 'blush', left: '14%', size: 18, delay: '-11s', duration: '21s', sway: '-16px', tilt: '8deg', glow: 0.7 },
  { kind: 'heart', motion: 'rise', finish: 'glass', tone: 'gold', left: '22%', size: 34, delay: '-2s', duration: '19s', sway: '18px', tilt: '-6deg', glow: 0.78 },
  { kind: 'rings', motion: 'rise', finish: 'line', tone: 'gold', left: '31%', size: 28, delay: '-15s', duration: '23s', sway: '-20px', tilt: '4deg', glow: 0.66 },
  { kind: 'heart', motion: 'rise', finish: 'solid', tone: 'lilac', left: '40%', size: 16, delay: '-8s', duration: '18s', sway: '10px', tilt: '-18deg', glow: 0.55 },
  { kind: 'heart', motion: 'rise', finish: 'line', tone: 'rose', left: '58%', size: 20, delay: '-6s', duration: '20s', sway: '-12px', tilt: '12deg', glow: 0.62 },
  { kind: 'heart', motion: 'rise', finish: 'solid', tone: 'gold', left: '67%', size: 30, delay: '-13s', duration: '16s', sway: '16px', tilt: '-8deg', glow: 0.86 },
  { kind: 'heart', motion: 'rise', finish: 'glass', tone: 'rose', left: '76%', size: 22, delay: '-1s', duration: '22s', sway: '-18px', tilt: '6deg', glow: 0.74 },
  { kind: 'rings', motion: 'rise', finish: 'line', tone: 'blush', left: '86%', size: 32, delay: '-9s', duration: '18s', sway: '14px', tilt: '-4deg', glow: 0.7 },
  { kind: 'heart', motion: 'rise', finish: 'solid', tone: 'rose', left: '93%', size: 18, delay: '-17s', duration: '24s', sway: '-10px', tilt: '16deg', glow: 0.8 },
  { kind: 'heart', motion: 'rise', finish: 'glass', tone: 'lilac', left: '48%', size: 14, delay: '-5s', duration: '26s', sway: '8px', tilt: '-12deg', glow: 0.45 },
]

function LoveGlyph({ symbol }) {
  const style = {
    left: symbol.left,
    top: symbol.top,
    width: symbol.size,
    height: symbol.kind === 'rings' ? symbol.size * 0.62 : symbol.size,
    animationDelay: symbol.delay,
    animationDuration: symbol.duration,
    '--sway': symbol.sway,
    '--tilt': symbol.tilt,
    '--glow': symbol.glow,
  }

  return (
    <span className={`love-mark is-${symbol.motion} is-${symbol.finish} tone-${symbol.tone}`} style={style}>
      {symbol.kind === 'rings' ? (
        <svg viewBox="0 0 36 22" aria-hidden="true">
          <circle cx="13" cy="11" r="7.2" />
          <circle cx="23" cy="11" r="7.2" />
        </svg>
      ) : (
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M12 20.6 10.6 19.3C5.4 14.6 2 11.5 2 7.8 2 4.7 4.4 2.4 7.5 2.4c1.7 0 3.4.8 4.5 2.1 1.1-1.3 2.8-2.1 4.5-2.1C19.6 2.4 22 4.7 22 7.8c0 3.7-3.4 6.8-8.6 11.5L12 20.6z" />
        </svg>
      )}
    </span>
  )
}

function App() {
  const [inside, setInside] = useState(false)
  const [selectedMemory, setSelectedMemory] = useState(null)
  const previousMemoryId = useRef(null)

  const openRandomMemory = () => {
    const availableMemories = memories.filter(
      (memory) => memory.id !== previousMemoryId.current,
    )
    const memory = availableMemories[Math.floor(Math.random() * availableMemories.length)]
    previousMemoryId.current = memory.id
    setSelectedMemory(memory)
    setInside(true)
  }

  const closeMemory = () => {
    setInside(false)
    setSelectedMemory(null)
  }

  useEffect(() => {
    if (!inside) return undefined

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') closeMemory()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [inside])

  return (
    <main className={`love-world${inside ? ' is-inside' : ''}`}>
      <div className="ambient-grid" aria-hidden="true" />
      <div className="ambient-orb orb-pink" aria-hidden="true" />
      <div className="ambient-orb orb-gold" aria-hidden="true" />
      <div className="love-field" aria-hidden="true">
        {loveSymbols.map((symbol) => (
          <LoveGlyph key={`${symbol.kind}-${symbol.left}-${symbol.delay}`} symbol={symbol} />
        ))}
      </div>

      <div className="flower-stage">
        <Suspense fallback={<div className="scene-loading" aria-label="Growing your flower" />}>
          <FlowerCanvas
            inside={inside}
            onPetalClick={openRandomMemory}
            selectedMemory={selectedMemory}
          />
        </Suspense>
      </div>

      <section className={`inside-world${inside ? ' is-visible' : ''}`} aria-hidden={!inside}>
        <button
          className="close-button"
          type="button"
          aria-label="Close the photo garden"
          onClick={closeMemory}
        >
          <X size={18} strokeWidth={1.6} />
        </button>
      </section>

      <footer className="love-signature">
        made with love by <span>ani</span> for <span>dishi</span>
      </footer>
    </main>
  )
}

export default App
