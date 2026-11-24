import { useEffect, useRef } from "react"
import { XylophoneApp } from "./XylophoneApp"

export interface XylophoneHeroProps {
  className?: string
  isMobile?: boolean
  paused?: boolean
  onLoaded?: () => void
}

export const XylophoneHero = ({
  className = "",
  isMobile,
  paused = false,
  onLoaded,
}: XylophoneHeroProps) => {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const appRef = useRef<XylophoneApp | null>(null)

  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    const app = new XylophoneApp({
      container,
      isMobile,
      onLoaded,
    })
    appRef.current = app

    // expose for diagnostic and testing
    if (typeof window !== "undefined") {
      (window as unknown as { __XYLOPHONE_APP__?: XylophoneApp }).__XYLOPHONE_APP__ = app
    }

    return () => {
      app.dispose()
      appRef.current = null
      if (typeof window !== "undefined") {
        delete (window as unknown as { __XYLOPHONE_APP__?: XylophoneApp }).__XYLOPHONE_APP__
      }
    }
  }, [isMobile, onLoaded])

  useEffect(() => {
    const app = appRef.current
    if (!app) return

    if (paused) {
      app.pause()
    } else {
      app.resume()
    }
  }, [paused])

  return (
    <div
      ref={containerRef}
      className={`xylophone-hero-container ${className}`}
      style={{
        position: "absolute",
        top: 0,
        left: 0,
        width: "100%",
        height: "100%",
        overflow: "hidden",
        pointerEvents: "auto",
      }}
    />
  )
}
