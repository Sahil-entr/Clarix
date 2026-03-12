import { useEffect, useState, useRef } from 'react'

export function useCountUp(target: number, duration = 1200, delay = 0) {
  const [count, setCount] = useState(0)
  const rafRef = useRef<number | null>(null)

  useEffect(() => {
    if (target === 0) { setCount(0); return }

    const timeout = setTimeout(() => {
      const start     = performance.now()
      const startVal  = 0

      const tick = (now: number) => {
        const elapsed  = now - start
        const progress = Math.min(elapsed / duration, 1)

        // Ease out expo
        const eased = progress === 1 ? 1 : 1 - Math.pow(2, -10 * progress)
        setCount(Math.round(startVal + (target - startVal) * eased))

        if (progress < 1) rafRef.current = requestAnimationFrame(tick)
      }

      rafRef.current = requestAnimationFrame(tick)
    }, delay)

    return () => {
      clearTimeout(timeout)
      if (rafRef.current) cancelAnimationFrame(rafRef.current)
    }
  }, [target, duration, delay])

  return count
}