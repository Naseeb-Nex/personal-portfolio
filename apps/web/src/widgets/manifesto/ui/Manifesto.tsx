import { useCallback, useRef } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { sharedRobotStore, type RobotFocus, type RobotScreenRect } from '../../shared-robot/model/robotStore';
import type { ExpressionName, Leds } from '../../hero/lib/robot/expressions';
import brainJarAvif from '../assets/brain-jar.avif';
import brainJarWebp from '../assets/brain-jar.webp';
import brainJarPng from '../assets/brain-jar.png';
import handAvif from '../assets/hand.avif';
import handWebp from '../assets/hand.webp';
import handPng from '../assets/hand.png';
import floppyAvif from '../assets/floppy.avif';
import floppyWebp from '../assets/floppy.webp';
import floppyPng from '../assets/floppy.png';
import './Manifesto.css';

gsap.registerPlugin(ScrollTrigger, useGSAP);

type Stage = 'intro' | 'brain' | 'hands' | 'memory' | 'guardrails' | 'depend';

const STAGE_MAP: Record<Stage, { expression: ExpressionName; leds: Leds }> = {
  intro: {
    expression: 'neutral',
    leds: { colors: ['#FFE5F1', '#F042FF', '#7226FF'], mode: 'breathe', speed: 0.45 },
  },
  brain: {
    expression: 'surprised',
    leds: { colors: ['#c2ef4e', '#FFE5F1', '#c2ef4e'], mode: 'blink', speed: 1.4 },
  },
  hands: {
    expression: 'excited',
    leds: { colors: ['#1ee0c8', '#0099ff', '#1ee0c8'], mode: 'chase', speed: 3.0 },
  },
  memory: {
    expression: 'wink',
    leds: { colors: ['#FFE5F1', '#fa7faa', '#F042FF'], mode: 'breathe', speed: 1.2 },
  },
  guardrails: {
    expression: 'cool',
    leds: { colors: ['#c2ef4e', '#1ee0c8', '#c2ef4e'], mode: 'steady', speed: 0 },
  },
  depend: {
    expression: 'happy',
    leds: { colors: ['#FFE5F1', '#F042FF', '#7226FF'], mode: 'rainbow', speed: 1.0 },
  },
};

function stageForProgress(p: number): Stage {
  if (p >= 0.76) return 'depend';
  if (p >= 0.58) return 'guardrails';
  if (p >= 0.40) return 'memory';
  if (p >= 0.28) return 'hands';
  if (p >= 0.11) return 'brain';
  return 'intro';
}

const BEAT_CENTERS = [0.06, 0.20, 0.37, 0.56, 0.72, 0.87];
const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));
const smoothstep = (t: number) => {
  const x = clamp(t, 0, 1);
  return x * x * (3 - 2 * x);
};
const smoothWindow = (p: number, a: number, b: number, c: number, d: number) =>
  p < b ? smoothstep((p - a) / (b - a)) : p > c ? 1 - smoothstep((p - c) / (d - c)) : 1;

function aimAtElement(el: HTMLElement | null, robotRect: RobotScreenRect): RobotFocus | null {
  if (!el) return null;
  const tr = el.getBoundingClientRect();
  if (tr.width <= 0 || tr.height <= 0) return null;

  const rcx = robotRect.x + robotRect.w / 2;
  const rcy = robotRect.y + robotRect.h / 2;
  const tcx = tr.left + tr.width / 2;
  const tcy = tr.top + tr.height / 2;

  const dx = tcx - rcx;
  const dy = tcy - rcy;

  const vw = window.innerWidth || 1440;
  const vh = window.innerHeight || 900;
  const nx = clamp(dx / Math.max(110, vw * 0.28), -1, 1);
  const ny = clamp(-dy / Math.max(160, vh * 0.28), -1, 1);

  // Compensate for RobotScene camera offset VIEW = (16, 9, 44) (~+20deg yaw, +11deg pitch)
  const yaw = clamp(nx >= 0 ? 0.22 + nx * 0.51 : 0.22 + nx * 0.74, -0.58, 0.73);
  const pitch = clamp(-0.14 - ny * 0.30, -0.44, 0.35);
  const lookX = clamp(nx * 1.28, -1.35, 1.35);
  const lookY = clamp(ny * 0.90, -0.95, 0.95);

  return { yaw, pitch, lookX, lookY };
}

function blendFocus(base: RobotFocus, target: RobotFocus | null, weight: number): RobotFocus {
  if (!target || weight <= 0) return base;
  const w = clamp(weight, 0, 1);
  return {
    yaw: base.yaw * (1 - w) + target.yaw * w,
    pitch: base.pitch * (1 - w) + target.pitch * w,
    lookX: base.lookX * (1 - w) + target.lookX * w,
    lookY: base.lookY * (1 - w) + target.lookY * w,
  };
}

function computeChipFocus(p: number): RobotFocus {
  // Track incoming chips across the ribbon when no artwork is featured
  let nearest = BEAT_CENTERS[0];
  let bestDist = Infinity;
  for (const b of BEAT_CENTERS) {
    const d = Math.abs(b - p);
    if (d < bestDist) {
      bestDist = d;
      nearest = b;
    }
  }
  const delta = nearest - p;
  const handoff = p > 0.93 ? clamp(1 - (p - 0.93) / 0.07, 0, 1) : 1;

  return {
    yaw: clamp(delta * 4.0, -0.46, 0.46) * handoff,
    pitch: (-0.24 + Math.min(0.14, Math.abs(delta) * 1.1)) * handoff,
    lookX: clamp(delta * 5.8, -0.82, 0.82) * handoff,
    lookY: 0.44 * handoff,
  };
}

const BRAIN_CHARS = 'brain'.split('');
const INTELLIGENCE_CHARS = 'intelligence'.split('');

export const Manifesto = () => {
  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const robotAnchorRef = useRef<HTMLDivElement>(null);
  const lastStageRef = useRef<Stage | null>(null);

  const applyStage = useCallback((stage: Stage) => {
    const scene = sharedRobotStore.scene;
    if (!scene) return;
    const cfg = STAGE_MAP[stage];
    scene.setExpression(cfg.expression);
    scene.setLedOverride(cfg.leds);
  }, []);

  useGSAP(
    () => {
      const section = sectionRef.current;
      const stage = stageRef.current;
      const track = trackRef.current;
      const robotAnchor = robotAnchorRef.current;
      if (!section || !stage || !track || !robotAnchor) return;

      const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const dimWords = track.querySelectorAll<HTMLElement>('.mf-word--dim');
      const brainChars = track.querySelectorAll<HTMLElement>('.mf-char--brain');
      const intelChars = track.querySelectorAll<HTMLElement>('.mf-char--intel');
      const jarArt = section.querySelector<HTMLElement>('.mf-art--jar');
      const memoryArt = section.querySelector<HTMLElement>('.mf-art--memory');
      const handArt = section.querySelector<HTMLElement>('.mf-deco--hand');

      if (prefersReduced) {
        gsap.set([dimWords, brainChars, intelChars, jarArt, memoryArt], {
          opacity: 1,
          x: 0,
          y: 0,
          rotate: 0,
          scale: 1,
        });
        sharedRobotStore.progress = 1;
        sharedRobotStore.focus = null;
        sharedRobotStore.computeFocus = null;
        const rafId = requestAnimationFrame(() => applyStage('depend'));
        return () => cancelAnimationFrame(rafId);
      }

      const getMaxScroll = () => {
        const pad = Math.min(window.innerWidth * 0.14, 160);
        return Math.max(0, track.scrollWidth - stage.clientWidth + pad);
      };

      // Initial scattered states for drifting letters & dimmed incoming words
      gsap.set(dimWords, { opacity: 0.24, y: 10 });

      const brainOffsetsY = [-44, 34, -54, 28, -36];
      const brainRot = [-11, 8, -8, 10, -7];
      brainChars.forEach((el, i) => {
        gsap.set(el, {
          y: brainOffsetsY[i % brainOffsetsY.length],
          rotate: brainRot[i % brainRot.length],
          opacity: 0.24,
        });
      });

      const intelOffsetsY = [-48, 36, -32, 46, -52, 30, -40, 42, -34, 48, -42, 28];
      const intelRot = [-9, 7, -6, 10, -8, 6, -9, 8, -7, 9, -6, 5];
      intelChars.forEach((el, i) => {
        gsap.set(el, {
          y: intelOffsetsY[i % intelOffsetsY.length],
          rotate: intelRot[i % intelRot.length],
          opacity: 0.22,
        });
      });

      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: section,
          start: 'top top',
          end: '+=320%',
          scrub: 0.85,
          pin: true,
          anticipatePin: 1,
          invalidateOnRefresh: true,
          refreshPriority: 10,
          onUpdate: (self) => {
            const p = self.progress;
            sharedRobotStore.progress = p;

            const stageName = stageForProgress(p);
            if (stageName !== lastStageRef.current) {
              lastStageRef.current = stageName;
              applyStage(stageName);
            }
          },
          onLeaveBack: () => {
            sharedRobotStore.progress = 0;
            sharedRobotStore.focus = null;
            lastStageRef.current = null;
          },
        },
        defaults: { ease: 'none' },
      });

      // 1. Master horizontal track travel across the pinned window (0 -> 0.91)
      tl.to(
        track,
        {
          x: () => -getMaxScroll(),
          duration: 0.91,
          ease: 'none',
        },
        0,
      );

      // Clean upward exit hand-off at end of pin (0.93 -> 1.00)
      tl.to(
        track,
        {
          y: -96,
          opacity: 0.12,
          duration: 0.07,
          ease: 'power2.in',
        },
        0.93,
      );

      // 2. Ambient opener cluster (floats off left & spins as scroll begins)
      tl.to(
        '.mf-ambient-ring',
        { x: -160, y: -30, rotate: 65, opacity: 0, duration: 0.18, ease: 'power1.in' },
        0,
      );
      tl.to(
        '.mf-ambient-flower',
        { x: -200, y: 20, rotate: 90, scale: 0.7, opacity: 0, duration: 0.2, ease: 'power1.in' },
        0,
      );
      tl.to(
        '.mf-ambient-hourglass',
        { x: -120, rotate: -110, opacity: 0, duration: 0.16, ease: 'power1.in' },
        0,
      );

      // 3. Beat 1: Opener chip + mini-tags + "alone is just a" + drifting "brain" + hand + C-arc
      tl.fromTo(
        '.mf-chip--opener',
        { rotate: -5, scale: 0.96 },
        { rotate: -2.5, scale: 1, duration: 0.08, ease: 'back.out(1.4)' },
        0,
      );
      tl.fromTo(
        '.mf-mini-tag--llm',
        { y: 10, rotate: -8 },
        { y: 0, rotate: -2, duration: 0.08, ease: 'back.out(1.6)' },
        0.01,
      );
      tl.fromTo(
        '.mf-mini-tag--static',
        { y: 14, rotate: 2 },
        { y: 0, rotate: 10, duration: 0.09, ease: 'back.out(1.6)' },
        0.02,
      );

      // Word-by-word illumination across the ribbon
      dimWords.forEach((word) => {
        const at = Number(word.dataset.at ?? 0.1);
        tl.to(
          word,
          { opacity: 1, y: 0, duration: 0.06, ease: 'power2.out' },
          at,
        );
      });

      // Subtle pop on "just" and "raw"
      tl.fromTo(
        '.mf-word--pop',
        { scale: 0.86 },
        { scale: 1.06, duration: 0.04, ease: 'power2.out' },
        0.11,
      ).to('.mf-word--pop', { scale: 1, duration: 0.04, ease: 'power2.inOut' }, 0.15);

      // Loose drifting letters in "brain" settling onto baseline
      tl.to(
        brainChars,
        {
          y: 0,
          rotate: 0,
          opacity: 1,
          stagger: 0.014,
          duration: 0.09,
          ease: 'back.out(1.3)',
        },
        0.09,
      );

      // Hand halftone sticker next to "hands," chip
      tl.fromTo(
        '.mf-deco--hand',
        { scale: 0.35, rotate: -22, opacity: 0, y: 18 },
        { scale: 1, rotate: 6, opacity: 1, y: 0, duration: 0.08, ease: 'back.out(1.8)' },
        0.27,
      );

      // Rotating C-arc below "in a jar."
      tl.fromTo(
        '.mf-deco--arc',
        { rotate: -140, scale: 0.4, opacity: 0 },
        { rotate: 28, scale: 1, opacity: 1, duration: 0.12, ease: 'power2.out' },
        0.15,
      );

      // 4. Beat 2: Spinning asterisk + Stacked tilted chips ("hands," / "memory,") + S-Bezier curve
      tl.fromTo(
        '.mf-deco--asterisk',
        { scale: 0.3, rotate: 0, opacity: 0 },
        { scale: 1, rotate: 270, opacity: 1, duration: 0.2, ease: 'power1.out' },
        0.24,
      );

      tl.fromTo(
        '.mf-chip--hands',
        { rotate: 8, y: -12, scale: 0.92 },
        { rotate: 3.5, y: 0, scale: 1, duration: 0.1, ease: 'back.out(1.4)' },
        0.28,
      );
      tl.fromTo(
        '.mf-chip--memory',
        { x: 36, y: -18, rotate: 4, opacity: 0.35, scale: 0.9 },
        { x: 0, y: 0, rotate: -4, opacity: 1, scale: 1, duration: 0.12, ease: 'back.out(1.4)' },
        0.31,
      );

      // S-Bezier curve draw + subtle tilt above "hands, / memory,"
      tl.fromTo(
        '.mf-deco--bezier-s',
        { scale: 0.65, rotate: -8, opacity: 0, y: 16 },
        { scale: 1, rotate: 3, opacity: 1, y: 0, duration: 0.12, ease: 'back.out(1.4)' },
        0.29,
      );
      tl.fromTo(
        '.mf-bezier-s-path',
        { strokeDashoffset: 180 },
        { strokeDashoffset: 0, duration: 0.14, ease: 'power2.out' },
        0.3,
      );

      // 5. Beat 3: "guardrails" chip + mini-tag + U-Bezier curve + drifting "intelligence"
      tl.fromTo(
        '.mf-chip--guardrails',
        { rotate: -8, scale: 0.88 },
        { rotate: -3, scale: 1, duration: 0.1, ease: 'back.out(1.6)' },
        0.48,
      );
      tl.fromTo(
        '.mf-mini-tag--rules',
        { y: 12, rotate: -4 },
        { y: 0, rotate: 8, duration: 0.08, ease: 'back.out(1.7)' },
        0.5,
      );

      tl.fromTo(
        '.mf-deco--bezier-u',
        { scale: 0.55, rotate: 10, opacity: 0, y: 20 },
        { scale: 1, rotate: 0, opacity: 1, duration: 0.12, y: 0, ease: 'back.out(1.5)' },
        0.58,
      );
      tl.fromTo(
        '.mf-bezier-u-path',
        { strokeDashoffset: 190 },
        { strokeDashoffset: 0, duration: 0.14, ease: 'power2.out' },
        0.59,
      );

      tl.to(
        intelChars,
        {
          y: 0,
          rotate: 0,
          opacity: 1,
          stagger: 0.009,
          duration: 0.12,
          ease: 'back.out(1.25)',
        },
        0.59,
      );

      // 6. Beat 4: Parting trio ("software" / "your business" / "can actually") + keyhole + diamond + "depend on."
      tl.fromTo(
        '.mf-chip--software',
        { x: 18, rotate: 2, scale: 0.92 },
        { x: 0, rotate: -1.5, scale: 1, duration: 0.1, ease: 'back.out(1.4)' },
        0.72,
      );
      tl.fromTo(
        '.mf-chip--business',
        { y: 24, rotate: -4, opacity: 0, scale: 0.88 },
        { y: 0, rotate: 1.5, opacity: 1, scale: 1, duration: 0.1, ease: 'back.out(1.5)' },
        0.74,
      );
      tl.fromTo(
        '.mf-deco--keyhole',
        { scale: 0, opacity: 0, y: 16 },
        { scale: 1, opacity: 1, y: 0, duration: 0.09, ease: 'back.out(1.8)' },
        0.76,
      );
      tl.fromTo(
        '.mf-deco--diamond',
        { scale: 0.3, rotate: 0, opacity: 0 },
        { scale: 1, rotate: 135, opacity: 1, duration: 0.1, ease: 'back.out(1.6)' },
        0.81,
      );
      tl.fromTo(
        '.mf-chip--depend',
        { scale: 0.88, rotate: 4 },
        { scale: 1, rotate: -1.5, duration: 0.1, ease: 'back.out(1.5)' },
        0.83,
      );

      // 7. Scrubbed Artwork Reveals: Brain-in-a-Jar (0.12..0.33) & Floppy Memory Sticker (0.33..0.58)
      gsap.set('.mf-art--jar', { opacity: 0, scale: 0.35, rotate: -16, y: 48, x: 24 });
      gsap.set('.mf-art-spark--jar', { scale: 0, opacity: 0, rotate: -35 });
      gsap.set('.mf-art-chip--jar', { scale: 0.65, opacity: 0, rotate: -12 });

      tl.to(
        '.mf-art--jar',
        { opacity: 1, scale: 1.06, rotate: 5, y: -6, x: 0, duration: 0.055, ease: 'back.out(2.1)' },
        0.12,
      )
        .to(
          '.mf-art--jar',
          { scale: 1, rotate: 2.5, y: 0, duration: 0.035, ease: 'power2.out' },
          0.175,
        )
        .to(
          '.mf-art-chip--jar',
          { scale: 1, opacity: 1, rotate: -4, duration: 0.05, ease: 'back.out(1.9)' },
          0.145,
        )
        .to(
          '.mf-art-spark--jar',
          { scale: 1, opacity: 1, rotate: 0, stagger: 0.012, duration: 0.05, ease: 'back.out(2.2)' },
          0.14,
        )
        .to(
          '.mf-art--jar',
          { opacity: 0, scale: 0.68, rotate: -12, x: -90, y: -28, duration: 0.07, ease: 'power2.in' },
          0.27,
        );

      gsap.set('.mf-art--memory', { opacity: 0, scale: 0.35, rotate: 14, y: 44, x: -24 });
      gsap.set('.mf-art-spark--mem', { scale: 0, opacity: 0, rotate: 35 });
      gsap.set('.mf-art-chip--mem', { scale: 0.65, opacity: 0, rotate: 12 });

      tl.to(
        '.mf-art--memory',
        { opacity: 1, scale: 1.06, rotate: -5, y: -6, x: 0, duration: 0.055, ease: 'back.out(2.1)' },
        0.33,
      )
        .to(
          '.mf-art--memory',
          { scale: 1, rotate: -2.5, y: 0, duration: 0.035, ease: 'power2.out' },
          0.385,
        )
        .to(
          '.mf-art-chip--mem',
          { scale: 1, opacity: 1, rotate: 5, duration: 0.05, ease: 'back.out(1.9)' },
          0.355,
        )
        .to(
          '.mf-art-spark--mem',
          { scale: 1, opacity: 1, rotate: 0, stagger: 0.012, duration: 0.05, ease: 'back.out(2.2)' },
          0.35,
        )
        .to(
          '.mf-art--memory',
          { opacity: 0, scale: 0.68, rotate: 10, x: -80, y: -24, duration: 0.07, ease: 'power2.in' },
          0.51,
        );

      // Gentle idle wave/bob on inner wrappers (independent of scrubbed outer transform)
      gsap.to('.mf-hand-wave', {
        rotation: -7,
        y: -4,
        transformOrigin: '25% 88%',
        duration: 1.9,
        repeat: -1,
        yoyo: true,
        ease: 'sine.inOut',
      });
      gsap.to('.mf-art-float--jar', {
        y: -9,
        rotation: -1.8,
        duration: 2.2,
        repeat: -1,
        yoyo: true,
        ease: 'sine.inOut',
      });
      gsap.to('.mf-art-float--memory', {
        y: -8,
        rotation: 1.6,
        duration: 2.4,
        repeat: -1,
        yoyo: true,
        ease: 'sine.inOut',
      });

      // Live screen-space look-at: SharedRobot invokes this every ticker frame
      sharedRobotStore.computeFocus = (p, robotRect) => {
        const tp = tl.progress() || p;
        const base = computeChipFocus(tp);
        const handoff = tp > 0.93 ? clamp(1 - (tp - 0.93) / 0.07, 0, 1) : 1;

        const wJar = smoothWindow(tp, 0.12, 0.16, 0.25, 0.29);
        const wHand = smoothWindow(tp, 0.27, 0.295, 0.33, 0.36);
        const wMem = smoothWindow(tp, 0.34, 0.38, 0.50, 0.56);

        let focused = base;
        if (wJar > 0.001) {
          focused = blendFocus(focused, aimAtElement(jarArt, robotRect), wJar);
        }
        if (wHand > 0.001) {
          focused = blendFocus(focused, aimAtElement(handArt, robotRect), wHand);
        }
        if (wMem > 0.001) {
          focused = blendFocus(focused, aimAtElement(memoryArt, robotRect), wMem);
        }

        return {
          yaw: focused.yaw * handoff,
          pitch: focused.pitch * handoff,
          lookX: focused.lookX * handoff,
          lookY: focused.lookY * handoff,
        };
      };

      // 8. Robot physical stage choreography (leans/frames revealed art, settles cleanly at end)
      const swayScale = window.innerWidth < 860 ? 0.36 : 1;
      tl.to(
        robotAnchor,
        {
          keyframes: [
            { x: -54 * swayScale, y: -8, duration: 0.14, ease: 'sine.inOut' },
            { x: -46 * swayScale, y: -10, duration: 0.11, ease: 'sine.inOut' },
            { x: 54 * swayScale, y: -12, duration: 0.15, ease: 'sine.inOut' },
            { x: 44 * swayScale, y: -10, duration: 0.12, ease: 'sine.inOut' },
            { x: -24 * swayScale, y: -12, duration: 0.18, ease: 'sine.inOut' },
            { x: 20 * swayScale, y: -14, duration: 0.18, ease: 'sine.inOut' },
            { x: 0, y: 0, duration: 0.12, ease: 'power2.out' },
          ],
        },
        0,
      );

      // Sort & refresh ScrollTriggers in DOM order so PixelTransition, AboutMe, Career match pin-spacer
      ScrollTrigger.sort();
      ScrollTrigger.refresh();

      let disposed = false;
      document.fonts?.ready.then(() => {
        if (!disposed) {
          ScrollTrigger.sort();
          ScrollTrigger.refresh();
        }
      });

      return () => {
        disposed = true;
        sharedRobotStore.computeFocus = null;
      };
    },
    { scope: sectionRef, dependencies: [applyStage] },
  );

  return (
    <section
      className="mf-section manifesto-section"
      aria-label="Manifesto"
      ref={sectionRef}
      data-testid="manifesto-section"
    >
      <div className="mf-tag">
        <span className="mf-tag-dot" aria-hidden="true" />
        02 - MANIFESTO
      </div>

      {/* Ambient opener geometric shapes in Black Spectrum palette */}
      <div className="mf-ambient" aria-hidden="true">
        <svg className="mf-ambient-ring" viewBox="0 0 120 120" fill="none">
          <defs>
            <linearGradient id="mf-grad-ring" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#1ee0c8" />
              <stop offset="50%" stopColor="#FFE5F1" />
              <stop offset="100%" stopColor="#F042FF" />
            </linearGradient>
          </defs>
          <circle cx="60" cy="60" r="38" stroke="url(#mf-grad-ring)" strokeWidth="22" />
        </svg>

        <svg className="mf-ambient-flower" viewBox="0 0 140 140" fill="none">
          <defs>
            <linearGradient id="mf-grad-flower" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#FFE5F1" />
              <stop offset="55%" stopColor="#fa7faa" />
              <stop offset="100%" stopColor="#F042FF" />
            </linearGradient>
          </defs>
          <path
            d="M70 18 C88 4, 114 16, 108 42 C126 48, 128 78, 106 88 C118 110, 96 132, 74 118 C64 134, 34 128, 38 102 C16 96, 16 66, 36 56 C22 36, 44 10, 70 18 Z"
            fill="url(#mf-grad-flower)"
          />
        </svg>

        <svg className="mf-ambient-hourglass" viewBox="0 0 64 64" fill="none">
          <defs>
            <linearGradient id="mf-grad-hg" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#7226FF" />
              <stop offset="100%" stopColor="#1ee0c8" />
            </linearGradient>
          </defs>
          <path d="M14 10 H50 L32 32 L50 54 H14 L32 32 Z" fill="url(#mf-grad-hg)" />
        </svg>
      </div>

      {/* Horizontal scrubbed choreography stage */}
      <div className="mf-stage" ref={stageRef}>
        <div className="mf-track-band">
          <div className="mf-track" ref={trackRef}>
            {/* Beat 1: A [language model] alone is just a brain in a jar. */}
            <span className="mf-word mf-word--lit">A</span>

            <span className="mf-chip-wrap mf-chip-wrap--opener">
              <span className="mf-chip mf-chip--lime mf-chip--opener">
                language model
              </span>
              <span className="mf-mini-tag mf-mini-tag--llm" aria-hidden="true">
                LLM
              </span>
              <span className="mf-mini-tag mf-mini-tag--static" aria-hidden="true">
                Static
              </span>
            </span>

            <span className="mf-word mf-word--dim" data-at="0.03">alone</span>
            <span className="mf-word mf-word--dim" data-at="0.06">is</span>
            <span className="mf-word mf-word--dim mf-word--pop" data-at="0.08">just</span>
            <span className="mf-word mf-word--dim" data-at="0.10">a</span>

            <span className="mf-word-anchor">
              <span className="mf-word-chars" aria-label="brain">
                {BRAIN_CHARS.map((ch, idx) => (
                  <span key={idx} className="mf-char mf-char--brain" aria-hidden="true">
                    {ch}
                  </span>
                ))}
              </span>
            </span>

            <span className="mf-word-anchor">
              <span className="mf-word mf-word--dim" data-at="0.14">in</span>
              {/* Rotating C-arc below "in a" */}
              <svg
                className="mf-deco mf-deco--arc"
                viewBox="0 0 100 100"
                fill="none"
                aria-hidden="true"
              >
                <defs>
                  <linearGradient id="mf-grad-arc" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#FFE5F1" />
                    <stop offset="100%" stopColor="#F042FF" />
                  </linearGradient>
                </defs>
                <path
                  d="M 22 54 A 28 28 0 1 0 68 26"
                  stroke="url(#mf-grad-arc)"
                  strokeWidth="18"
                  strokeLinecap="butt"
                />
              </svg>
            </span>

            <span className="mf-word mf-word--dim" data-at="0.16">a</span>
            <span className="mf-word mf-word--dim" data-at="0.18">jar.</span>

            {/* Beat 2: I give it hands, memory, */}
            <span className="mf-word mf-word--dim" data-at="0.22">I</span>
            <span className="mf-word-anchor">
              <span className="mf-word mf-word--dim" data-at="0.24">give</span>
              {/* Spinning 8-spoke spectrum asterisk below "give it" */}
              <svg
                className="mf-deco mf-deco--asterisk"
                viewBox="0 0 100 100"
                fill="none"
                aria-hidden="true"
              >
                <defs>
                  <linearGradient id="mf-grad-ast" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#FFE5F1" />
                    <stop offset="50%" stopColor="#ff5577" />
                    <stop offset="100%" stopColor="#F042FF" />
                  </linearGradient>
                </defs>
                <g stroke="url(#mf-grad-ast)" strokeWidth="11" strokeLinecap="round">
                  <line x1="50" y1="12" x2="50" y2="88" />
                  <line x1="12" y1="50" x2="88" y2="50" />
                  <line x1="23" y1="23" x2="77" y2="77" />
                  <line x1="77" y1="23" x2="23" y2="77" />
                </g>
              </svg>
            </span>
            <span className="mf-word mf-word--dim" data-at="0.26">it</span>

            {/* Stacked tilted chips: hands, + memory, with S-Bezier graphic above */}
            <span className="mf-stack-cluster">
              <svg
                className="mf-deco mf-deco--bezier-s"
                viewBox="0 0 140 100"
                fill="none"
                aria-hidden="true"
              >
                <line x1="18" y1="82" x2="122" y2="82" stroke="rgba(255,255,255,0.45)" strokeWidth="2" strokeDasharray="4 4" />
                <line x1="18" y1="18" x2="122" y2="18" stroke="rgba(255,255,255,0.45)" strokeWidth="2" strokeDasharray="4 4" />
                <path
                  className="mf-bezier-s-path"
                  d="M 18 82 C 74 82, 66 18, 122 18"
                  stroke="#FFE5F1"
                  strokeWidth="4.5"
                  strokeLinecap="round"
                  strokeDasharray="180"
                />
                <rect x="11" y="75" width="14" height="14" rx="2" fill="#c2ef4e" />
                <rect x="115" y="11" width="14" height="14" rx="2" fill="#1ee0c8" />
                <circle cx="18" cy="18" r="5.5" fill="#1ee0c8" />
                <circle cx="122" cy="82" r="5.5" fill="#c2ef4e" />
              </svg>
              {/* Halftone sticker hand graphic next to "hands," chip */}
              <span className="mf-deco mf-deco--hand" aria-hidden="true">
                <span className="mf-hand-wave">
                  <picture className="mf-hand-picture">
                    <source srcSet={handAvif} type="image/avif" />
                    <source srcSet={handWebp} type="image/webp" />
                    <img
                      src={handPng}
                      alt=""
                      width={383}
                      height={428}
                      className="mf-hand-img"
                      decoding="async"
                    />
                  </picture>
                </span>
              </span>
              <span className="mf-chip mf-chip--teal mf-chip--hands">hands,</span>
              <span className="mf-chip mf-chip--pink mf-chip--memory">memory,</span>
            </span>

            {/* Beat 3: and guardrails - turning raw intelligence */}
            <span className="mf-word mf-word--dim" data-at="0.45">and</span>

            <span className="mf-chip-wrap">
              <span className="mf-chip mf-chip--lime-guard mf-chip--guardrails">
                guardrails
              </span>
              <span className="mf-mini-tag mf-mini-tag--rules" aria-hidden="true">
                Rules
              </span>
            </span>

            <span className="mf-word mf-word--dim" data-at="0.52">-</span>
            <span className="mf-word mf-word--dim" data-at="0.54">turning</span>
            <span className="mf-word mf-word--dim" data-at="0.57">raw</span>

            <span className="mf-word-anchor">
              {/* U-Bezier custom curve handle graphic above "intelligence" */}
              <svg
                className="mf-deco mf-deco--bezier-u"
                viewBox="0 0 140 100"
                fill="none"
                aria-hidden="true"
              >
                <line x1="22" y1="16" x2="22" y2="82" stroke="rgba(255,255,255,0.45)" strokeWidth="2" strokeDasharray="4 4" />
                <line x1="118" y1="16" x2="118" y2="82" stroke="rgba(255,255,255,0.45)" strokeWidth="2" strokeDasharray="4 4" />
                <path
                  className="mf-bezier-u-path"
                  d="M 22 16 C 22 76, 118 76, 118 16"
                  stroke="#FFE5F1"
                  strokeWidth="4.5"
                  strokeLinecap="round"
                  strokeDasharray="190"
                />
                <rect x="15" y="9" width="14" height="14" rx="2" fill="#c2ef4e" />
                <rect x="111" y="9" width="14" height="14" rx="2" fill="#1ee0c8" />
                <circle cx="22" cy="82" r="5.5" fill="#1ee0c8" />
                <circle cx="118" cy="82" r="5.5" fill="#c2ef4e" />
              </svg>
              <span className="mf-word-chars" aria-label="intelligence">
                {INTELLIGENCE_CHARS.map((ch, idx) => (
                  <span key={idx} className="mf-char mf-char--intel" aria-hidden="true">
                    {ch}
                  </span>
                ))}
              </span>
            </span>

            {/* Beat 4: into software your business can actually depend on. */}
            <span className="mf-word mf-word--dim" data-at="0.69">into</span>

            <span className="mf-trio-cluster">
              <span className="mf-chip mf-chip--blush mf-chip--software">
                software
              </span>
              <span className="mf-chip mf-chip--lime mf-chip--business">
                your business
              </span>
            </span>

            {/* Keyhole / persona silhouette popping between parting phrases */}
            <svg
              className="mf-deco mf-deco--keyhole"
              viewBox="0 0 64 76"
              fill="none"
              aria-hidden="true"
            >
              <defs>
                <linearGradient id="mf-grad-keyhole" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor="#FFE5F1" />
                  <stop offset="55%" stopColor="#d44df0" />
                  <stop offset="100%" stopColor="#6a4cf5" />
                </linearGradient>
              </defs>
              <circle cx="32" cy="20" r="14" fill="url(#mf-grad-keyhole)" />
              <path d="M20 32 H44 L54 68 H10 Z" fill="url(#mf-grad-keyhole)" />
            </svg>

            <span className="mf-word mf-word--dim" data-at="0.77">can</span>
            <span className="mf-word mf-word--dim" data-at="0.80">actually</span>

            {/* Spinning spectrum diamond */}
            <svg
              className="mf-deco mf-deco--diamond"
              viewBox="0 0 64 64"
              fill="none"
              aria-hidden="true"
            >
              <defs>
                <linearGradient id="mf-grad-diamond" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#FFE5F1" />
                  <stop offset="50%" stopColor="#F042FF" />
                  <stop offset="100%" stopColor="#7226FF" />
                </linearGradient>
              </defs>
              <rect x="14" y="14" width="36" height="36" rx="4" fill="url(#mf-grad-diamond)" />
            </svg>

            <span className="mf-chip mf-chip--spectrum mf-chip--depend">
              depend on.
            </span>
          </div>
        </div>
      </div>

      {/* Artwork reveals directly on black canvas (zero frame/background) */}
      <div className="mf-art-layer" aria-hidden="true">
        {/* 1. Brain-in-a-Jar sticker illustration */}
        <div className="mf-art mf-art--jar">
          <div className="mf-art-float mf-art-float--jar">
            <picture className="mf-jar-picture">
              <source srcSet={brainJarAvif} type="image/avif" />
              <source srcSet={brainJarWebp} type="image/webp" />
              <img
                src={brainJarPng}
                alt=""
                width={657}
                height={948}
                className="mf-jar-img"
                decoding="async"
              />
            </picture>
            <span className="mf-art-chip mf-art-chip--jar">brain in a jar</span>
            <svg className="mf-art-spark mf-art-spark--jar mf-art-spark--jar-1" viewBox="0 0 32 32" fill="none">
              <path d="M16 2 L19 13 L30 16 L19 19 L16 30 L13 19 L2 16 L13 13 Z" fill="#c2ef4e" />
            </svg>
            <svg className="mf-art-spark mf-art-spark--jar mf-art-spark--jar-2" viewBox="0 0 24 24" fill="none">
              <circle cx="12" cy="12" r="7.5" fill="#1ee0c8" />
            </svg>
            <svg className="mf-art-spark mf-art-spark--jar mf-art-spark--jar-3" viewBox="0 0 28 28" fill="none">
              <path d="M14 2 L16.5 11.5 L26 14 L16.5 16.5 L14 26 L11.5 16.5 L2 14 L11.5 11.5 Z" fill="#F042FF" />
            </svg>
            <svg className="mf-art-spark mf-art-spark--jar mf-art-spark--jar-4" viewBox="0 0 22 22" fill="none">
              <circle cx="11" cy="11" r="6.5" stroke="#FFE5F1" strokeWidth="3" />
            </svg>
          </div>
        </div>

        {/* 2. Floppy disk sticker illustration */}
        <div className="mf-art mf-art--memory">
          <div className="mf-art-float mf-art-float--memory">
            <picture className="mf-mem-picture">
              <source srcSet={floppyAvif} type="image/avif" />
              <source srcSet={floppyWebp} type="image/webp" />
              <img
                src={floppyPng}
                alt=""
                width={555}
                height={590}
                className="mf-mem-img"
                decoding="async"
              />
            </picture>
            <span className="mf-art-chip mf-art-chip--mem">context</span>
            <svg className="mf-art-spark mf-art-spark--mem mf-art-spark--mem-1" viewBox="0 0 32 32" fill="none">
              <path d="M16 2 L19 13 L30 16 L19 19 L16 30 L13 19 L2 16 L13 13 Z" fill="#1ee0c8" />
            </svg>
            <svg className="mf-art-spark mf-art-spark--mem mf-art-spark--mem-2" viewBox="0 0 24 24" fill="none">
              <circle cx="12" cy="12" r="7.5" fill="#c2ef4e" />
            </svg>
            <svg className="mf-art-spark mf-art-spark--mem mf-art-spark--mem-3" viewBox="0 0 22 22" fill="none">
              <circle cx="11" cy="11" r="6" stroke="#fa7faa" strokeWidth="3" />
            </svg>
          </div>
        </div>
      </div>

      {/* Persistent shared-robot stage perch (SharedRobot tracks this rect via gsap.ticker) */}
      <div className="mf-robot-stage" aria-hidden="true">
        <div className="mf-robot-anchor" ref={robotAnchorRef} data-robot-anchor="manifesto" />
      </div>
    </section>
  );
};
