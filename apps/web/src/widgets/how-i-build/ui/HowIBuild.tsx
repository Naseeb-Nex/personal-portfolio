import { Fragment, useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import {
  CARD_DEAL_SETTINGS,
  HOW_I_BUILD_HERO,
  HOW_I_BUILD_ITEMS,
  type HowIBuildItem,
} from '../model/howIBuild';
import { applyLiquidGlass } from '../lib/liquidGlass';
import { createFluidShader } from '../lib/fluidShader';
import './HowIBuild.css';

gsap.registerPlugin(ScrollTrigger);

function renderWords(text: string) {
  const words = text.split(' ');
  return words.map((word, idx) => (
    <Fragment key={idx}>
      <span className="word">{word}</span>
      {idx < words.length - 1 ? ' ' : null}
    </Fragment>
  ));
}

const TILT_MAX = 12;
const SPRING_MOUSE = { stiffness: 200, damping: 15, mass: 0.3 };
const SEG = 24;
const HALF = SEG / 2;

const clamp = (v: number, a = 0, b = 1): number => Math.min(b, Math.max(a, v));
const smooth = (t: number): number => t * t * (3 - 2 * t);

interface SpringAxis {
  v: number;
  vel: number;
}

interface TiltState {
  landed: boolean;
  hovered: boolean;
  tx: number;
  ty: number;
  rx: SpringAxis;
  ry: SpringAxis;
  gx: number;
  gy: number;
}

function stepSpring(s: SpringAxis, target: number, dt: number): void {
  let rem = dt;
  while (rem > 0) {
    const h = Math.min(rem, 1 / 120);
    const accel =
      (SPRING_MOUSE.stiffness * (target - s.v) - SPRING_MOUSE.damping * s.vel) /
      SPRING_MOUSE.mass;
    s.vel += accel * h;
    s.v += s.vel * h;
    rem -= h;
  }
}

function createFaceContent(item: HowIBuildItem): HTMLDivElement {
  const face = document.createElement('div');
  face.className = 'deal-card-face';

  const inner = document.createElement('div');
  inner.className = 'deal-card-inner';

  const title = document.createElement('span');
  title.className = 'deal-card-title';
  title.textContent = item.title;

  const line = document.createElement('span');
  line.className = 'deal-card-line';
  line.textContent = item.line;

  inner.appendChild(title);
  inner.appendChild(line);
  face.appendChild(inner);
  return face;
}

function createFace(item: HowIBuildItem): DocumentFragment {
  const frag = document.createDocumentFragment();

  const plain = document.createElement('div');
  plain.className = 'face-layer';
  plain.appendChild(createFaceContent(item));

  const tinted = document.createElement('div');
  tinted.className = 'face-layer face-tinted';
  tinted.appendChild(createFaceContent(item));

  const shFlat = document.createElement('span');
  shFlat.className = 'face-shade face-shade--flat';

  const shRight = document.createElement('span');
  shRight.className = 'face-shade face-shade--right';

  const shLeft = document.createElement('span');
  shLeft.className = 'face-shade face-shade--left';

  frag.appendChild(plain);
  frag.appendChild(tinted);
  frag.appendChild(shFlat);
  frag.appendChild(shRight);
  frag.appendChild(shLeft);
  return frag;
}

function createStrip(item: HowIBuildItem, side: 1 | -1, k: number): HTMLDivElement {
  const a = side > 0 ? 0.5 + k / SEG : 0.5 - (k + 1) / SEG;
  const b = 1 - a - 1 / SEG;
  const pct = (v: number) => `calc(${(v * 100).toFixed(3)}% - 1px)`;
  const turn =
    side > 0
      ? `rotateY(calc(var(--r) * ${k === 0 ? 0.5 : 1}deg))`
      : `rotateY(calc(var(--l) * ${k === 0 ? -0.5 : -1}deg))`;

  const strip = document.createElement('div');
  strip.className = 'deal-strip';
  strip.style.width = k === 0 ? `${100 / SEG}%` : '100%';
  if (side > 0) {
    strip.style.left = k === 0 ? '50%' : '100%';
    strip.style.transformOrigin = '0 50%';
  } else {
    strip.style.right = k === 0 ? '50%' : '100%';
    strip.style.transformOrigin = '100% 50%';
  }
  strip.style.transform = turn;

  const slice = document.createElement('div');
  slice.className = 'deal-strip-slice';
  slice.style.left = `${(-a * SEG * 100).toFixed(3)}%`;
  slice.style.width = `${SEG * 100}%`;
  slice.style.clipPath = `inset(0 ${pct(b)} 0 ${pct(a)})`;
  slice.appendChild(createFace(item));
  strip.appendChild(slice);

  if (k + 1 < HALF) {
    const nextWrap = document.createElement('div');
    nextWrap.className = 'deal-strip-next';
    nextWrap.appendChild(createStrip(item, side, k + 1));
    strip.appendChild(nextWrap);
  }

  return strip;
}

export const HowIBuild = () => {
  const secRef = useRef<HTMLElement>(null);
  const paneRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const sec = secRef.current;
    const pane = paneRef.current;
    const canvas = canvasRef.current;
    const stage = stageRef.current;
    if (!sec || !pane || !canvas || !stage) return;

    pane.style.setProperty('--tint', CARD_DEAL_SETTINGS.tint);
    pane.style.setProperty('--tint-ink', CARD_DEAL_SETTINGS.tintInk);
    pane.style.setProperty('--radius', `${CARD_DEAL_SETTINGS.radius}px`);

    stage.replaceChildren();
    const glassBoxes: HTMLDivElement[] = [];

    const els = HOW_I_BUILD_ITEMS.map((item) => {
      const card = document.createElement('div');
      card.className = 'deal-card';
      card.setAttribute('data-card', '');

      const strips = document.createElement('div');
      strips.className = 'deal-strips';
      strips.setAttribute('data-strips', '');
      strips.appendChild(createStrip(item, 1, 0));
      strips.appendChild(createStrip(item, -1, 0));

      const flat = document.createElement('div');
      flat.className = 'deal-flat';
      flat.setAttribute('data-flat', '');
      flat.style.visibility = 'hidden';

      const overlayBg = document.createElement('div');
      overlayBg.className = 'lg-overlay-bg';

      const filterLayer = document.createElement('div');
      filterLayer.className = 'lg-filter-layer';
      const glassBox = document.createElement('div');
      glassBox.className = 'glass-box';
      glassBox.setAttribute('data-glass', '');
      filterLayer.appendChild(glassBox);
      glassBoxes.push(glassBox);

      const content = document.createElement('div');
      content.className = 'lg-content';
      content.appendChild(createFace(item));

      const glare = document.createElement('div');
      glare.className = 'tilt-glare';
      glare.setAttribute('aria-hidden', 'true');

      const cardDot = document.createElement('div');
      cardDot.className = 'card-cursor-dot';
      cardDot.setAttribute('aria-hidden', 'true');

      const invertContent = document.createElement('div');
      invertContent.className = 'lg-content--invert';
      invertContent.setAttribute('aria-hidden', 'true');
      invertContent.appendChild(createFaceContent(item));

      flat.appendChild(overlayBg);
      flat.appendChild(filterLayer);
      flat.appendChild(content);
      flat.appendChild(glare);
      flat.appendChild(cardDot);
      flat.appendChild(invertContent);

      card.appendChild(strips);
      card.appendChild(flat);
      stage.appendChild(card);
      return card;
    });

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const hoverMq = window.matchMedia('(hover: hover) and (pointer: fine)');
    let canHover = hoverMq.matches;
    const onHoverMqChange = (e: MediaQueryListEvent) => {
      canHover = e.matches;
    };
    hoverMq.addEventListener?.('change', onHoverMqChange);

    const tiltState: TiltState[] = els.map(() => ({
      landed: false,
      hovered: false,
      tx: 0,
      ty: 0,
      rx: { v: 0, vel: 0 },
      ry: { v: 0, vel: 0 },
      gx: 50,
      gy: 50,
    }));

    const n = els.length;
    let raf = 0;
    let then = performance.now();
    let P = -1;
    let W = 0;
    let H = 0;
    let size = { w: 0, h: 0 };
    let grid: Array<{ x: number; y: number }> = [];
    let overflow = 0;
    let side: number[] = [];
    let running = false;
    let visible = true;

    const fluidShader = createFluidShader(canvas, pane, reduced);

    const wake = () => {
      if (running || !visible) return;
      running = true;
      then = performance.now();
      raf = requestAnimationFrame(frame);
    };

    const cardCleanups: Array<() => void> = [];
    els.forEach((el, i) => {
      const st = tiltState[i];
      const flatEl = el.children[1] as HTMLElement;

      const onPointerMove = (e: PointerEvent) => {
        if (!st.landed || reduced || !canHover) return;
        const rect = el.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        const lx = clamp(e.clientX - rect.left, 0, rect.width);
        const ly = clamp(e.clientY - rect.top, 0, rect.height);
        const px = lx / rect.width;
        const py = ly / rect.height;
        st.tx = (0.5 - py) * TILT_MAX;
        st.ty = (px - 0.5) * TILT_MAX;
        st.gx = px * 100;
        st.gy = py * 100;
        flatEl.style.setProperty('--gx', `${st.gx.toFixed(1)}%`);
        flatEl.style.setProperty('--gy', `${st.gy.toFixed(1)}%`);
        flatEl.style.setProperty('--cx', `${lx.toFixed(1)}px`);
        flatEl.style.setProperty('--cy', `${ly.toFixed(1)}px`);
        if (!st.hovered) {
          st.hovered = true;
          el.classList.add('is-hovered');
        }
        pane.classList.add('over-card');
        wake();
      };

      const onPointerLeave = () => {
        st.tx = 0;
        st.ty = 0;
        if (st.hovered) {
          st.hovered = false;
          el.classList.remove('is-hovered');
        }
        pane.classList.remove('over-card');
        wake();
      };

      el.addEventListener('pointermove', onPointerMove);
      el.addEventListener('pointerleave', onPointerLeave);
      cardCleanups.push(() => {
        el.removeEventListener('pointermove', onPointerMove);
        el.removeEventListener('pointerleave', onPointerLeave);
      });
    });

    const onPanePointerMove = (e: PointerEvent) => {
      if (!canHover) return;
      const b = pane.getBoundingClientRect();
      const sx = e.clientX - b.left;
      const sy = e.clientY - b.top;
      pane.style.setProperty('--sx', `${sx.toFixed(1)}px`);
      pane.style.setProperty('--sy', `${sy.toFixed(1)}px`);
      pane.classList.add('has-pointer');
    };

    const onPanePointerLeave = () => {
      pane.classList.remove('has-pointer', 'over-card');
      tiltState.forEach((st, idx) => {
        st.tx = 0;
        st.ty = 0;
        if (st.hovered) {
          st.hovered = false;
          els[idx].classList.remove('is-hovered');
        }
      });
      wake();
    };

    pane.addEventListener('pointermove', onPanePointerMove);
    pane.addEventListener('pointerleave', onPanePointerLeave);

    const layout = () => {
      W = pane.clientWidth;
      H = pane.clientHeight;
      const { columns, aspect, radius, length, headroom, footroom } =
        CARD_DEAL_SETTINGS;
      const phone = W < 640;
      const tablet = !phone && W <= 1024;
      const cols = phone ? 1 : tablet ? Math.min(2, n) : Math.min(columns, n);
      const rows = Math.ceil(n / cols);
      const gap = phone
        ? W <= 480
          ? 12
          : 16
        : tablet
          ? 18
          : Math.min(28, Math.max(16, W * 0.015));
      const hr = phone || tablet ? 0.14 : headroom;
      const fr = phone || tablet ? 0.1 : footroom;
      const availW = phone
        ? Math.min(W - (W <= 480 ? 32 : 48), 520)
        : tablet
          ? Math.min(W * 0.9, 920)
          : Math.min(W * 0.88, 1380);
      const availH = H * (1 - hr - fr);
      const cardAspect = phone && W <= 480 ? 0.66 : aspect;
      const w = phone
        ? availW
        : Math.min(
            (availW - gap * (cols - 1)) / cols,
            (availH - gap * (rows - 1)) / rows / cardAspect,
          );

      size = { w, h: w * cardAspect };
      const cardRadius = phone ? 20 : W >= 1600 ? 28 : radius;
      pane.style.setProperty('--radius', `${cardRadius}px`);

      const totalW = cols * w + (cols - 1) * gap;
      const totalH = rows * size.h + (rows - 1) * gap;
      overflow = Math.max(0, totalH - availH);
      const top = H * hr + Math.max(0, (availH - totalH) / 2) - H / 2;

      side = els.map((_, i) =>
        cols === 1 ? (i % 2 ? 1 : -1) : i % cols < cols / 2 ? -1 : 1,
      );
      grid = els.map((_, i) => {
        const r = Math.floor(i / cols);
        const c = i % cols;
        return {
          x: -totalW / 2 + c * (w + gap) + w / 2,
          y: top + r * (size.h + gap) + size.h / 2,
        };
      });

      els.forEach((el, idx) => {
        el.style.width = `${w}px`;
        el.style.height = `${size.h}px`;
        el.style.margin = `${-size.h / 2}px 0 0 ${-w / 2}px`;
        applyLiquidGlass(glassBoxes[idx], w, size.h, cardRadius);
      });
      pane.style.perspective = `${Math.max(900, W * 1.1)}px`;
      sec.style.height = `calc(${length} * 100svh + ${Math.round(overflow * 1.6)}px)`;
    };

    function frame(now: number): void {
      const dt = Math.min(0.05, (now - then) / 1000);
      then = now;
      const { curl } = CARD_DEAL_SETTINGS;

      const rect = sec!.getBoundingClientRect();

      const target = reduced
        ? 1
        : clamp(-rect.top / Math.max(1, rect.height - H));
      P = P < 0 ? target : P + (target - P) * (1 - Math.exp(-dt * 10));
      if (Math.abs(target - P) < 0.0005) P = target;
      pane!.style.setProperty('--p', P.toFixed(4));

      const START = 0.2;
      const FLIGHT = n > 1 ? (0.8 - START) / (1 + (n - 1) * 0.32) : 0.76;
      const STEP = FLIGHT * 0.32;
      const pt = clamp(
        (P - (START + FLIGHT * 0.8)) / (0.95 - (START + FLIGHT * 0.8)),
      );
      const pan = overflow * smooth(pt);
      pane!.style.setProperty('--pan', pan.toFixed(1));

      let landed = 0;
      let allFlat = true;
      els.forEach((el, i) => {
        const g = { x: grid[i].x, y: grid[i].y - pan };
        const s = side[i];
        const run = reduced ? 9 : (P - START - i * STEP) / FLIGHT;
        const t = clamp(run);
        const e = 1 - Math.pow(1 - t, 1.45);
        const u = 1 - e;
        const from = {
          x: g.x + s * W * 0.2,
          y: H / 2 + size.h * 0.75 + H * 0.08,
        };
        const via = { x: g.x + s * W * 0.03, y: g.y + H * 0.3 };
        const x = u * u * from.x + 2 * u * e * via.x + e * e * g.x;
        const y = u * u * from.y + 2 * u * e * via.y + e * e * g.y;
        const z = Math.sin(Math.PI * t) * 140;

        const v = Math.pow(1 - t, 1.5);
        const rx = 28 * v;
        const ry = -s * 62 * Math.pow(v, 1.3);
        const rz = -s * 58 * Math.pow(v, 1.2);
        el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, ${z.toFixed(1)}px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) rotateZ(${rz.toFixed(2)}deg)`;
        el.style.visibility = t <= 0 ? 'hidden' : 'visible';

        const bend = reduced ? 0 : curl * Math.pow(1 - t, 1.2);
        const inner = bend / HALF;
        const outer = (bend * 0.08) / HALF;
        const flat = bend < 0.25;
        if (!flat) allFlat = false;
        (el.children[0] as HTMLElement).style.visibility = flat
          ? 'hidden'
          : 'visible';
        (el.children[1] as HTMLElement).style.visibility = flat
          ? 'visible'
          : 'hidden';
        el.style.setProperty('--r', (s < 0 ? inner : outer).toFixed(3));
        el.style.setProperty('--l', (s < 0 ? outer : inner).toFixed(3));

        const face =
          Math.cos((ry * Math.PI) / 180) * Math.cos((rx * Math.PI) / 180);
        el.style.setProperty('--sh', (0.35 * (1 - face * face)).toFixed(3));
        const edge = Math.min(0.32, bend / 320).toFixed(3);
        el.style.setProperty('--edge-r', s < 0 ? edge : '0');
        el.style.setProperty('--edge-l', s < 0 ? '0' : edge);

        el.style.setProperty(
          '--fill',
          (reduced
            ? 0
            : smooth(clamp(t / 0.55)) * (1 - smooth(clamp((run - 0.95) / 0.4)))
          ).toFixed(3),
        );

        const isLanded = t >= 0.99 && flat;
        const st = tiltState[i];
        if (isLanded !== st.landed) {
          st.landed = isLanded;
          el.classList.toggle('is-landed', isLanded);
          if (!isLanded) {
            st.tx = 0;
            st.ty = 0;
            st.hovered = false;
            el.classList.remove('is-hovered');
          }
        }

        const flatEl = el.children[1] as HTMLElement;
        if (st.landed && !reduced && canHover) {
          stepSpring(st.rx, st.tx, dt);
          stepSpring(st.ry, st.ty, dt);
          flatEl.style.transform = `perspective(1000px) rotateX(${st.rx.v.toFixed(2)}deg) rotateY(${st.ry.v.toFixed(2)}deg)`;
        } else if (
          st.rx.v !== 0 ||
          st.ry.v !== 0 ||
          st.rx.vel !== 0 ||
          st.ry.vel !== 0
        ) {
          st.rx.v = 0;
          st.rx.vel = 0;
          st.ry.v = 0;
          st.ry.vel = 0;
          flatEl.style.transform = '';
        }

        if (reduced) {
          el.style.setProperty('--sheen', '36%');
          el.style.setProperty('--rim-x', '0.25');
          el.style.setProperty('--rim-y', '0.2');
        } else {
          const tiltX = st.landed ? st.ry.v / TILT_MAX : -ry / 62;
          const tiltY = st.landed ? -st.rx.v / TILT_MAX : rx / 28;
          const sheenPos = clamp(
            0.14 + P * 0.72 + tiltX * 0.35 + ((i % 3) - 1) * 0.08,
            -0.15,
            1.15,
          );
          el.style.setProperty('--sheen', `${(sheenPos * 100).toFixed(1)}%`);
          el.style.setProperty(
            '--rim-x',
            clamp(0.32 + tiltX * 0.45, 0, 1).toFixed(3),
          );
          el.style.setProperty(
            '--rim-y',
            clamp(0.24 + tiltY * 0.45, 0, 1).toFixed(3),
          );
        }

        landed += smooth(clamp((t - 0.6) / 0.4)) / n;
      });
      stage!.classList.toggle('is-all-flat', allFlat);
      pane!.style.setProperty('--form', landed.toFixed(3));

      const tilting = tiltState.some(
        (st) =>
          Math.abs(st.tx - st.rx.v) > 0.01 ||
          Math.abs(st.ty - st.ry.v) > 0.01 ||
          Math.abs(st.rx.vel) > 0.01 ||
          Math.abs(st.ry.vel) > 0.01,
      );

      const moving = Math.abs(target - P) > 1e-4 || tilting;
      if (visible && moving) {
        raf = requestAnimationFrame(frame);
      } else {
        running = false;
      }
    }

    const io = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting;
        fluidShader?.setVisible(visible);
        wake();
        fluidShader?.wakeBg();
      },
      { rootMargin: '100px' },
    );
    io.observe(sec);
    window.addEventListener('scroll', wake, { passive: true });

    layout();
    fluidShader?.resize();
    fluidShader?.wakeBg();
    const ro = new ResizeObserver(() => {
      layout();
      fluidShader?.resize();
      wake();
    });
    ro.observe(pane);

    wake();

    return () => {
      if (raf) cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      window.removeEventListener('scroll', wake);
      pane.removeEventListener('pointermove', onPanePointerMove);
      pane.removeEventListener('pointerleave', onPanePointerLeave);
      hoverMq.removeEventListener?.('change', onHoverMqChange);
      cardCleanups.forEach((fn) => fn());
      fluidShader?.destroy();
      stage.replaceChildren();
    };
  }, []);

  useGSAP(
    () => {
      const sec = secRef.current;
      if (!sec) return;
      const baseWords = sec.querySelectorAll<HTMLElement>(
        '.hero-wrap:not(.hero-wrap--invert) .word',
      );
      const invertWords = sec.querySelectorAll<HTMLElement>(
        '.hero-wrap--invert .word',
      );
      if (!baseWords.length) return;

      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        gsap.set([baseWords, invertWords], { opacity: 1 });
        return;
      }

      const scrollTrigger = {
        trigger: sec,
        start: 'top 20%',
        end: 'top -35%',
        scrub: 0.25,
        invalidateOnRefresh: true,
      };

      gsap.fromTo(
        baseWords,
        { opacity: 0 },
        { opacity: 1, stagger: 0.05, ease: 'none', scrollTrigger },
      );
      gsap.fromTo(
        invertWords,
        { opacity: 0 },
        { opacity: 1, stagger: 0.05, ease: 'none', scrollTrigger },
      );
    },
    { scope: secRef },
  );

  return (
    <section
      ref={secRef}
      id="how-i-build"
      className="card-deal-section"
      aria-label="How I build"
    >
      <div ref={paneRef} className="card-deal-panel">
        <canvas ref={canvasRef} className="fluid-bg-canvas" aria-hidden="true" />
        <div className="night-fade" aria-hidden="true" />
        <div className="section-cursor-dot" aria-hidden="true" />

        <div className="hero-wrap">
          <div className="hero-rise">
            <h2 className="hero-title">
              <span className="hero-line">{renderWords(HOW_I_BUILD_HERO.primary)}</span>
              <span className="hero-line hero-line--muted">
                {renderWords(HOW_I_BUILD_HERO.muted)}
              </span>
            </h2>
          </div>
        </div>

        <div className="hero-wrap hero-wrap--invert" aria-hidden="true">
          <div className="hero-rise">
            <h2 className="hero-title">
              <span className="hero-line">{renderWords(HOW_I_BUILD_HERO.primary)}</span>
              <span className="hero-line hero-line--muted">
                {renderWords(HOW_I_BUILD_HERO.muted)}
              </span>
            </h2>
          </div>
        </div>

        <div ref={stageRef} className="deal-stage" aria-hidden="true" />
        <ul className="sr-only">
          {HOW_I_BUILD_ITEMS.map((item) => (
            <li key={item.tag}>
              {item.title}: {item.line}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
};
