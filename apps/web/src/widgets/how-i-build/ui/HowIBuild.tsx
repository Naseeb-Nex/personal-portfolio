import { useCallback, useRef, useState } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  HOW_I_BUILD_CARDS,
  HOW_I_BUILD_COPY,
} from '../model/howIBuild';
import {
  computeCardPose,
  computeStageState,
  progressForRow,
} from '../lib/choreography';
import './HowIBuild.css';

gsap.registerPlugin(ScrollTrigger, useGSAP);

export const HowIBuild = () => {
  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const introRef = useRef<HTMLDivElement>(null);
  const gridCopyRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const marqueeRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<(HTMLElement | null)[]>([]);
  const triggerRef = useRef<ScrollTrigger | null>(null);
  const [activeRow, setActiveRow] = useState(0);

  const applyProgress = useCallback((p: number) => {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const total = HOW_I_BUILD_CARDS.length;
    const state = computeStageState(p, total);

    cardRefs.current.forEach((card, i) => {
      if (!card) return;
      const pose = computeCardPose(i, total, p, vw, vh);
      card.style.transform = `translate3d(${pose.x.toFixed(1)}px, ${pose.y.toFixed(1)}px, ${pose.z.toFixed(1)}px) rotateX(${pose.rx.toFixed(2)}deg) rotateY(${pose.ry.toFixed(2)}deg) rotateZ(${pose.rz.toFixed(2)}deg) scale(${pose.scale.toFixed(3)})`;
      card.style.opacity = pose.opacity.toFixed(3);
      card.style.filter = pose.blur > 0.05 ? `blur(${pose.blur.toFixed(2)}px)` : 'none';
      const isSpotlight = p >= 0.49 && p < 0.86 && i === state.activeRow;
      card.classList.toggle('is-active', isSpotlight);
      card.style.zIndex = isSpotlight ? '30' : String(10 + i);
    });

    if (stageRef.current) {
      stageRef.current.classList.toggle('is-grid-stage', p >= 0.34 && p < 0.5);
    }
    if (introRef.current) {
      introRef.current.style.opacity = state.introOpacity.toFixed(3);
      introRef.current.style.pointerEvents = state.introOpacity > 0.1 ? 'auto' : 'none';
    }
    if (gridCopyRef.current) {
      gridCopyRef.current.style.opacity = state.gridCopyOpacity.toFixed(3);
      gridCopyRef.current.style.pointerEvents = state.gridCopyOpacity > 0.1 ? 'auto' : 'none';
    }
    if (listRef.current) {
      listRef.current.style.opacity = state.listOpacity.toFixed(3);
      listRef.current.style.pointerEvents = state.listOpacity > 0.15 ? 'auto' : 'none';
    }
    if (marqueeRef.current) {
      marqueeRef.current.style.opacity = state.marqueeOpacity.toFixed(3);
      marqueeRef.current.style.transform = `translate3d(${state.marqueeX.toFixed(2)}vw, -50%, 0)`;
    }

    setActiveRow((prev) => (prev === state.activeRow ? prev : state.activeRow));
  }, []);

  useGSAP(
    () => {
      const section = sectionRef.current;
      const stage = stageRef.current;
      if (!section || !stage) return;

      const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const isMobile = window.matchMedia('(max-width: 767px)').matches;

      if (prefersReduced || isMobile) {
        triggerRef.current = null;
        cardRefs.current.forEach((card) => {
          if (!card) return;
          card.style.transform = '';
          card.style.opacity = isMobile ? '' : '1';
          card.style.filter = 'none';
        });

        if (isMobile && !prefersReduced) {
          const cards = cardRefs.current.filter((c): c is HTMLElement => c !== null);
          gsap.fromTo(
            cards,
            { opacity: 0, y: 28 },
            {
              opacity: 1,
              y: 0,
              duration: 0.6,
              stagger: 0.08,
              ease: 'power2.out',
              scrollTrigger: {
                trigger: section,
                start: 'top 80%',
                once: true,
              },
            },
          );
        }
        return;
      }

      applyProgress(0);

      const st = ScrollTrigger.create({
        trigger: stage,
        start: 'top top',
        end: '+=4800',
        pin: true,
        scrub: 0.75,
        anticipatePin: 1,
        invalidateOnRefresh: true,
        onUpdate: (self) => applyProgress(self.progress),
        onRefresh: (self) => applyProgress(self.progress),
      });

      triggerRef.current = st;
      ScrollTrigger.sort();
      ScrollTrigger.refresh();

      return () => {
        st.kill();
        triggerRef.current = null;
      };
    },
    { scope: sectionRef, dependencies: [applyProgress] },
  );

  const jumpToStage = (index: number) => {
    const st = triggerRef.current;
    if (!st) return;
    const targetP = progressForRow(index, HOW_I_BUILD_CARDS.length);
    const targetScroll = st.start + (st.end - st.start) * targetP;
    window.scrollTo({ top: targetScroll, behavior: 'smooth' });
  };

  return (
    <section
      ref={sectionRef}
      id="how-i-build"
      className="how-i-build-section"
      aria-label="How I build AI systems"
    >
      <div ref={stageRef} className="hib-stage">
        <div ref={introRef} className="hib-intro">
          <h2 className="hib-intro-left">{HOW_I_BUILD_COPY.introLeft}</h2>
          <h2 className="hib-intro-right">{HOW_I_BUILD_COPY.introRight}</h2>
        </div>

        <div ref={gridCopyRef} className="hib-grid-copy">
          <h3 className="hib-grid-heading">{HOW_I_BUILD_COPY.gridHeading}</h3>
          <p className="hib-grid-body">{HOW_I_BUILD_COPY.gridBody}</p>
        </div>

        <div ref={listRef} className="hib-list" role="navigation" aria-label="Architecture layers">
          {HOW_I_BUILD_CARDS.map((card, index) => {
            const isActive = index === activeRow;
            return (
              <button
                key={card.id}
                type="button"
                className={`hib-list-row${isActive ? ' is-active' : ''}`}
                aria-current={isActive ? 'step' : undefined}
                onClick={() => jumpToStage(index)}
              >
                <span className="hib-list-arrow" aria-hidden="true">
                  →
                </span>
                <span className="hib-list-title">{card.title}</span>
              </button>
            );
          })}
        </div>

        <div className="hib-cards-layer">
          {HOW_I_BUILD_CARDS.map((card, index) => (
            <article
              key={card.id}
              ref={(el) => {
                cardRefs.current[index] = el;
              }}
              className="hib-card"
              data-card-id={card.id}
            >
              <img
                src={card.posterSrc}
                alt={card.posterAlt}
                className="hib-card-poster"
                loading="lazy"
                width={500}
                height={700}
              />
              <div className="hib-card-content">
                <div className="hib-card-header">
                  <span className="hib-card-index">{card.indexLabel}</span>
                  <h3 className="hib-card-title">{card.title}</h3>
                </div>
                <p className="hib-card-summary">{card.summary}</p>
                <ul className="hib-card-chips" aria-label={`${card.title} capabilities`}>
                  {card.chips.map((chip) => (
                    <li key={chip} className="hib-card-chip">
                      {chip}
                    </li>
                  ))}
                </ul>
              </div>
            </article>
          ))}
        </div>

        <div ref={marqueeRef} className="hib-marquee" aria-hidden="true">
          <span>{HOW_I_BUILD_COPY.marquee}</span>
        </div>
      </div>
    </section>
  );
};
