import React, { useEffect, useRef } from 'react';
import { RobotScene } from '../../hero/lib/robot';
import { sharedRobotStore } from '../model/robotStore';
import './SharedRobot.css';

/**
 * ONE shared lilpix robot for Hero + Manifesto.
 *
 * Fixed-position overlay canvas, created once at page level. Its screen
 * position/size is driven per frame (gsap ticker, mutable refs only — no
 * setState per scroll tick) by the anchors:
 *   [data-robot-anchor="hero"]       (Hero right column placeholder)
 *   [data-robot-anchor="manifesto"]  (Manifesto right column placeholder)
 *
 * Behaviour:
 *  - While hero is in view: overlay sits exactly on the hero anchor;
 *    RobotScene autonomous mode (cursor follow + emotion machine) is ON.
 *  - As the manifesto pin engages (progress 0 → 0.3): overlay lerps
 *    hero anchor → manifesto anchor; scene switches to manual mode.
 *  - Through the manifesto: overlay tracks the manifesto anchor
 *    (which ScrollTrigger keeps pinned/centered); Manifesto drives
 *    expression/LED stages + scroll yaw via robotRef.
 *  - After manifesto unpins: overlay follows the manifesto anchor as it
 *    scrolls away and fades out — never lingers over Section 3. Scrolling
 *    back up reverses everything continuously.
 */

declare global {
  interface Window {
    __HERO_ROBOT__?: {
      getExpression: () => string;
      getTurn?: () => unknown;
    };
  }
}

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

export const SharedRobot: React.FC = () => {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sceneRef = useRef<RobotScene | null>(null);

  useEffect(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    if (!wrap || !canvas) return;

    const scene = new RobotScene({ canvas, container: wrap });
    sceneRef.current = scene;
    sharedRobotStore.scene = scene;

    let raf = 0;
    let manual = false;

    const frame = () => {
      raf = requestAnimationFrame(frame);
      const heroAnchor = document.querySelector<HTMLElement>('[data-robot-anchor="hero"]');
      const manifestoAnchor = document.querySelector<HTMLElement>('[data-robot-anchor="manifesto"]');
      if (!heroAnchor || !manifestoAnchor) return;

      const p = clamp01(sharedRobotStore.progress); // manifesto pin progress

      const hr = heroAnchor.getBoundingClientRect();
      const mr = manifestoAnchor.getBoundingClientRect();

      // Travel parameter: robot hands off hero-anchor -> manifesto-anchor
      // during the natural scroll approach (before the pin engages), so by
      // pin progress 0 it already sits on the manifesto anchor. entryT is
      // based on the manifesto SECTION top: 0 when section top is at
      // viewport bottom, 1 when section top reaches viewport top (pin start).
      const section = document.querySelector<HTMLElement>('[data-testid="manifesto-section"]');
      const vh = window.innerHeight;
      let entryT = 1;
      if (section) {
        const st = section.getBoundingClientRect().top;
        entryT = clamp01(1 - st / Math.max(1, vh));
      }
      const travel = p > 0 ? 1 : Math.max(entryT, clamp01(p / 0.3));

      const target = {
        x: lerp(hr.left, mr.left, travel),
        y: lerp(hr.top, mr.top, travel),
        w: lerp(hr.width, mr.width, travel),
        h: lerp(hr.height, mr.height, travel),
      };

      // Fade out once both anchors are off-screen (robot scrolled away with
      // manifesto into Section 3) — never lingers over later sections.
      const offscreen =
        target.y + target.h < -80 || target.y > window.innerHeight ||
        target.x + target.w < -80 || target.x > window.innerWidth;
      // Also hide when manifesto anchor has scrolled far above viewport.
      const pastManifesto = mr.bottom < -120 && travel >= 1;
      const visible = !offscreen && !pastManifesto;

      wrap.style.transform = `translate3d(${target.x}px, ${target.y}px, 0)`;
      wrap.style.width = `${target.w}px`;
      wrap.style.height = `${target.h}px`;
      wrap.style.opacity = visible ? '1' : '0';
      wrap.style.visibility = visible ? 'visible' : 'hidden';
      wrap.style.pointerEvents = p < 0.02 ? 'auto' : 'none';

      const wantManual = p > 0.02;
      if (wantManual !== manual) {
        manual = wantManual;
        scene.setManualMode(manual);
      }
      if (manual) {
        scene.setScrollDrive(p);
      }

      // Keep renderer sized to the (changing) wrapper
      scene.syncSize?.();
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
    <div ref={wrapRef} className="shared-robot" aria-hidden="false">
      <div className="shared-robot-inner" role="button" tabIndex={0} aria-label="Interactive robot">
        <canvas ref={canvasRef} className="shared-robot-canvas" />
      </div>
    </div>
  );
};
