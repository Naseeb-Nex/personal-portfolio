import { useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { DrawSVGPlugin } from 'gsap/DrawSVGPlugin';
import { MotionPathPlugin } from 'gsap/MotionPathPlugin';
import { useGSAP } from '@gsap/react';
import { EXPERIENCE_ENTRIES, EXPERIENCE_HEADER } from '../model/experience';
import { TITLE_GLYPHS, TITLE_VIEWBOX } from '../model/titlePaths';
import {
  FAINT_GUIDE_Y,
  TIMELINE_PATH_D,
  TIMELINE_VIEWBOX,
  TRAIL_DOTS,
  applyStageScale,
  findPathProgressAtPoints,
  syncStageHeight,
} from '../lib/timeline';
import './Experience.css';

gsap.registerPlugin(ScrollTrigger, DrawSVGPlugin, MotionPathPlugin, useGSAP);

export const Experience = () => {
  const sectionRef = useRef<HTMLElement>(null);
  const svgColRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const section = sectionRef.current;
      const svgCol = svgColRef.current;
      if (!section || !svgCol) return;

      const cards = Array.from(section.querySelectorAll<HTMLElement>('.exp-card'));
      const titleGlyphs = Array.from(
        section.querySelectorAll<SVGPathElement>('.exp-title-glyph'),
      );
      const svgEl = section.querySelector<SVGSVGElement>('#exp-svg-stage');
      const theLineEl = section.querySelector<SVGPathElement>('.exp-the-line');

      const trailDotIds = ['trail-1', 'trail-2', 'trail-3', 'trail-4', 'trail-5'];
      const trailDots = trailDotIds
        .map((id) => section.querySelector<SVGCircleElement>(`#${id}`))
        .filter((el): el is SVGCircleElement => el !== null);

      let currentKy = 1;
      const syncAndScale = () => {
        const nextKy = syncStageHeight(svgCol, cards);
        const changed = Math.abs(nextKy - currentKy) > 0.002;
        currentKy = nextKy;
        applyStageScale(svgEl, currentKy);
        return changed;
      };

      syncAndScale();

      const mm = gsap.matchMedia();

      const buildAnimations = () => {
        const [p1, p2, p3] = findPathProgressAtPoints(
          theLineEl,
          EXPERIENCE_ENTRIES.map((e) => ({ cx: e.ballCx, cy: e.guideY * currentKy + 1 })),
        );

        mm.add(
          {
            isDesktop: '(min-width: 700px)',
            isMobile: '(max-width: 699px)',
            reduceMotion: '(prefers-reduced-motion: reduce)',
          },
          (context) => {
            const { reduceMotion } = context.conditions ?? {};

            if (reduceMotion) {
              gsap.set(titleGlyphs, {
                drawSVG: '0% 100%',
                fillOpacity: 1,
                strokeOpacity: 0,
              });
              gsap.set('.exp-the-line', { drawSVG: '0% 100%' });
              gsap.set('.exp-line01, .exp-line02, .exp-line03', {
                autoAlpha: 1,
                drawSVG: '0% 100%',
              });
              gsap.set('.exp-ball01', {
                autoAlpha: 1,
                motionPath: {
                  path: '.exp-the-line',
                  align: '.exp-the-line',
                  alignOrigin: [0.5, 0.5],
                  start: 1,
                  end: 1,
                },
              });
              gsap.set('.exp-ball02, .exp-ball03, .exp-ball04', {
                autoAlpha: 1,
                scale: 2,
                transformOrigin: 'center',
              });
              gsap.set('.exp-text01, .exp-text02, .exp-text03', {
                autoAlpha: 1,
              });
              gsap.set('.exp-present-glow-ring', {
                autoAlpha: 1,
                scale: 1.4,
                transformOrigin: 'center',
              });
              gsap.set('.exp-trail-group', { autoAlpha: 0 });
              gsap.set('.exp-card', {
                autoAlpha: 1,
                x: 0,
                clearProps: 'transform',
              });
              gsap.set('.exp-card-anim', { autoAlpha: 1, y: 0, clearProps: 'transform' });
              return () => {};
            }

            gsap.set(titleGlyphs, {
              drawSVG: '0% 0%',
              fillOpacity: 0,
              strokeOpacity: 1,
            });

            const titleTl = gsap.timeline({
              scrollTrigger: {
                trigger: '.exp-header',
                start: 'top 85%',
                endTrigger: '.exp-svg-stage',
                end: 'top center',
                scrub: true,
                invalidateOnRefresh: true,
              },
            });

            titleTl
              .to(titleGlyphs, {
                drawSVG: '0% 100%',
                duration: 0.35,
                stagger: 0.04,
                ease: 'power1.inOut',
              })
              .to(
                titleGlyphs,
                {
                  fillOpacity: 1,
                  duration: 0.25,
                  stagger: 0.015,
                  ease: 'power2.out',
                },
                '>-0.12',
              )
              .to(
                titleGlyphs,
                {
                  strokeOpacity: 0,
                  duration: 0.2,
                  stagger: 0.01,
                  ease: 'power2.out',
                },
                '<+0.05',
              );

            gsap.to('.exp-bg-layer', {
              yPercent: -10,
              ease: 'none',
              scrollTrigger: {
                trigger: section,
                start: 'top bottom',
                end: 'bottom top',
                scrub: true,
              },
            });

            gsap.set('.exp-card', {
              autoAlpha: 0,
              x: 32,
            });
            gsap.set('.exp-card-anim', { autoAlpha: 0, y: 10 });
            gsap.set('.exp-line01, .exp-line02, .exp-line03', {
              autoAlpha: 1,
              drawSVG: '0% 0%',
            });
            gsap.set('.exp-text01, .exp-text02, .exp-text03', {
              autoAlpha: 0,
            });
            gsap.set('.exp-promo-pulse-ring, .exp-present-glow-ring', {
              autoAlpha: 0,
              scale: 1,
              transformOrigin: 'center',
            });

            const trailTweens = trailDots.map((dot) =>
              gsap.to(dot, {
                motionPath: {
                  path: '.exp-the-line',
                  align: '.exp-the-line',
                  alignOrigin: [0.5, 0.5],
                },
                ease: 'none',
                duration: 1,
                paused: true,
              }),
            );

            const pulses = gsap
              .timeline()
              // Node 1: FIA Global Technology — AI Engineer
              .to(
                '.exp-ball02',
                {
                  duration: 0.05,
                  autoAlpha: 1,
                  scale: 2,
                  transformOrigin: 'center',
                  ease: 'elastic(2.5, 1)',
                },
                p1,
              )
              .to('.exp-text01', { duration: 0.03, autoAlpha: 1, ease: 'power2.out' }, p1)
              .to(
                '.exp-line01',
                { drawSVG: '0% 100%', duration: 0.04, ease: 'power2.out' },
                p1,
              )
              .to(
                '.exp-card--1',
                {
                  duration: 0.06,
                  autoAlpha: 1,
                  x: 0,
                  ease: 'power3.out',
                  clearProps: 'transform',
                },
                p1,
              )
              .to(
                '.exp-card--1 .exp-card-anim',
                {
                  duration: 0.04,
                  autoAlpha: 1,
                  y: 0,
                  stagger: 0.01,
                  ease: 'power2.out',
                  clearProps: 'transform',
                },
                p1 + 0.015,
              )
              // Node 2: Smart Analytica — AI Engineer
              .to(
                '.exp-ball03',
                {
                  duration: 0.05,
                  autoAlpha: 1,
                  scale: 2,
                  transformOrigin: 'center',
                  ease: 'elastic(2.5, 1)',
                },
                p2,
              )
              .to('.exp-text02', { duration: 0.03, autoAlpha: 1, ease: 'power2.out' }, p2)
              .to(
                '.exp-line02',
                { drawSVG: '0% 100%', duration: 0.04, ease: 'power2.out' },
                p2,
              )
              .to(
                '.exp-card--2',
                {
                  duration: 0.06,
                  autoAlpha: 1,
                  x: 0,
                  ease: 'power3.out',
                  clearProps: 'transform',
                },
                p2,
              )
              .to(
                '.exp-card--2 .exp-card-anim',
                {
                  duration: 0.04,
                  autoAlpha: 1,
                  y: 0,
                  stagger: 0.01,
                  ease: 'power2.out',
                  clearProps: 'transform',
                },
                p2 + 0.015,
              )
              // Node 3: Smart Analytica — AI Engineer II (Promotion, Present)
              .to(
                '.exp-ball04',
                {
                  duration: 0.05,
                  autoAlpha: 1,
                  scale: 2,
                  transformOrigin: 'center',
                  ease: 'elastic(2.5, 1)',
                },
                p3,
              )
              .to('.exp-text03', { duration: 0.03, autoAlpha: 1, ease: 'power2.out' }, p3)
              .to(
                '.exp-line03',
                { drawSVG: '0% 100%', duration: 0.04, ease: 'power2.out' },
                p3,
              )
              .fromTo(
                '.exp-promo-pulse-ring',
                { scale: 1, autoAlpha: 0.85, transformOrigin: 'center' },
                {
                  scale: 2.8,
                  autoAlpha: 0,
                  duration: 0.08,
                  transformOrigin: 'center',
                  ease: 'power2.out',
                  immediateRender: false,
                },
                p3,
              )
              .to(
                '.exp-present-glow-ring',
                {
                  duration: 0.06,
                  autoAlpha: 1,
                  scale: 1.4,
                  transformOrigin: 'center',
                  ease: 'power2.out',
                },
                p3,
              )
              .to(
                '.exp-card--3',
                {
                  duration: 0.06,
                  autoAlpha: 1,
                  x: 0,
                  ease: 'power3.out',
                  clearProps: 'transform',
                },
                p3,
              )
              .to(
                '.exp-card--3 .exp-card-anim',
                {
                  duration: 0.04,
                  autoAlpha: 1,
                  y: 0,
                  stagger: 0.01,
                  ease: 'power2.out',
                  clearProps: 'transform',
                },
                p3 + 0.015,
              );

            const main = gsap
              .timeline({
                defaults: { duration: 1, ease: 'none' },
                scrollTrigger: {
                  trigger: '.exp-svg-stage',
                  scrub: true,
                  start: 'top center',
                  end: 'bottom center',
                  invalidateOnRefresh: true,
                },
                onUpdate: () => {
                  const p = main.progress();
                  gsap.set('.exp-trail-group', { autoAlpha: p > 0.008 ? 1 : 0 });
                  trailTweens.forEach((tw, i) => {
                    tw.progress(Math.max(0, p - (i + 1) * 0.012));
                  });
                },
              })
              .to('.exp-ball01', { duration: 0.01, autoAlpha: 1 })
              .from('.exp-the-line', { drawSVG: 0 }, 0)
              .to(
                '.exp-ball01',
                {
                  motionPath: {
                    path: '.exp-the-line',
                    align: '.exp-the-line',
                    alignOrigin: [0.5, 0.5],
                  },
                },
                0,
              )
              .add(pulses, 0);

            return () => {
              trailTweens.forEach((tw) => tw.kill());
            };
          },
        );
      };

      const handleRefreshInit = () => {
        if (syncAndScale()) {
          mm.revert();
          buildAnimations();
        }
      };

      buildAnimations();
      ScrollTrigger.addEventListener('refreshInit', handleRefreshInit);

      let disposed = false;
      const refreshAfterFonts = () => {
        if (disposed) return;
        handleRefreshInit();
        ScrollTrigger.refresh();
      };

      if (document.fonts?.ready) {
        document.fonts.ready.then(refreshAfterFonts);
      }

      ScrollTrigger.sort();
      ScrollTrigger.refresh();

      return () => {
        disposed = true;
        ScrollTrigger.removeEventListener('refreshInit', handleRefreshInit);
        mm.revert();
      };
    },
    { scope: sectionRef },
  );

  return (
    <section
      id="experience"
      className="exp-section"
      aria-labelledby="experience-heading"
      ref={sectionRef}
    >
      <div className="exp-bg-layer" aria-hidden="true">
        <div className="exp-bg-dotgrid" />
        <div className="exp-bg-stars" />
      </div>

      <header className="exp-header">
        <h2
          id="experience-heading"
          className="exp-section-title"
          aria-label={EXPERIENCE_HEADER.title}
        >
          <span className="exp-sr-only">{EXPERIENCE_HEADER.title}</span>
          <svg
            className="exp-title-svg"
            viewBox={TITLE_VIEWBOX}
            role="presentation"
            aria-hidden="true"
            focusable="false"
          >
            <defs>
              <linearGradient
                id="exp-title-gradient"
                gradientUnits="userSpaceOnUse"
                x1="0"
                y1="0"
                x2="434"
                y2="0"
              >
                <stop offset="0%" stopColor="var(--spectrum-stop-1, #FFE5F1)" />
                <stop offset="50%" stopColor="var(--spectrum-stop-2, #F042FF)" />
                <stop offset="100%" stopColor="var(--spectrum-stop-3, #7226FF)" />
              </linearGradient>
            </defs>
            {TITLE_GLYPHS.map((glyph) => (
              <path
                key={glyph.id}
                id={glyph.id}
                className="exp-title-glyph"
                d={glyph.d}
              />
            ))}
          </svg>
        </h2>
      </header>

      <div className="exp-stage">
        <div className="exp-svg-column" ref={svgColRef}>
          <svg
            id="exp-svg-stage"
            className="exp-svg-stage"
            xmlns="http://www.w3.org/2000/svg"
            viewBox={TIMELINE_VIEWBOX}
            preserveAspectRatio="xMidYMid meet"
          >
            <defs>
              <linearGradient
                id="exp-spectrum-gradient"
                gradientUnits="userSpaceOnUse"
                x1="0"
                y1="0"
                x2="0"
                y2="1200"
              >
                <stop offset="0%" stopColor="var(--spectrum-stop-1, #FFE5F1)" />
                <stop offset="50%" stopColor="var(--spectrum-stop-2, #F042FF)" />
                <stop offset="100%" stopColor="var(--spectrum-stop-3, #7226FF)" />
              </linearGradient>

              <filter id="exp-glow-soft" x="-150%" y="-150%" width="400%" height="400%">
                <feGaussianBlur stdDeviation="6" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>

            {EXPERIENCE_ENTRIES.map((entry) => (
              <path
                key={`guide-${entry.id}`}
                className="exp-guide-track"
                d={`M 10 ${entry.guideY} 600 ${entry.guideY}`}
              />
            ))}

            {FAINT_GUIDE_Y.map((y, idx) => (
              <path
                key={`faint-${y}`}
                className={`exp-line0${idx + 4} exp-line-faint`}
                d={`M 10 ${y} 600 ${y}`}
              />
            ))}

            {EXPERIENCE_ENTRIES.map((entry) => (
              <path
                key={`line-${entry.id}`}
                className={`exp-line0${entry.nodeNumber} exp-line`}
                d={`M ${entry.connectorStartX} ${entry.guideY} 600 ${entry.guideY}`}
              />
            ))}

            {EXPERIENCE_ENTRIES.map((entry) => (
              <text
                key={`text-${entry.id}`}
                className={`exp-text0${entry.nodeNumber} exp-stage-label${
                  entry.isPromotion ? ' exp-stage-label--promo' : ''
                }`}
                x="30"
                y={entry.labelY}
              >
                {entry.svgLabel}
              </text>
            ))}

            <path
              className="exp-the-line"
              d={TIMELINE_PATH_D}
              fill="none"
              stroke="url(#exp-spectrum-gradient)"
              strokeWidth="10px"
              strokeLinecap="round"
            />

            <g className="exp-trail-group" aria-hidden="true">
              {TRAIL_DOTS.map((dot) => (
                <circle
                  key={dot.id}
                  className="exp-trail-dot"
                  id={dot.id}
                  r={dot.r}
                  cx="-360"
                  cy="-200"
                />
              ))}
            </g>

            <circle className="exp-promo-pulse-ring" cx="203" cy="601" r="20" />
            <circle className="exp-present-glow-ring" cx="203" cy="601" r="34" />

            <circle
              className="exp-ball exp-ball01"
              r="20"
              cx="-360"
              cy="-200"
              filter="url(#exp-glow-soft)"
            />
            {EXPERIENCE_ENTRIES.map((entry) => (
              <circle
                key={`ball-${entry.id}`}
                className={`exp-ball exp-ball0${entry.nodeNumber + 1}${
                  entry.isPromotion ? ' exp-ball--promo' : ''
                }${entry.isPresent ? ' exp-ball--present' : ''}`}
                r="20"
                cx={entry.ballCx}
                cy={entry.ballCy}
                filter="url(#exp-glow-soft)"
              />
            ))}
          </svg>
        </div>

        <div className="exp-cards-column">
          {EXPERIENCE_ENTRIES.map((entry) => (
            <article
              key={entry.id}
              className={`exp-card exp-card--${entry.nodeNumber}${
                entry.isPromotion ? ' exp-card--promo' : ''
              }${entry.isPresent ? ' exp-card--present' : ''}`}
              data-card={entry.nodeNumber}
            >
              <div className="exp-card-meta exp-card-anim">
                <span className="exp-card-period">{entry.period}</span>
                {entry.isPresent ? (
                  <span className="exp-present-pill">
                    <span className="exp-present-dot" aria-hidden="true" />
                    <span className="exp-present-text">Present</span>
                  </span>
                ) : null}
                <span className="exp-card-location">{entry.location}</span>
              </div>
              <h3 className="exp-card-company exp-card-anim">{entry.company}</h3>
              <p className="exp-card-role exp-card-anim">{entry.role}</p>
              <p className="exp-card-desc exp-card-anim">{entry.description}</p>
              <div className="exp-card-chips exp-card-anim">
                {entry.chips.map((chip) => (
                  <span
                    key={chip.label}
                    className={`exp-stat-chip${chip.accent ? ' exp-stat-chip--accent' : ''}`}
                  >
                    {chip.label}
                  </span>
                ))}
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
};
