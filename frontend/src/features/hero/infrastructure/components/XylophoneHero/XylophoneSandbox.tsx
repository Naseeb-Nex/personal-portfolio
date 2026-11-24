import { useState, useEffect } from "react"
import { XylophoneHero } from "./XylophoneHero"

export const XylophoneSandbox = () => {
  const [mounted, setMounted] = useState(true)
  const [loaded, setLoaded] = useState(false)
  const [disposeInfo, setDisposeInfo] = useState<string | null>(null)

  useEffect(() => {
    // Expose helpers for tests only in DEV or sandbox
    const isDevOrSandbox =
      import.meta.env.DEV ||
      (typeof window !== "undefined" && window.location.search.includes("sandbox=xylophone"))

    if (!isDevOrSandbox) return

    (window as unknown as {
      __unmountXylophone?: () => void
      __mountXylophone?: () => void
      __isLoaded?: () => boolean
    }).__unmountXylophone = () => {
      const app = (window as unknown as { __XYLOPHONE_APP__?: { getRendererInfo: () => unknown } }).__XYLOPHONE_APP__
      const info = app ? app.getRendererInfo() : null
      setDisposeInfo(JSON.stringify(info, null, 2))
      setMounted(false)
    }
    ;(window as unknown as {
      __unmountXylophone?: () => void
      __mountXylophone?: () => void
      __isLoaded?: () => boolean
    }).__mountXylophone = () => {
      setMounted(true)
      setDisposeInfo(null)
    }
    ;(window as unknown as {
      __unmountXylophone?: () => void
      __mountXylophone?: () => void
      __isLoaded?: () => boolean
    }).__isLoaded = () => loaded

    return () => {
      if (typeof window !== "undefined") {
        delete (window as unknown as { __unmountXylophone?: () => void }).__unmountXylophone
        delete (window as unknown as { __mountXylophone?: () => void }).__mountXylophone
        delete (window as unknown as { __isLoaded?: () => boolean }).__isLoaded
      }
    }
  }, [loaded])

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        backgroundColor: "#fff",
        overflow: "hidden",
        width: "100vw",
        height: "100vh",
      }}
      id="xylophone-sandbox-root"
    >
      {mounted && (
        <XylophoneHero
          onLoaded={() => {
            setLoaded(true)
          }}
        />
      )}

      {/* Frame overlay matching reference layout */}
      <header
        style={{
          position: "fixed",
          top: 0,
          left: 0,
          padding: "1.5rem",
          zIndex: 100,
          pointerEvents: "none",
          color: "#000",
          fontFamily: "system-ui, -apple-system, sans-serif",
          fontSize: "12px",
        }}
      >
        <h1 style={{ margin: 0, fontSize: "1.2rem", fontWeight: 600 }}>WebGL Xylophone</h1>
        <p style={{ margin: "4px 0 0 0", opacity: 0.7 }}>Port Parity Sandbox (No Audio)</p>
      </header>

      {/* Dev test panel for dispose check */}
      <div
        style={{
          position: "fixed",
          bottom: "1rem",
          right: "1rem",
          zIndex: 1000,
          display: "flex",
          gap: "8px",
          alignItems: "center",
        }}
      >
        <button
          id="btn-toggle-mount"
          onClick={() => {
            if (mounted) {
              const app = (window as unknown as { __XYLOPHONE_APP__?: { getRendererInfo: () => unknown } }).__XYLOPHONE_APP__
              const info = app ? app.getRendererInfo() : null
              setDisposeInfo(JSON.stringify(info, null, 2))
              setMounted(false)
            } else {
              setMounted(true)
              setDisposeInfo(null)
            }
          }}
          style={{
            padding: "8px 12px",
            background: "#111",
            color: "#fff",
            border: "1px solid #444",
            borderRadius: "4px",
            cursor: "pointer",
            fontSize: "12px",
          }}
        >
          {mounted ? "Unmount Xylophone" : "Mount Xylophone"}
        </button>
        {disposeInfo && (
          <pre
            id="dispose-info"
            style={{
              position: "fixed",
              bottom: "4rem",
              right: "1rem",
              background: "rgba(0,0,0,0.85)",
              color: "#00ff66",
              padding: "12px",
              borderRadius: "4px",
              fontSize: "11px",
              maxHeight: "200px",
              overflow: "auto",
            }}
          >
            {disposeInfo}
          </pre>
        )}
      </div>
    </div>
  )
}
