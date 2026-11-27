import { type ExpressionName } from "./expressions";

export type BrainState =
  | "IDLE"
  | "GLIDE"
  | "PERCH"
  | "PEEK"
  | "POINT"
  | "REACT"
  | "SLEEP"
  // EXTENSION POINT: Tour mode extension states
  // Add "CARRIED" | "TOUR" when tour mode controller is implemented
  | "TOUR"
  | "CARRIED";

export type PixelTargetType = "perch" | "point" | "peek" | "avoid";

export interface PixelTarget {
  element: HTMLElement;
  type: PixelTargetType;
  rect: DOMRect;
  isVisible: boolean;
}

export interface BrainPosition {
  x: number;
  y: number;
  vx?: number;
  vy?: number;
}

export interface BrainSnapshot {
  state: BrainState;
  expression: ExpressionName;
  targetPos: BrainPosition;
  currentPos: BrainPosition;
  speechText: string | null;
  isMobile: boolean;
  reducedMotion: boolean;
}

const BODY_SIZE_DESKTOP = 160; // Desktop companion body bounding box in px
const BODY_SIZE_MOBILE = 96; // Mobile companion body bounding box in px
const AVOID_PADDING = 20; // Safety margin around avoid zones, headings, orbit icons, CTAs
const SLEEP_TIMEOUT_MS = 20000; // 20s idle -> sleep
const FAST_SCROLL_VELOCITY = 1.6; // px/ms threshold for dizzy

export class PixelBrain {
  private state: BrainState = "IDLE";
  private currentExpression: ExpressionName = "neutral";
  private targets: Map<HTMLElement, PixelTarget> = new Map();
  private observer: IntersectionObserver | null = null;
  private themeObserver: MutationObserver | null = null;
  private rafScheduled = false;

  private currentPos: BrainPosition = { x: 40, y: 120 };
  private targetPos: BrainPosition = { x: 40, y: 120 };
  private speechText: string | null = "Hi! I'm Pixel.";

  private lastActiveTime = performance.now();
  private lastScrollY = typeof window !== "undefined" ? window.scrollY : 0;
  private lastScrollTime = performance.now();
  private scrollSettleTimer: number | null = null;
  private dizzyTimeout: number | null = null;
  private roamTimer: number | null = null;
  private speechTimeout: number | null = null;

  public isMobile = false;
  public reducedMotion = false;
  private onChangeCallbacks: Set<(snap: BrainSnapshot) => void> = new Set();

  constructor() {
    this.checkEnvironment();
    this.initDefaultPosition();
    this.initRegistry();
    this.bindEvents();
    this.startRoamCycle();
  }

  public subscribe(cb: (snap: BrainSnapshot) => void): () => void {
    this.onChangeCallbacks.add(cb);
    cb(this.getSnapshot());
    return () => this.onChangeCallbacks.delete(cb);
  }

  public getSnapshot(): BrainSnapshot {
    return {
      state: this.state,
      expression: this.currentExpression,
      targetPos: { ...this.targetPos },
      currentPos: { ...this.currentPos },
      speechText: this.speechText,
      isMobile: this.isMobile,
      reducedMotion: this.reducedMotion,
    };
  }

  private notify() {
    const snap = this.getSnapshot();
    this.onChangeCallbacks.forEach((cb) => cb(snap));
  }

  private checkEnvironment() {
    this.isMobile =
      typeof window !== "undefined" &&
      (window.matchMedia("(pointer: coarse)").matches || window.innerWidth <= 640);
    this.reducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }

  private initDefaultPosition() {
    if (typeof window === "undefined") return;
    const w = window.innerWidth;
    const h = window.innerHeight;

    if (this.isMobile) {
      // Mobile plan: bot docks to bottom-left corner, avoiding bottom-right chat widget and safe areas
      this.targetPos = {
        x: 16,
        y: Math.max(16, h - BODY_SIZE_MOBILE - 32),
      };
    } else {
      // Desktop default: comfortably perched on the right margin of the hero, below phase tags
      this.targetPos = {
        x: Math.max(20, w - BODY_SIZE_DESKTOP - 60),
        y: 220,
      };
    }
    this.currentPos = { ...this.targetPos };
  }

  private bindEvents() {
    if (typeof window === "undefined") return;

    const onUserActivity = () => {
      this.lastActiveTime = performance.now();
      if (this.state === "SLEEP") {
        this.wakeUp();
      }
    };

    window.addEventListener("pointermove", onUserActivity, { passive: true });
    window.addEventListener("keydown", onUserActivity, { passive: true });
    window.addEventListener("click", onUserActivity, { passive: true });

    // Scroll listener: throttled rect refresh + fast scroll detection + perching
    window.addEventListener(
      "scroll",
      () => this.onScroll(),
      { passive: true }
    );

    window.addEventListener(
      "resize",
      () => {
        this.checkEnvironment();
        this.scheduleRectUpdate();
        if (this.reducedMotion || this.isMobile) {
          this.initDefaultPosition();
        }
      },
      { passive: true }
    );

    if (typeof document !== "undefined") {
      this.themeObserver = new MutationObserver(() => {
        this.scheduleRectUpdate();
        if (this.state === "PERCH" || this.state === "IDLE") {
          this.perchOnVisibleSection();
        }
      });
      this.themeObserver.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ["data-theme", "class"],
      });
    }
  }

  private initRegistry() {
    if (typeof window === "undefined") return;

    this.observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const target = this.targets.get(entry.target as HTMLElement);
          if (target) {
            target.isVisible = entry.isIntersecting;
            target.rect = entry.boundingClientRect;
          }
        }
      },
      { threshold: [0, 0.1, 0.5] }
    );

    this.scanDomElements();
  }

  public scanDomElements() {
    if (typeof document === "undefined") return;
    const elements = document.querySelectorAll<HTMLElement>("[data-pixel]");

    elements.forEach((el) => {
      if (!this.targets.has(el)) {
        const type = (el.getAttribute("data-pixel") || "perch") as PixelTargetType;
        const target: PixelTarget = {
          element: el,
          type,
          rect: el.getBoundingClientRect(),
          isVisible: true,
        };
        this.targets.set(el, target);
        this.observer?.observe(el);
      }
    });

    // Verify initial targetPos does not collide with avoid rects
    const avoidRects = this.getAvoidRects();
    const bSize = this.isMobile ? BODY_SIZE_MOBILE : BODY_SIZE_DESKTOP;
    const candidateRect = {
      left: this.targetPos.x,
      top: this.targetPos.y,
      right: this.targetPos.x + bSize,
      bottom: this.targetPos.y + bSize,
    };
    const collides = avoidRects.some((avoid) => {
      return !(
        candidateRect.right + AVOID_PADDING < avoid.left ||
        candidateRect.left - AVOID_PADDING > avoid.right ||
        candidateRect.bottom + AVOID_PADDING < avoid.top ||
        candidateRect.top - AVOID_PADDING > avoid.bottom
      );
    });
    if (collides) {
      this.targetPos = this.findSafeFallbackPosition(avoidRects);
      this.currentPos = { ...this.targetPos };
      this.notify();
    }
  }

  private scheduleRectUpdate() {
    if (this.rafScheduled) return;
    this.rafScheduled = true;
    requestAnimationFrame(() => {
      this.rafScheduled = false;
      this.targets.forEach((target) => {
        if (target.element.isConnected) {
          target.rect = target.element.getBoundingClientRect();
        }
      });
    });
  }

  private detectFastScroll() {
    const now = performance.now();
    const currentY = window.scrollY;
    const dt = now - this.lastScrollTime;
    if (dt > 16) {
      const dy = Math.abs(currentY - this.lastScrollY);
      const velocity = dy / dt;
      if (velocity > FAST_SCROLL_VELOCITY && this.state !== "REACT") {
        this.triggerDizzy();
      }
      this.lastScrollY = currentY;
      this.lastScrollTime = now;
    }
  }

  public triggerDizzy() {
    if (this.dizzyTimeout) clearTimeout(this.dizzyTimeout);
    this.state = "REACT";
    this.currentExpression = "dizzy";
    this.speechText = "Whoa, fast scroll!";
    this.notify();

    this.dizzyTimeout = window.setTimeout(() => {
      this.state = "IDLE";
      this.currentExpression = "neutral";
      this.speechText = null;
      this.notify();
    }, 2400);
  }

  public onScroll() {
    this.lastActiveTime = performance.now();
    if (this.state === "SLEEP") {
      this.wakeUp();
    }
    this.scheduleRectUpdate();
    this.detectFastScroll();

    // After scroll settles, perch on the best visible section
    if (this.scrollSettleTimer) clearTimeout(this.scrollSettleTimer);
    this.scrollSettleTimer = window.setTimeout(() => {
      if (this.state !== "REACT" && this.state !== "SLEEP" && !this.reducedMotion) {
        this.perchOnVisibleSection();
      }
    }, 400);
  }

  public getAvoidRects(): DOMRect[] {
    if (typeof document === "undefined") return [];
    const avoidSelectors = [
      '[data-pixel="avoid"]',
      'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
      '[data-pixel="point"]',
      '.hero-heading', '.about-heading', '.career-title', '.contact-title', '.manifesto-tag', '.section-title',
      '.circular-badge', '.orbital-ring-container', '.orbital-icon-wrapper', '[class*="orbit"]',
      'button', '.theme-toggle-btn', '.creative-btn', 'a[href]', '[role="button"]',
    ].join(', ');

    const avoidElements = Array.from(document.querySelectorAll<HTMLElement>(avoidSelectors));
    const rects: DOMRect[] = [];

    avoidElements.forEach((el) => {
      if (el.closest('.pixel-companion-container')) return;
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        rects.push(rect);
      }
    });

    return rects;
  }

  public perchOnVisibleSection() {
    this.scheduleRectUpdate();
    const avoidRects = this.getAvoidRects();
    const candidates: PixelTarget[] = [];

    this.targets.forEach((target) => {
      if (target.element.isConnected) {
        target.rect = target.element.getBoundingClientRect();
      }
      if (target.element.isConnected && target.type !== "avoid") {
        const r = target.rect;
        // Check if inside viewport
        if (r.top < window.innerHeight && r.bottom > 0) {
          if (this.isMobile) {
            const isHeading =
              target.element.tagName === "H1" ||
              target.element.tagName === "H2" ||
              target.element.tagName === "H3" ||
              target.element.classList.contains("section-title") ||
              target.type === "perch";
            if (isHeading) candidates.push(target);
          } else {
            candidates.push(target);
          }
        }
      }
    });

    if (candidates.length === 0) {
      const fallback = this.findSafeFallbackPosition(avoidRects);
      this.targetPos = fallback;
      this.notify();
      return;
    }

    // Sort by proximity to upper-middle viewport
    candidates.sort((a, b) => Math.abs(a.rect.top - 150) - Math.abs(b.rect.top - 150));

    for (const chosen of candidates) {
      const pos = this.calculatePerchPosition(chosen, avoidRects);
      if (pos) {
        this.targetPos = pos;
        this.state = "PERCH";
        this.currentExpression = "happy";
        this.notify();
        return;
      }
    }

    // Fallback: If no candidate perch fits, pick a safe corner that avoids all avoid zones
    const fallback = this.findSafeFallbackPosition(avoidRects);
    this.targetPos = fallback;
    this.notify();
  }

  public handleClick() {
    this.lastActiveTime = performance.now();
    if (this.state === "SLEEP") {
      this.wakeUp();
      return;
    }

    // Cycle friendly reaction expressions
    const reactions: ExpressionName[] = [
      "happy",
      "love",
      "wink",
      "laughing",
      "proud",
      "curious",
      "surprised",
      "neutral",
    ];
    const currentIndex = reactions.indexOf(this.currentExpression);
    const nextExpr = reactions[(currentIndex + 1) % reactions.length];

    this.state = "REACT";
    this.currentExpression = nextExpr;

    const phrases: Record<string, string> = {
      happy: "Bleep! Glad you're here!",
      love: "Love this portfolio!",
      wink: "Did you spot the easter eggs?",
      laughing: "Haha, tickles!",
      proud: "Crafted with passion.",
      curious: "What shall we explore next?",
      surprised: "Ooh! Nice click!",
      neutral: "Ready when you are.",
    };
    this.showSpeech(phrases[nextExpr] || "Beep boop!");

    setTimeout(() => {
      if (this.state === "REACT") {
        this.state = "PERCH";
        this.notify();
      }
    }, 2000);
    this.notify();
  }

  public showSpeech(text: string, durationMs = 3500) {
    this.speechText = text;
    if (this.speechTimeout) clearTimeout(this.speechTimeout);
    this.notify();

    this.speechTimeout = window.setTimeout(() => {
      this.speechText = null;
      this.notify();
    }, durationMs);
  }

  private wakeUp() {
    this.state = "REACT";
    this.currentExpression = "surprised";
    this.showSpeech("Yawwn... I'm awake!");
    setTimeout(() => {
      this.state = "IDLE";
      this.currentExpression = "neutral";
      this.notify();
    }, 1800);
  }

  private startRoamCycle() {
    const tick = () => {
      const now = performance.now();

      // Check 20s idle -> sleep
      if (
        this.state !== "SLEEP" &&
        this.state !== "REACT" &&
        now - this.lastActiveTime >= SLEEP_TIMEOUT_MS
      ) {
        this.state = "SLEEP";
        this.currentExpression = "sleepy";
        this.speechText = "Zzz...";
        this.notify();
      }

      // If active and not reduced motion, roam periodically
      if (
        !this.reducedMotion &&
        this.state !== "SLEEP" &&
        this.state !== "REACT" &&
        this.state !== "GLIDE"
      ) {
        this.pickNextDestination();
      }

      // Schedule next roam check between 8s and 14s
      const delay = Math.random() * 6000 + 8000;
      this.roamTimer = window.setTimeout(tick, delay);
    };

    this.roamTimer = window.setTimeout(tick, 7000);
  }

  private pickNextDestination() {
    this.scheduleRectUpdate();
    const avoidRects = this.getAvoidRects();
    const candidates: PixelTarget[] = [];

    this.targets.forEach((target) => {
      if (target.type !== "avoid" && target.isVisible) {
        if (this.isMobile) {
          const isHeading =
            target.element.tagName === "H1" ||
            target.element.tagName === "H2" ||
            target.element.tagName === "H3" ||
            target.element.classList.contains("section-title") ||
            target.type === "perch";
          if (isHeading) candidates.push(target);
        } else {
          candidates.push(target);
        }
      }
    });

    if (candidates.length === 0) {
      if (this.isMobile && this.state !== "PERCH") {
        this.initDefaultPosition();
      }
      return;
    }

    const chosen = candidates[Math.floor(Math.random() * candidates.length)];
    const pos = this.calculatePerchPosition(chosen, avoidRects);

    if (pos) {
      this.state = "GLIDE";
      this.currentExpression = "thinking";
      this.targetPos = pos;
      this.notify();

      setTimeout(() => {
        if (this.state === "GLIDE") {
          this.state = chosen.type === "peek" ? "PEEK" : chosen.type === "point" ? "POINT" : "PERCH";
          this.currentExpression = chosen.type === "peek" ? "curious" : "happy";
          this.notify();
        }
      }, 1600);
    }
  }

  public findSafeFallbackPosition(avoidRects: DOMRect[]): BrainPosition {
    const viewW = typeof window !== "undefined" ? window.innerWidth : 1440;
    const viewH = typeof window !== "undefined" ? window.innerHeight : 900;
    const bSize = this.isMobile ? BODY_SIZE_MOBILE : BODY_SIZE_DESKTOP;

    const candidatePoints: BrainPosition[] = this.isMobile
      ? [
          { x: 16, y: Math.max(16, viewH - bSize - 32) },
          { x: 16, y: 72 },
          { x: Math.max(16, viewW - bSize - 16), y: Math.max(16, viewH - bSize - 32) },
          { x: Math.max(16, viewW - bSize - 72), y: 72 },
        ]
      : [
          { x: Math.max(20, viewW - bSize - 60), y: 160 },
          { x: 40, y: 160 },
          { x: Math.max(20, viewW - bSize - 60), y: Math.max(60, viewH - bSize - 60) },
          { x: 40, y: Math.max(60, viewH - bSize - 60) },
          { x: Math.max(20, viewW - bSize - 40), y: 240 },
          { x: 40, y: 240 },
        ];

    for (const pt of candidatePoints) {
      const clampedX = Math.max(12, Math.min(viewW - bSize - 12, pt.x));
      const clampedY = Math.max(60, Math.min(viewH - bSize - 20, pt.y));
      const candidateRect = {
        left: clampedX,
        top: clampedY,
        right: clampedX + bSize,
        bottom: clampedY + bSize,
      };
      const collides = avoidRects.some((avoid) => {
        return !(
          candidateRect.right + AVOID_PADDING < avoid.left ||
          candidateRect.left - AVOID_PADDING > avoid.right ||
          candidateRect.bottom + AVOID_PADDING < avoid.top ||
          candidateRect.top - AVOID_PADDING > avoid.bottom
        );
      });
      if (!collides) {
        return { x: clampedX, y: clampedY };
      }
    }

    return this.isMobile
      ? { x: 16, y: Math.max(16, viewH - bSize - 32) }
      : { x: Math.max(20, viewW - bSize - 60), y: 160 };
  }

  /**
   * Calculates perch coordinate ensuring it never overlaps body text, headings, orbit icons, or CTAs.
   */
  private calculatePerchPosition(
    target: PixelTarget,
    avoidRects: DOMRect[]
  ): BrainPosition | null {
    const r = target.rect;
    const viewW = window.innerWidth;
    const viewH = window.innerHeight;

    if (this.isMobile) {
      const bSize = BODY_SIZE_MOBILE;
      // Mobile: perch strictly above target or in safe margins with clear gap
      const mobileAttempts: BrainPosition[] = [
        { x: r.left, y: r.top - bSize - AVOID_PADDING },
        { x: Math.max(16, viewW - bSize - 16), y: r.top - bSize - AVOID_PADDING },
        { x: 16, y: 72 },
        { x: Math.max(16, viewW - bSize - 72), y: 72 },
        { x: 16, y: Math.max(16, viewH - bSize - 32) },
      ];

      for (const pt of mobileAttempts) {
        const clampedX = Math.max(8, Math.min(viewW - bSize - 8, pt.x));
        const clampedY = Math.max(12, Math.min(viewH - bSize - 16, pt.y));
        const candidateRect = {
          left: clampedX,
          top: clampedY,
          right: clampedX + bSize,
          bottom: clampedY + bSize,
        };
        const collidesWithAvoid = avoidRects.some((avoid) => {
          return !(
            candidateRect.right + AVOID_PADDING < avoid.left ||
            candidateRect.left - AVOID_PADDING > avoid.right ||
            candidateRect.bottom + AVOID_PADDING < avoid.top ||
            candidateRect.top - AVOID_PADDING > avoid.bottom
          );
        });
        if (!collidesWithAvoid) return { x: clampedX, y: clampedY };
      }
      return null;
    }

    const bSize = BODY_SIZE_DESKTOP;
    // Potential perch anchor points around target on desktop:
    // Placed strictly OUTSIDE target bounding box with AVOID_PADDING gap
    const attempts: BrainPosition[] = [
      // Above target with clean margin
      { x: r.right - bSize, y: r.top - bSize - AVOID_PADDING },
      { x: r.left, y: r.top - bSize - AVOID_PADDING },
      // To right of target
      { x: r.right + AVOID_PADDING, y: r.top },
      // To left of target
      { x: r.left - bSize - AVOID_PADDING, y: r.top },
      // Below target with clean margin
      { x: r.right - bSize, y: r.bottom + AVOID_PADDING },
      { x: r.left, y: r.bottom + AVOID_PADDING },
    ];

    for (const pt of attempts) {
      // Clamp inside screen bounds
      const clampedX = Math.max(12, Math.min(viewW - bSize - 12, pt.x));
      const clampedY = Math.max(60, Math.min(viewH - bSize - 20, pt.y));

      const candidateRect = {
        left: clampedX,
        top: clampedY,
        right: clampedX + bSize,
        bottom: clampedY + bSize,
      };

      // Check collision with all avoid zones, headings, orbit icons, CTAs
      const collidesWithAvoid = avoidRects.some((avoid) => {
        return !(
          candidateRect.right + AVOID_PADDING < avoid.left ||
          candidateRect.left - AVOID_PADDING > avoid.right ||
          candidateRect.bottom + AVOID_PADDING < avoid.top ||
          candidateRect.top - AVOID_PADDING > avoid.bottom
        );
      });

      if (!collidesWithAvoid) {
        return { x: clampedX, y: clampedY };
      }
    }

    return null;
  }

  public updateSpringPosition(current: BrainPosition, target: BrainPosition, damping = 0.1): BrainPosition {
    const dx = target.x - current.x;
    const dy = target.y - current.y;
    return {
      x: current.x + dx * damping,
      y: current.y + dy * damping,
    };
  }

  public destroy() {
    if (this.dizzyTimeout) clearTimeout(this.dizzyTimeout);
    if (this.scrollSettleTimer) clearTimeout(this.scrollSettleTimer);
    if (this.roamTimer) clearTimeout(this.roamTimer);
    if (this.speechTimeout) clearTimeout(this.speechTimeout);
    this.observer?.disconnect();
    this.themeObserver?.disconnect();
    this.onChangeCallbacks.clear();
  }
}
