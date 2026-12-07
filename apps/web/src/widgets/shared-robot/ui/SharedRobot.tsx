import React, { useEffect, useRef } from 'react';
import { RobotScene } from '../../hero/lib/robot';
import { sharedRobotStore } from '../model/robotStore';
import { ROBOT_ANCHORS } from '../model/anchors';
import './SharedRobot.css';

/**
 * ONE shared lilpix robot for Hero + Manifesto (+ future sections).
 *
 * Animation model (flicker-free):
 *  - Single requestAnimationFrame loop. Each frame reads anchor rects
 *    once (cached), computes the target rect from the anchor chain, and
 *    damps current -> target with THREE.MathUtils.damp semantics
 *    (lambda ~10/s). No opacity/visibility toggling per frame, no
 *    renderer resize unless the damped size actually changed, no React
 *    state — mutable store only.
 *  - RobotScene autonomous mode (window pointer tracking + emotion
 *    machine, original origin/dev behaviour) while in Hero. Manual mode
 *    (stage expressions + scroll drive + subtle blended pointer look-at)
 *    after handoff. Mode flips only on real threshold crossings.
 *  - After the last anchor scrolls away, the overlay follows it out of
 *    the viewport and only then stops mattering (rect beyond viewport);
 *    scrolling back reverses continuously. Never lingers over later
 *    sections.
 *  - prefers-reduced-motion: damping snaps (lambda -> Infinity-ish fast)
 *    and no scroll yaw; robot still hands off between anchors.
 */

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
// MathUtils.damp equivalent (avoids importing three here)
const damp = (a: number, b: number, lambda: number, dt: number) =>
  a + (b - a) * (1 - Math.exp(-lambda * dt));

interface RectLike { x: number; y: number; w: number; h: number }

export const SharedRobot: React.FC = () => {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sceneRef = useRef<RobotScene | null>(null);

  useEffect(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    if (!wrap || !canvas) return;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const scene = new RobotScene({ canvas, container: wrap });
    sceneRef.current = scene;
    sharedRobotStore.scene = scene;

    let raf = 0;
    let manual = false;
    let lastT = performance.now();
    let cur: RectLike | null = null;
    let lastApplied: RectLike | null = null;
    let backingW = 0;
    let backingH = 0;
    const elCache = new Map<string, HTMLElement>();
    const getAnchor = (id: string): HTMLElement | null => {
      let el = elCache.get(id);
      if (!el || !document.contains(el)) {
        el = document.querySelector<HTMLElement>(`[data-robot-anchor="${id}"]`) ?? undefined;
        if (el) elCache.set(id, el);
        else return null;
      }
      return el;
    };

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const dt = Math.min((now - lastT) / 1000, 1 / 20);
      lastT = now;
      if (dt <= 0) return;

      const heroEl = getAnchor('hero');
      if (!heroEl) return;
      const hr = heroEl.getBoundingClientRect();

      const p = clamp01(sharedRobotStore.progress);

      // --- resolve target from anchor chain (data-driven) ---
      // chain[0] = hero (current), then each ROBOT_ANCHORS entry.
      let target: RectLike = { x: hr.left, y: hr.top, w: hr.width, h: hr.height };
      let activeManual = false;

      for (let i = 0; i < ROBOT_ANCHORS.length; i++) {
        const def = ROBOT_ANCHORS[i];
        const el = getAnchor(def.id);
        if (!el) continue;
        const r = el.getBoundingClientRect();

        // Travel driven 100% by LIVE viewport rects (getBoundingClientRect
        // now). No +scrollY page coords: under Lenis the applied scroll
        // lags window.scrollY, so page-coord targets sit far off-screen
        // and reverse mid-travel. Travel completes as the anchor itself
        // reaches its pinned resting position; pin progress only counts
        // once the pin is engaged (p>0 while sectionTop <= small offset).
        const sectionTop = el.closest('section')?.getBoundingClientRect().top ?? r.top;
        const vh = window.innerHeight;
        const approachT = clamp01(1 - sectionTop / Math.max(1, vh));
        const pinT = clamp01((p - def.from) / Math.max(0.0001, def.to - def.from));
        const t = Math.max(approachT, pinT);

        const fromRect: RectLike =
          i === 0
            ? { x: hr.left, y: hr.top, w: hr.width, h: hr.height }
            : (() => {
                const prev = getAnchor(ROBOT_ANCHORS[i - 1].id);
                if (!prev) return target;
                const pr = prev.getBoundingClientRect();
                return { x: pr.left, y: pr.top, w: pr.width, h: pr.height };
              })();

        target = {
          x: fromRect.x + (r.left - fromRect.x) * t,
          y: fromRect.y + (r.top - fromRect.y) * t,
          w: fromRect.w + (r.width - fromRect.w) * t,
          h: fromRect.h + (r.height - fromRect.h) * t,
        };
        if (t > 0.02) activeManual = true;
        // later segments override earlier (chain order = scroll order)
      }

      // --- damped follow (butter-smooth; snap under reduced motion) ---
      const lambda = reduced ? 60 : 10;
      if (!cur) {
        cur = { ...target };
      } else {
        cur.x = damp(cur.x, target.x, lambda, dt);
        cur.y = damp(cur.y, target.y, lambda, dt);
        cur.w = damp(cur.w, target.w, lambda, dt);
        cur.h = damp(cur.h, target.h, lambda, dt);
        // snap tiny residuals to avoid micro-jitter
        if (Math.abs(cur.x - target.x) < 0.05) cur.x = target.x;
        if (Math.abs(cur.y - target.y) < 0.05) cur.y = target.y;
        if (Math.abs(cur.w - target.w) < 0.05) cur.w = target.w;
        if (Math.abs(cur.h - target.h) < 0.05) cur.h = target.h;
      }

      // Compositor-only transform: scale wrapper from the fixed backing
      // rect. NO width/height writes and NO renderer resize per frame
      // (setSize clears the drawing buffer -> flicker). Backing store
      // changes only when arrived at an anchor size.
      const base = { w: backingW || cur.w, h: backingH || cur.h };
      const scaleX = base.w > 0 ? cur.w / base.w : 1;
      const scaleY = base.h > 0 ? cur.h / base.h : 1;
      const changed =
        !lastApplied ||
        Math.abs(lastApplied.x - cur.x) > 0.01 ||
        Math.abs(lastApplied.y - cur.y) > 0.01 ||
        Math.abs(lastApplied.w - cur.w) > 0.01 ||
        Math.abs(lastApplied.h - cur.h) > 0.01;
      if (changed) {
        wrap.style.transform = `translate3d(${cur.x}px, ${cur.y}px, 0) scale(${scaleX}, ${scaleY})`;
        lastApplied = { ...cur };
      }
      // Arrived (within 2px of an anchor size): adopt that size as the
      // backing store once. During travel scale() stretches smoothly.
      if (
        Math.abs(cur.w - target.w) < 2 &&
        Math.abs(cur.h - target.h) < 2 &&
        (Math.abs(target.w - backingW) > 2 || Math.abs(target.h - backingH) > 2) &&
        target.w > 0 &&
        target.h > 0
      ) {
        backingW = target.w;
        backingH = target.h;
        wrap.style.width = `${backingW}px`;
        wrap.style.height = `${backingH}px`;
        wrap.style.transform = `translate3d(${cur.x}px, ${cur.y}px, 0)`;
        scene.syncSize();
        lastApplied = { ...cur };
      }

      // --- mode handoff (only on crossing; hysteresis via t>0.02 above) ---
      if (activeManual !== manual) {
        manual = activeManual;
        scene.setManualMode(manual);
      }
      if (manual) scene.setScrollDrive(p);
    };
    raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      scene.dispose();
      sceneRef.current = null;
      if (sharedRobotStore.scene === scene) sharedRobotStore.scene = null;
    };
  }, []);

  return (
    <div ref={wrapRef} className="shared-robot">
      <div className="shared-robot-inner" role="button" tabIndex={0} aria-label="Interactive robot">
        <canvas ref={canvasRef} className="shared-robot-canvas" />
      </div>
    </div>
  );
};
