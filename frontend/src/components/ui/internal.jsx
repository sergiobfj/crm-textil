import { useEffect, useLayoutEffect, useRef, useState } from 'react'

export const cx = (...values) => values.filter(Boolean).join(' ')

export function LoadingMark() {
  return <span className="fio-loading-mark" aria-hidden="true" />
}

export function useControllable(value, defaultValue, onChange) {
  const [local, setLocal] = useState(defaultValue)
  const current = value === undefined ? local : value
  const set = next => {
    if (value === undefined) setLocal(next)
    onChange?.(next)
  }
  return [current, set]
}

// The shell observes its own width, including embedded reference compositions.
export function useCompactShell() {
  const ref = useRef(null)
  const [compact, setCompact] = useState(false)
  useEffect(() => {
    const element = ref.current
    const observer = new ResizeObserver(([entry]) => {
      const breakpoint = parseFloat(getComputedStyle(element).getPropertyValue('--breakpoint-mobile'))
      setCompact(entry.contentRect.width < breakpoint)
    })
    observer.observe(element)
    return () => observer.disconnect()
  }, [])
  return [ref, compact]
}

export function useOverlayPosition(open, anchorRef, overlayRef, align = 'end', preferredSide = 'bottom') {
  const [position, setPosition] = useState({ visibility: 'hidden' })
  useLayoutEffect(() => {
    if (!open) return
    const anchor = anchorRef.current
    const overlay = overlayRef.current
    if (!anchor || !overlay) return
    const update = () => {
      const rect = anchor.getBoundingClientRect()
      const box = overlay.getBoundingClientRect()
      const tokens = getComputedStyle(anchor)
      const gap = parseFloat(tokens.getPropertyValue('--space-8'))
      const gutter = parseFloat(tokens.getPropertyValue('--space-16'))
      const desiredLeft = align === 'center' ? rect.left + (rect.width - box.width) / 2 : align === 'start' ? rect.left : rect.right - box.width
      const above = rect.top - box.height - gap
      const below = rect.bottom + gap
      const desiredTop = preferredSide === 'top' ? (above >= gutter ? above : below) : (below + box.height <= innerHeight - gutter ? below : above)
      const left = Math.max(gutter, Math.min(desiredLeft, innerWidth - box.width - gutter))
      const top = Math.max(gutter, Math.min(desiredTop, innerHeight - box.height - gutter))
      setPosition(previous => previous.left === left && previous.top === top && previous.visibility === 'visible' ? previous : { left, top, visibility: 'visible' })
    }
    update()
    const observer = new ResizeObserver(update)
    observer.observe(overlay)
    window.addEventListener('resize', update)
    window.addEventListener('scroll', update, true)
    return () => { observer.disconnect(); window.removeEventListener('resize', update); window.removeEventListener('scroll', update, true) }
  }, [open, anchorRef, overlayRef, align, preferredSide])
  return position
}
