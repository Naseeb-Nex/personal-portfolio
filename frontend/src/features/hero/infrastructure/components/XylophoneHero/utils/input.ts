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

  private static container: HTMLElement | null = null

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

  private static readonly onTouchEnd = () => {
    this.dragAxis = "none"
  }

  /* --------------------------------- public --------------------------------- */
  static init(container?: HTMLElement) {
    this.destroy()
    this.container = container || null
    this.resize()

    document.addEventListener("mousemove", this.onMouseMove, { passive: true })
    document.addEventListener("pointermove", this.onMouseMove, { passive: true })
    document.addEventListener("wheel", this.onWheel, { passive: true })
    document.addEventListener("touchstart", this.onTouchStart, { passive: true })
    document.addEventListener("touchmove", this.onTouchMove, { passive: true })
    document.addEventListener("touchend", this.onTouchEnd, { passive: true })
    document.addEventListener("touchcancel", this.onTouchEnd, { passive: true })
  }

  static resize() {
    if (this.container && this.container.clientWidth && this.container.clientHeight) {
      this.invViewportWidth = 1 / this.container.clientWidth
      this.invViewportHeight = 1 / this.container.clientHeight
    } else {
      this.invViewportWidth = 1 / (Properties.viewportWidth || window.innerWidth || 1)
      this.invViewportHeight = 1 / (Properties.viewportHeight || window.innerHeight || 1)
    }
  }

  static postUpdate() {
    this.deltaScrollY = 0
  }

  static destroy() {
    document.removeEventListener("mousemove", this.onMouseMove)
    document.removeEventListener("pointermove", this.onMouseMove)
    document.removeEventListener("wheel", this.onWheel)
    document.removeEventListener("touchstart", this.onTouchStart)
    document.removeEventListener("touchmove", this.onTouchMove)
    document.removeEventListener("touchend", this.onTouchEnd)
    document.removeEventListener("touchcancel", this.onTouchEnd)
    this.container = null
    this.hasPointer = false
    this.deltaScrollY = 0
  }

  /* -------------------------------- internal -------------------------------- */
  private static onMove(e: MouseEvent | Touch) {
    let clientX = e.clientX
    let clientY = e.clientY

    if (this.container) {
      const rect = this.container.getBoundingClientRect()
      clientX = e.clientX - rect.left
      clientY = e.clientY - rect.top
    }

    this.mouseXY.set(clientX * this.invViewportWidth * 2 - 1, 1 - clientY * this.invViewportHeight * 2)
    this.mouseScreenXY.set(clientX * this.invViewportWidth, 1 - clientY * this.invViewportHeight)
    this.hasPointer = true
  }
}
