import { MathUtils, Vector2 } from "three"
import { normalizeWheelY } from "./normalizeWheel"
import { Properties } from "./properties"

const MAX_SCROLL_PER_EVENT = 200
const DRAG_AXIS_LOCK_PX = 8
const DRAG_SCALE = 3

export class Input {
  /** NDC, -1..1 — raycasting */
  static mouseXY = new Vector2()
  /** 0..1 from the bottom-left — fluid splats */
  static mouseScreenXY = new Vector2()
  /** scroll pixels this frame, from the wheel or a vertical touch drag */
  static deltaScrollY = 0
  /** false until the first pointer event */
  static hasPointer = false

  private static invViewportWidth = 0
  private static invViewportHeight = 0

  private static dragStartXY = new Vector2()
  private static dragPrevY = 0
  private static dragAxis: "none" | "x" | "y" = "none"

  private static target: HTMLElement | Window | null = null

  /* -------------------------------- handlers -------------------------------- */
  private static readonly onMouseMove = (e: MouseEvent) => this.onMove(e)
  private static readonly onWheel = (e: WheelEvent) => {
    this.deltaScrollY += MathUtils.clamp(normalizeWheelY(e), -MAX_SCROLL_PER_EVENT, MAX_SCROLL_PER_EVENT)
  }

  private static readonly onTouchStart = (e: TouchEvent) => {
    const touch = e.touches[0]
    if (!touch) return

    this.dragStartXY.set(touch.clientX, touch.clientY)
    this.dragPrevY = touch.clientY
    this.dragAxis = "none"

    this.onMove(touch)
  }

  private static readonly onTouchMove = (e: TouchEvent) => {
    const touch = e.touches[0]
    if (!touch) return

    this.onMove(touch)

    const dx = touch.clientX - this.dragStartXY.x
    const dy = touch.clientY - this.dragStartXY.y
    const absX = Math.abs(dx)
    const absY = Math.abs(dy)

    if (this.dragAxis === "none") {
      if (absX < DRAG_AXIS_LOCK_PX && absY < DRAG_AXIS_LOCK_PX) return
      this.dragAxis = absY > absX ? "y" : "x"
    }

    if (this.dragAxis !== "y") return

    const delta = (this.dragPrevY - touch.clientY) * DRAG_SCALE
    this.deltaScrollY += MathUtils.clamp(delta, -MAX_SCROLL_PER_EVENT, MAX_SCROLL_PER_EVENT)
    this.dragPrevY = touch.clientY
  }

  /* ---------------------------------- main ---------------------------------- */
  static init(container?: HTMLElement | Window) {
    this.destroy()
    this.target = container || window
    const target = this.target

    target.addEventListener("pointermove", this.onMouseMove as EventListener)
    target.addEventListener("wheel", this.onWheel as EventListener, { passive: true })
    target.addEventListener("touchstart", this.onTouchStart as EventListener, { passive: true })
    target.addEventListener("touchmove", this.onTouchMove as EventListener, { passive: true })
  }

  static destroy() {
    if (!this.target) return
    this.target.removeEventListener("pointermove", this.onMouseMove as EventListener)
    this.target.removeEventListener("wheel", this.onWheel as EventListener)
    this.target.removeEventListener("touchstart", this.onTouchStart as EventListener)
    this.target.removeEventListener("touchmove", this.onTouchMove as EventListener)
    this.target = null
    this.hasPointer = false
    this.deltaScrollY = 0
  }

  static resize() {
    if (this.target && this.target !== window && (this.target as HTMLElement).getBoundingClientRect) {
      const rect = (this.target as HTMLElement).getBoundingClientRect()
      this.invViewportWidth = rect.width ? 1 / rect.width : (Properties.viewportWidth ? 1 / Properties.viewportWidth : 0)
      this.invViewportHeight = rect.height ? 1 / rect.height : (Properties.viewportHeight ? 1 / Properties.viewportHeight : 0)
    } else {
      this.invViewportWidth = Properties.viewportWidth ? 1 / Properties.viewportWidth : 0
      this.invViewportHeight = Properties.viewportHeight ? 1 / Properties.viewportHeight : 0
    }
  }

  static postUpdate() {
    this.deltaScrollY = 0
  }

  /* --------------------------------- private -------------------------------- */
  private static onMove(e: MouseEvent | Touch) {
    this.hasPointer = true
    this.normalizeCoords(e.clientX, e.clientY)
  }

  private static normalizeCoords(clientX: number, clientY: number) {
    if (this.target && this.target !== window && (this.target as HTMLElement).getBoundingClientRect) {
      const rect = (this.target as HTMLElement).getBoundingClientRect()
      const x = clientX - rect.left
      const y = clientY - rect.top
      const width = rect.width || Properties.viewportWidth || 1
      const height = rect.height || Properties.viewportHeight || 1
      this.mouseXY.set((x / width) * 2 - 1, -(y / height) * 2 + 1)
      this.mouseScreenXY.set(x / width, 1 - y / height)
    } else {
      this.mouseXY.set(clientX * this.invViewportWidth * 2 - 1, -(clientY * this.invViewportHeight * 2 - 1))
      this.mouseScreenXY.set(clientX * this.invViewportWidth, 1 - clientY * this.invViewportHeight)
    }
  }
}
