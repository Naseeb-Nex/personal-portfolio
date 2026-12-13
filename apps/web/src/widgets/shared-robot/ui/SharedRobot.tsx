import React, { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { RobotScene } from '../../hero/lib/robot';
import { sharedRobotStore } from '../model/robotStore';
import { ROBOT_ANCHORS } from '../model/anchors';
import './SharedRobot.css';

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const smoothstep = (t: number) => t * t * (3 - 2 * t);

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

    let manual = false;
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

    // Size backing store once to max anchor size (only updates on window.resize, never mid-scroll)
    const updateBackingSize = () => {
      let maxW = 0;
      let maxH = 0;
      const heroEl = getAnchor('hero');
      if (heroEl) {
        maxW = Math.max(maxW, Math.round(heroEl.offsetWidth));
        maxH = Math.max(maxH, Math.round(heroEl.offsetHeight));
      }
      for (const def of ROBOT_ANCHORS) {
        const el = getAnchor(def.id);
        if (el) {
          maxW = Math.max(maxW, Math.round(el.offsetWidth));
          maxH = Math.max(maxH, Math.round(el.offsetHeight));
        }
      }
      if (maxW > 0 && maxH > 0 && (maxW !== backingW || maxH !== backingH)) {
        backingW = maxW;
        backingH = maxH;
        wrap.style.width = `${backingW}px`;
        wrap.style.height = `${backingH}px`;
        scene.syncSize();
        lastApplied = null;
      }
    };
    updateBackingSize();
    window.addEventListener('resize', updateBackingSize, { passive: true });

    const frame = () => {
      if (backingW === 0 || backingH === 0) updateBackingSize();

      const heroEl = getAnchor('hero');
      if (!heroEl) return;
      const hr = heroEl.getBoundingClientRect();

      const p = clamp01(sharedRobotStore.progress);

      // --- resolve target from anchor chain (data-driven) ---
      let target: RectLike = { x: hr.left, y: hr.top, w: hr.width, h: hr.height };
      let maxT = 0;

      for (let i = 0; i < ROBOT_ANCHORS.length; i++) {
        const def = ROBOT_ANCHORS[i];
        const el = getAnchor(def.id);
        if (!el) continue;
        const r = el.getBoundingClientRect();

        const sectionTop = el.closest('section')?.getBoundingClientRect().top ?? r.top;
        const vh = window.innerHeight;
        const approachT = clamp01(1 - sectionTop / Math.max(1, vh));
        const pinT = clamp01((p - def.from) / Math.max(0.0001, def.to - def.from));
        const rawT = Math.max(approachT, pinT);
        if (rawT <= 0) continue;
        const t = reduced ? rawT : smoothstep(rawT);
        if (rawT > maxT) maxT = rawT;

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
      }

      // Direct scroll-locked position (zero lag/jitter vs page scroll)
      const scaleX = backingW > 0 ? target.w / backingW : 1;
      const scaleY = backingH > 0 ? target.h / backingH : 1;
      const changed =
        !lastApplied ||
        Math.abs(lastApplied.x - target.x) > 0.01 ||
        Math.abs(lastApplied.y - target.y) > 0.01 ||
        Math.abs(lastApplied.w - target.w) > 0.01 ||
        Math.abs(lastApplied.h - target.h) > 0.01;
      if (changed) {
        wrap.style.transform = `translate3d(${target.x}px, ${target.y}px, 0) scale(${scaleX}, ${scaleY})`;
        lastApplied = { ...target };
      }

      // --- mode handoff with hysteresis ---
      const activeManual = manual ? maxT > 0.01 : maxT > 0.03;
      if (activeManual !== manual) {
        manual = activeManual;
        scene.setManualMode(manual);
        if (!manual) {
          scene.setLedOverride(null);
          scene.setExpression('neutral');
        }
      }
      if (manual) {
        const focus = sharedRobotStore.computeFocus
          ? sharedRobotStore.computeFocus(p, target)
          : sharedRobotStore.focus;
        scene.setScrollDrive(p, focus);
      }
    };
    gsap.ticker.add(frame);
    frame();

    return () => {
      gsap.ticker.remove(frame);
      window.removeEventListener('resize', updateBackingSize);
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
