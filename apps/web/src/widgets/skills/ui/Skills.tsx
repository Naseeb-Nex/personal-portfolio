import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  buildGlobeNodes,
  clamp,
  computeDepthOpacity,
  formatTileTransform,
  GLOBE_RADIUS,
  GLOBE_TEMPO,
  MIN_FRONT_OPACITY,
  RAD,
  TILE_SIZE,
  TILT_START,
  TURN_START,
} from '../lib/fibonacciGlobe';
import { SKILL_ITEMS, SKILLS_COPY } from '../model/skills';
import './Skills.css';

gsap.registerPlugin(ScrollTrigger, useGSAP);

const TITLE_WORDS = SKILLS_COPY.titlePrefix.split(' ');
const STAGE_PERSPECTIVE = 1400;
const HOVER_DAMPING = 6;
const COAST_DAMPING = 2.4;

export const Skills = () => {
  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const entranceRef = useRef<HTMLDivElement>(null);
  const scaleRef = useRef<HTMLDivElement>(null);
  const sphereRef = useRef<HTMLDivElement>(null);
  const pillRef = useRef<HTMLDivElement>(null);
  const tileRefs = useRef<(HTMLDivElement | null)[]>([]);

  const nodes = useMemo(() => buildGlobeNodes(SKILL_ITEMS.length), []);

  const [isReducedMotion, setIsReducedMotion] = useState(
    () =>
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  );

  // Mutable physics & interaction state kept out of React renders for 60fps
  const physicsRef = useRef({
    turn: TURN_START,
    tilt: TILT_START,
    swing: GLOBE_TEMPO,
    isDragging: false,
    dragMoved: false,
    isHovered: false,
    activePointerId: null as number | null,
    startX: 0,
    startY: 0,
    lastX: 0,
    lastY: 0,
    lastMoveTime: 0,
    isInView: true,
    activeIndex: null as number | null,
    stageWidth: 760,
    stageHeight: 600,
    mass: 1,
    pillWidth: 100,
    pillHeight: 30,
    opacities: new Array<number>(SKILL_ITEMS.length).fill(1),
    renderedOpacities: new Array<number>(SKILL_ITEMS.length).fill(-1),
  });

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (e: MediaQueryListEvent) => setIsReducedMotion(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const updatePillPosition = useCallback(
    (sy?: number, cy?: number, sx?: number, cx?: number) => {
      const pill = pillRef.current;
      const state = physicsRef.current;
      if (!pill) return;

      const idx = state.activeIndex;
      if (idx === null || state.dragMoved || state.opacities[idx] < MIN_FRONT_OPACITY) {
        if (pill.classList.contains('is-open')) {
          pill.classList.remove('is-open');
        }
        return;
      }

      const sinTurn = sy ?? Math.sin(state.turn * RAD);
      const cosTurn = cy ?? Math.cos(state.turn * RAD);
      const sinTilt = sx ?? Math.sin(state.tilt * RAD);
      const cosTilt = cx ?? Math.cos(state.tilt * RAD);

      const node = nodes[idx];
      const x0 = node.x * GLOBE_RADIUS;
      const y0 = node.y * GLOBE_RADIUS;
      const z0 = node.z * GLOBE_RADIUS;

      const x1 = x0 * cosTurn + z0 * sinTurn;
      const z1 = -x0 * sinTurn + z0 * cosTurn;
      const y2 = y0 * cosTilt - z1 * sinTilt;
      const z2 = y0 * sinTilt + z1 * cosTilt;

      const perspectiveScale = STAGE_PERSPECTIVE / Math.max(120, STAGE_PERSPECTIVE - z2);
      const tileCenterX = state.stageWidth / 2 + x1 * state.mass * perspectiveScale;
      const tileCenterY = state.stageHeight / 2 + y2 * state.mass * perspectiveScale;
      const tileHalfH = (TILE_SIZE / 2) * state.mass * perspectiveScale;

      const pillW = state.pillWidth;
      const pillH = state.pillHeight;
      const pad = 12;

      const x = Math.round(
        clamp(tileCenterX - pillW / 2, pad, Math.max(pad, state.stageWidth - pillW - pad)),
      );
      let rawY = tileCenterY - tileHalfH - pillH - 10;
      if (rawY < pad) {
        rawY = tileCenterY + tileHalfH + 10;
      }
      const y = Math.round(clamp(rawY, pad, Math.max(pad, state.stageHeight - pillH - pad)));

      pill.style.transform = `translate3d(${x}px, ${y}px, 0) scale(1)`;
      if (!pill.classList.contains('is-open')) {
        pill.classList.add('is-open');
      }
    },
    [nodes],
  );

  const showTileLabel = useCallback(
    (index: number, isHover = false) => {
      const state = physicsRef.current;
      if (isHover) {
        state.isHovered = true;
      }
      if (state.dragMoved) return;
      if (state.activeIndex !== null && state.activeIndex !== index) {
        tileRefs.current[state.activeIndex]?.classList.remove('is-highlighted');
      }
      state.activeIndex = index;
      tileRefs.current[index]?.classList.add('is-highlighted');

      const pill = pillRef.current;
      if (pill) {
        const label = SKILL_ITEMS[index].alt;
        if (pill.textContent !== label) {
          pill.textContent = label;
          state.pillWidth = pill.offsetWidth || 100;
          state.pillHeight = pill.offsetHeight || 30;
        }
      }
      updatePillPosition();
    },
    [updatePillPosition],
  );

  const hideTileLabel = useCallback((index?: number, isHoverLeave = false) => {
    const state = physicsRef.current;
    if (isHoverLeave) {
      state.isHovered = false;
    }
    if (index !== undefined && state.activeIndex !== index) return;
    if (state.activeIndex !== null) {
      tileRefs.current[state.activeIndex]?.classList.remove('is-highlighted');
    }
    state.activeIndex = null;
    const pill = pillRef.current;
    if (pill) {
      pill.classList.remove('is-open');
    }
  }, []);

  const applySphereFrame = useCallback(() => {
    const sphere = sphereRef.current;
    if (!sphere) return;

    const state = physicsRef.current;
    sphere.style.transform = `rotateX(${state.tilt.toFixed(3)}deg) rotateY(${state.turn.toFixed(3)}deg)`;

    const sy = Math.sin(state.turn * RAD);
    const cy = Math.cos(state.turn * RAD);
    const sx = Math.sin(state.tilt * RAD);
    const cx = Math.cos(state.tilt * RAD);

    for (let i = 0; i < nodes.length; i += 1) {
      const opacity = computeDepthOpacity(nodes[i], sy, cy, sx, cx);
      state.opacities[i] = opacity;
    }

    for (let i = 0; i < nodes.length; i += 1) {
      const opacity = state.opacities[i];
      if (Math.abs(opacity - state.renderedOpacities[i]) > 0.001) {
        const tileEl = tileRefs.current[i];
        if (tileEl) {
          tileEl.style.opacity = opacity.toFixed(3);
          state.renderedOpacities[i] = opacity;
        }
      }
    }

    if (state.activeIndex !== null) {
      updatePillPosition(sy, cy, sx, cx);
    }
  }, [nodes, updatePillPosition]);

  // GSAP ScrollTrigger entrance: headline words, subtitle, globe scale/fade + outward tile stagger
  useGSAP(
    () => {
      const section = sectionRef.current;
      const entrance = entranceRef.current;
      if (!section || !entrance) return;

      const words = section.querySelectorAll<HTMLElement>('.skills-title-word');
      const subtitle = section.querySelector<HTMLElement>('.skills-subtitle');

      if (isReducedMotion) {
        gsap.set(words, { clearProps: 'all' });
        if (subtitle) gsap.set(subtitle, { clearProps: 'all' });
        gsap.set(entrance, { clearProps: 'all' });
        nodes.forEach((node, i) => {
          const el = tileRefs.current[i];
          if (el) el.style.transform = formatTileTransform(node, GLOBE_RADIUS);
        });
        applySphereFrame();
        return;
      }

      const radii = nodes.map(() => ({ r: GLOBE_RADIUS * 0.28 }));
      nodes.forEach((node, i) => {
        const el = tileRefs.current[i];
        if (el) el.style.transform = formatTileTransform(node, radii[i].r);
      });

      gsap.set(words, { opacity: 0, y: 20 });
      if (subtitle) gsap.set(subtitle, { opacity: 0, y: 14 });
      gsap.set(entrance, { opacity: 0, scale: 0.86 });

      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: section,
          start: 'top 78%',
          once: true,
        },
      });

      tl.to(words, {
        opacity: 1,
        y: 0,
        duration: 0.65,
        stagger: 0.06,
        ease: 'power3.out',
      })
        .to(
          subtitle,
          {
            opacity: 1,
            y: 0,
            duration: 0.55,
            ease: 'power2.out',
          },
          '-=0.38',
        )
        .to(
          entrance,
          {
            opacity: 1,
            scale: 1,
            duration: 0.9,
            ease: 'power3.out',
          },
          '-=0.45',
        )
        .to(
          radii,
          {
            r: GLOBE_RADIUS,
            duration: 0.85,
            stagger: { amount: 0.35, from: 'center' },
            ease: 'back.out(1.25)',
            onUpdate: () => {
              for (let i = 0; i < nodes.length; i += 1) {
                const el = tileRefs.current[i];
                if (el) el.style.transform = formatTileTransform(nodes[i], radii[i].r);
              }
            },
          },
          '<',
        );
    },
    { scope: sectionRef, dependencies: [isReducedMotion], revertOnUpdate: true },
  );

  // ResizeObserver scaling, IntersectionObserver gating, drag/coast, and auto-rotation loop
  useEffect(() => {
    const stage = stageRef.current;
    const scaleEl = scaleRef.current;
    if (!stage || !scaleEl) return;

    const state = physicsRef.current;

    const updateScale = () => {
      const width = stage.clientWidth || 760;
      const height = stage.clientHeight || 600;
      const mass = Math.max(0.2, Math.min(1, width / 760, height / 720));
      state.stageWidth = width;
      state.stageHeight = height;
      state.mass = mass;
      scaleEl.style.transform = `scale(${mass})`;
      if (state.activeIndex !== null) updatePillPosition();
    };

    updateScale();
    const resizeObserver = new ResizeObserver(updateScale);
    resizeObserver.observe(stage);

    const visibilityObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          state.isInView = entry.isIntersecting;
        }
      },
      { threshold: 0.05 },
    );
    visibilityObserver.observe(stage);

    applySphereFrame();

    if (isReducedMotion) {
      return () => {
        resizeObserver.disconnect();
        visibilityObserver.disconnect();
      };
    }

    const onPointerDown = (e: PointerEvent) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      state.isDragging = true;
      state.dragMoved = false;
      state.activePointerId = e.pointerId;
      state.startX = e.clientX;
      state.startY = e.clientY;
      state.lastX = e.clientX;
      state.lastY = e.clientY;
      state.lastMoveTime = performance.now();
      stage.classList.add('is-dragging');
      stage.setPointerCapture(e.pointerId);
      if (!(e.target as HTMLElement | null)?.closest('.tile')) {
        hideTileLabel();
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!state.isDragging || e.pointerId !== state.activePointerId) return;
      const now = performance.now();
      const dx = e.clientX - state.lastX;
      const dy = e.clientY - state.lastY;
      const moveDt = Math.max(8, now - state.lastMoveTime);

      if (!state.dragMoved && Math.hypot(e.clientX - state.startX, e.clientY - state.startY) > 3) {
        state.dragMoved = true;
        hideTileLabel();
      }

      state.turn += dx * 0.32;
      state.tilt = clamp(state.tilt - dy * 0.22, -52, 52);
      const instantSwing = (dx * 0.32 * 1000) / moveDt;
      state.swing = state.swing * 0.45 + instantSwing * 0.55;

      state.lastX = e.clientX;
      state.lastY = e.clientY;
      state.lastMoveTime = now;
    };

    const endDrag = (e: PointerEvent) => {
      if (!state.isDragging || e.pointerId !== state.activePointerId) return;
      state.isDragging = false;
      state.dragMoved = false;
      state.activePointerId = null;
      state.swing = clamp(state.swing, -900, 900);
      stage.classList.remove('is-dragging');
      if (stage.hasPointerCapture(e.pointerId)) {
        stage.releasePointerCapture(e.pointerId);
      }
    };

    stage.addEventListener('pointerdown', onPointerDown);
    stage.addEventListener('pointermove', onPointerMove);
    stage.addEventListener('pointerup', endDrag);
    stage.addEventListener('pointercancel', endDrag);

    const tick = (_time: number, deltaTime: number) => {
      const dt = Math.min(deltaTime, 50) / 1000;

      if (!state.isDragging) {
        const targetSpeed = state.isHovered ? 0 : GLOBE_TEMPO;
        const rate = state.isHovered ? HOVER_DAMPING : COAST_DAMPING;
        const alpha = 1 - Math.exp(-rate * dt);
        state.swing += (targetSpeed - state.swing) * alpha;
        if (Math.abs(state.swing - targetSpeed) < 0.01) {
          state.swing = targetSpeed;
        }
        state.turn += state.swing * dt;
      }

      if (state.isInView) {
        applySphereFrame();
      }
    };

    gsap.ticker.add(tick);

    return () => {
      gsap.ticker.remove(tick);
      resizeObserver.disconnect();
      visibilityObserver.disconnect();
      stage.removeEventListener('pointerdown', onPointerDown);
      stage.removeEventListener('pointermove', onPointerMove);
      stage.removeEventListener('pointerup', endDrag);
      stage.removeEventListener('pointercancel', endDrag);
    };
  }, [applySphereFrame, hideTileLabel, isReducedMotion, updatePillPosition]);

  return (
    <section
      id="skills"
      ref={sectionRef}
      className="skills-screen"
      aria-labelledby="skills-title"
    >
      {/* Inline SVG filter for Chromium backdrop-filter liquid glass refraction */}
      <svg aria-hidden="true" style={{ position: 'absolute', width: 0, height: 0, pointerEvents: 'none' }}>
        <defs>
          <filter
            id="liquid-glass-filter"
            x="-15%"
            y="-15%"
            width="130%"
            height="130%"
            colorInterpolationFilters="sRGB"
          >
            <feTurbulence
              type="fractalNoise"
              baseFrequency="0.014 0.022"
              numOctaves={2}
              seed={7}
              result="noise"
            />
            <feGaussianBlur in="noise" stdDeviation={1.6} result="softNoise" />
            <feDisplacementMap
              in="SourceGraphic"
              in2="softNoise"
              scale={8}
              xChannelSelector="R"
              yChannelSelector="G"
            />
          </filter>
        </defs>
      </svg>

      <header className="skills-header" id="skills-header">
        <h2 className="skills-title" id="skills-title">
          {TITLE_WORDS.map((word, index) => (
            <span key={word + index}>
              <span className="skills-title-word">{word}</span>{' '}
            </span>
          ))}
          <span className="skills-title-word skills-title-accent">
            {SKILLS_COPY.titleAccent}
          </span>
        </h2>

        <p className="skills-subtitle">{SKILLS_COPY.subtitle}</p>
      </header>

      <div
        ref={stageRef}
        className={`orbit-stage${isReducedMotion ? ' is-static' : ''}`}
        id="orbit-stage"
        aria-label="Interactive 3D sphere of skills"
      >
        <div className="sphere-entrance" ref={entranceRef}>
          <div className="sphere-scale" ref={scaleRef} id="sphere-scale">
            <div
              className="sphere"
              ref={sphereRef}
              id="sphere"
              role="img"
              aria-label="Rotating sphere of skills"
            >
              {SKILL_ITEMS.map((item, idx) => (
                <div
                  key={item.alt}
                  ref={(el) => {
                    tileRefs.current[idx] = el;
                  }}
                  className="tile"
                  tabIndex={0}
                  role="button"
                  aria-label={item.alt}
                  style={{
                    left: `${-TILE_SIZE / 2}px`,
                    top: `${-TILE_SIZE / 2}px`,
                    transform: formatTileTransform(nodes[idx], GLOBE_RADIUS),
                  }}
                  onPointerEnter={(e) => {
                    if (e.pointerType !== 'touch') showTileLabel(idx, true);
                  }}
                  onPointerLeave={(e) => {
                    if (e.pointerType !== 'touch') hideTileLabel(idx, true);
                  }}
                  onFocus={() => showTileLabel(idx)}
                  onBlur={() => hideTileLabel(idx)}
                  onPointerDown={(e) => {
                    if (e.pointerType === 'touch') showTileLabel(idx);
                  }}
                >
                  <img
                    className={
                      item.className ? `orbit-icon ${item.className}` : 'orbit-icon'
                    }
                    src={item.src}
                    alt={item.alt}
                    loading="eager"
                    decoding="async"
                    draggable={false}
                  />
                </div>
              ))}
            </div>
          </div>
        </div>

        <div
          className="skill-pill"
          ref={pillRef}
          id="skill-pill"
          role="status"
          aria-live="polite"
        />
      </div>
    </section>
  );
};
