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

    // expose for diagnostic and testing only in DEV or ?sandbox=xylophone
    const isDevOrSandbox =
      import.meta.env.DEV ||
      (typeof window !== "undefined" && window.location.search.includes("sandbox=xylophone"))

    if (isDevOrSandbox && typeof window !== "undefined") {
      (window as unknown as { __XYLOPHONE_APP__?: XylophoneApp }).__XYLOPHONE_APP__ = app
    }

    return () => {
      const infoBefore = app.getRendererInfo()
      app.dispose()
      const infoAfter = app.getRendererInfo()
      if (isDevOrSandbox && typeof window !== "undefined") {
        (window as unknown as {
          __XYLOPHONE_DISPOSE_RECORD__?: {
            before: unknown
            after: { memory: { geometries: number; textures: number } }
          }
        }).__XYLOPHONE_DISPOSE_RECORD__ = {
          before: infoBefore,
          after: infoAfter,
        }
        delete (window as unknown as { __XYLOPHONE_APP__?: XylophoneApp }).__XYLOPHONE_APP__
      }
      appRef.current = null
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
