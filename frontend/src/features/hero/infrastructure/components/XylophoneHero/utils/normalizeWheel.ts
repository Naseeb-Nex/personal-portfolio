const DELTA_MODE_PIXEL = 0
const DELTA_MODE_LINE = 1
const DELTA_MODE_PAGE = 2

const PIXELS_PER_LINE = 40
const PIXELS_PER_PAGE = 800

/** Vertical wheel movement in pixels, whichever unit the browser reported it in. */
export function normalizeWheelY(event: WheelEvent): number {
  switch (event.deltaMode) {
    case DELTA_MODE_LINE:
      return event.deltaY * PIXELS_PER_LINE

    case DELTA_MODE_PAGE:
      return event.deltaY * PIXELS_PER_PAGE

    case DELTA_MODE_PIXEL:
    default:
      return event.deltaY
  }
}
