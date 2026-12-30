import { useEffect, useRef } from 'react'
import { toast, useStore } from '../state/store'

// A tour can fill the visual viewport even where the browser cannot hide its bars.
// This state is deliberately transient: a native request requires a user gesture.
let showedHint = false

function showHomeScreenHint() {
  const ios = navigator as Navigator & { standalone?: boolean }
  if (showedHint || ios.standalone !== false || matchMedia('(display-mode: standalone)').matches) return
  showedHint = true
  toast('Pentru tur fără barele Safari, apasă Partajați → Adăugați la ecranul principal și deschide aplicația de acolo.')
}

export function useTourFullscreen(available: boolean) {
  const full = useStore(s => s.tourFull)
  const enterButton = useRef<HTMLButtonElement>(null)
  const exitButton = useRef<HTMLButtonElement>(null)
  const wasFull = useRef(false)

  useEffect(() => {
    if (full) exitButton.current?.focus({ preventScroll: true })
    else if (wasFull.current) enterButton.current?.focus({ preventScroll: true })
    wasFull.current = full
  }, [full])

  useEffect(() => {
    if (!full) return
    if (!available) { leaveTourFullscreen(); return }
    // Esc, browser UI and OS gestures can all exit outside React.
    const changed = () => {
      if (!document.fullscreenElement) useStore.setState({ tourFull: false })
    }
    document.addEventListener('fullscreenchange', changed)
    return () => document.removeEventListener('fullscreenchange', changed)
  }, [available, full])

  return { full, enterButton, exitButton }
}

export async function enterTourFullscreen() {
  if (useStore.getState().dragging) return
  useStore.setState({ tourFull: true })
  if (!document.fullscreenEnabled || !document.documentElement.requestFullscreen) {
    showHomeScreenHint()
    return
  }
  try {
    await document.documentElement.requestFullscreen({ navigationUI: 'hide' })
    // The visitor may already have tapped the exit button during the transition.
    if (!useStore.getState().tourFull && document.fullscreenElement) await document.exitFullscreen()
  } catch {
    // A denied request still leaves the browser-sized tour usable.
    if (useStore.getState().tourFull) showHomeScreenHint()
  }
}

export function leaveTourFullscreen() {
  useStore.setState({ tourFull: false })
  if (document.fullscreenElement === document.documentElement) {
    void document.exitFullscreen().catch(() => { /* already exiting via browser UI */ })
  }
}
