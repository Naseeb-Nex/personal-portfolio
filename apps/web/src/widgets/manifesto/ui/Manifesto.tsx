import { useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { RobotFace, type ExpressionName, type Leds } from '../../../shared/ui/RobotFace';
import './Manifesto.css';

gsap.registerPlugin(ScrollTrigger);

type ManifestoStage = 'idle' | 'hands' | 'memory' | 'guardrails';

interface StageConfig {
  expression: ExpressionName;
  leds: Leds;
  strokeColor: string;
}

const STAGE_CONFIG: Record<ManifestoStage, StageConfig> = {
  idle: {
    expression: 'sleepy',
    leds: {
      colors: ['#18181b', '#18181b', '#18181b'],
      mode: 'steady',
      speed: 0,
      intensity: 0.06,
    },
    strokeColor: '#a1a1aa',
  },
  hands: {
    expression: 'excited',
    leds: {
      colors: ['#00e5ff', '#00e5ff', '#00e5ff'],
      mode: 'chase',
      speed: 4,
      intensity: 1,
    },
    strokeColor: '#00e5ff',
  },
  memory: {
    expression: 'curious',
    leds: {
      colors: ['#a855f7', '#f59e0b', '#a855f7'],
      mode: 'chase',
      speed: 2.8,
      intensity: 1,
    },
    strokeColor: '#c084fc',
  },
  guardrails: {
    expression: 'happy',
    leds: {
      colors: ['#10b981', '#22c55e', '#10b981'],
      mode: 'chase',
      speed: 4,
      intensity: 1,
    },
    strokeColor: '#22c55e',
  },
};

interface WordToken {
  text: string;
  highlight?: 'hands' | 'memory' | 'guardrails';
  clause: 1 | 2 | 3;
}

const MANIFESTO_TOKENS: WordToken[] = [
  { text: 'A', clause: 1 },
  { text: 'language', clause: 1 },
  { text: 'model', clause: 1 },
  { text: 'alone', clause: 1 },
  { text: 'is', clause: 1 },
  { text: 'just', clause: 1 },
  { text: 'a', clause: 1 },
  { text: 'brain', clause: 1 },
  { text: 'in', clause: 1 },
  { text: 'a', clause: 1 },
  { text: 'jar.', clause: 1 },
  { text: 'I', clause: 2 },
  { text: 'give', clause: 2 },
  { text: 'it', clause: 2 },
  { text: 'hands,', highlight: 'hands', clause: 2 },
  { text: 'memory,', highlight: 'memory', clause: 2 },
  { text: 'and', clause: 2 },
  { text: 'guardrails—turning', highlight: 'guardrails', clause: 2 },
  { text: 'raw', clause: 3 },
  { text: 'intelligence', clause: 3 },
  { text: 'into', clause: 3 },
  { text: 'software', clause: 3 },
  { text: 'your', clause: 3 },
  { text: 'business', clause: 3 },
  { text: 'can', clause: 3 },
  { text: 'actually', clause: 3 },
  { text: 'depend', clause: 3 },
  { text: 'on.', clause: 3 },
];

const DESKTOP_PATH =
  'M 0 155 C 140 155, 170 495, 310 495 C 450 495, 480 460, 620 460 C 770 460, 820 350, 940 310 C 1050 275, 1080 410, 960 470 C 900 500, 860 530, 820 530 C 710 530, 600 560, 600 630 L 600 720';

const MOBILE_PATH =
  'M 0 90 C 90 90, 80 340, 120 380 C 160 420, 240 410, 280 450 C 330 500, 310 590, 220 595 C 165 598, 190 640, 200 685 L 200 760';

function stageForProgress(progress: number): ManifestoStage {
  if (progress >= 0.73) return 'guardrails';
  if (progress >= 0.53) return 'memory';
  if (progress >= 0.33) return 'hands';
  return 'idle';
}

export const Manifesto = () => {
  const containerRef = useRef<HTMLElement>(null);
  const textRef = useRef<HTMLParagraphElement>(null);
  const desktopActivePathRef = useRef<SVGPathElement>(null);
  const mobileActivePathRef = useRef<SVGPathElement>(null);
  const scrollProgressRef = useRef<number>(0);
  const stageRef = useRef<ManifestoStage>('idle');

  const [stage, setStage] = useState<ManifestoStage>('idle');

  const activeConfig = STAGE_CONFIG[stage];

  const isHandsActive = stage === 'hands' || stage === 'memory' || stage === 'guardrails';
  const isMemoryActive = stage === 'memory' || stage === 'guardrails';
  const isGuardrailsActive = stage === 'guardrails';

  const renderedWords = useMemo(
    () =>
      MANIFESTO_TOKENS.map((token, idx) => {
        if (token.highlight === 'guardrails') {
          return (
            <span key={idx} className="manifesto-word-group">
              <span
                className="word word--highlight word--guardrails"
                data-clause={token.clause}
                data-highlight="guardrails"
              >
                guardrails
              </span>
              <span className="word word--attached" data-clause={3}>
                —turning
              </span>{' '}
            </span>
          );
        }

        const highlightClass = token.highlight
          ? `word--highlight word--${token.highlight}`
          : '';

        return (
          <span key={idx}>
            <span
              className={`word ${highlightClass}`.trim()}
              data-clause={token.clause}
              data-highlight={token.highlight}
            >
              {token.text}
            </span>{' '}
          </span>
        );
      }),
    []
  );

  useEffect(() => {
    const container = containerRef.current;
    const textEl = textRef.current;
    if (!container || !textEl) return;

    const ctx = gsap.context(() => {
      const clause1Words = Array.from(textEl.querySelectorAll<HTMLElement>('.word[data-clause="1"]'));
      const clause2Words = Array.from(textEl.querySelectorAll<HTMLElement>('.word[data-clause="2"]'));
      const clause3Words = Array.from(textEl.querySelectorAll<HTMLElement>('.word[data-clause="3"]'));

      const setupPath = (pathEl: SVGPathElement | null) => {
        if (!pathEl) return 0;
        const len = pathEl.getTotalLength();
        gsap.set(pathEl, {
          strokeDasharray: len,
          strokeDashoffset: len,
        });
        return len;
      };

      const desktopLen = setupPath(desktopActivePathRef.current);
      const mobileLen = setupPath(mobileActivePathRef.current);

      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: container,
          start: 'top top',
          end: '+=200%',
          pin: true,
          scrub: 1,
          anticipatePin: 1,
          onUpdate: (self) => {
            scrollProgressRef.current = self.progress;
            const nextStage = stageForProgress(self.progress);
            if (nextStage !== stageRef.current) {
              stageRef.current = nextStage;
              setStage(nextStage);
            }
          },
        },
      });

      // Active SVG wire draw across 0 -> 1
      if (desktopActivePathRef.current && desktopLen > 0) {
        tl.to(
          desktopActivePathRef.current,
          { strokeDashoffset: 0, ease: 'none', duration: 1 },
          0
        );
      }
      if (mobileActivePathRef.current && mobileLen > 0) {
        tl.to(
          mobileActivePathRef.current,
          { strokeDashoffset: 0, ease: 'none', duration: 1 },
          0
        );
      }

      // 0% - 30%: "Brain in a jar"
      if (clause1Words.length > 0) {
        tl.to(
          clause1Words,
          {
            opacity: 1,
            stagger: 0.25 / clause1Words.length,
            duration: 0.05,
            ease: 'none',
          },
          0.02
        );
      }

      // 30% - 75%: "I give it hands, memory, and guardrails"
      if (clause2Words.length > 0) {
        tl.to(
          clause2Words,
          {
            opacity: 1,
            stagger: 0.42 / clause2Words.length,
            duration: 0.05,
            ease: 'none',
          },
          0.3
        );
      }

      // 75% - 100%: "—turning raw intelligence into software your business can actually depend on."
      if (clause3Words.length > 0) {
        tl.to(
          clause3Words,
          {
            opacity: 1,
            stagger: 0.22 / clause3Words.length,
            duration: 0.05,
            ease: 'none',
          },
          0.74
        );
      }
    }, containerRef);

    return () => ctx.revert();
  }, []);

  return (
    <section
      className="manifesto-section"
      aria-label="Manifesto"
      ref={containerRef}
      data-stage={stage}
    >
      {/* Double-layered curly SVG data cable */}
      <div className="manifesto-svg-layer" aria-hidden="true">
        <svg
          className="manifesto-svg manifesto-svg--desktop"
          viewBox="0 0 1200 720"
          preserveAspectRatio="none"
        >
          <path
            className="manifesto-wire-base"
            d={DESKTOP_PATH}
            vectorEffect="non-scaling-stroke"
          />
          <path
            ref={desktopActivePathRef}
            className="manifesto-wire-active"
            d={DESKTOP_PATH}
            vectorEffect="non-scaling-stroke"
            style={{
              stroke: activeConfig.strokeColor,
              filter: `drop-shadow(0 0 8px ${activeConfig.strokeColor})`,
            }}
          />
        </svg>

        <svg
          className="manifesto-svg manifesto-svg--mobile"
          viewBox="0 0 400 760"
          preserveAspectRatio="none"
        >
          <path
            className="manifesto-wire-base"
            d={MOBILE_PATH}
            vectorEffect="non-scaling-stroke"
          />
          <path
            ref={mobileActivePathRef}
            className="manifesto-wire-active"
            d={MOBILE_PATH}
            vectorEffect="non-scaling-stroke"
            style={{
              stroke: activeConfig.strokeColor,
              filter: `drop-shadow(0 0 8px ${activeConfig.strokeColor})`,
            }}
          />
        </svg>

        {/* 3 Minimal Circuit Nodes + Monospace Micro-labels */}
        <div
          className={`manifesto-node manifesto-node--hands ${isHandsActive ? 'is-active' : ''}`}
        >
          <span className="manifesto-node-dot" />
          <span className="manifesto-node-label">APIs / Tools</span>
        </div>
        <div
          className={`manifesto-node manifesto-node--memory ${isMemoryActive ? 'is-active' : ''}`}
        >
          <span className="manifesto-node-dot" />
          <span className="manifesto-node-label">Context / DB</span>
        </div>
        <div
          className={`manifesto-node manifesto-node--guardrails ${isGuardrailsActive ? 'is-active' : ''}`}
        >
          <span className="manifesto-node-dot" />
          <span className="manifesto-node-label">RBAC / Evals</span>
        </div>
      </div>

      <div className="manifesto-inner">
        <div className="manifesto-copy-col">
          <div className="manifesto-tag">
            <span className="dot" />
            <span>MANIFESTO</span>
          </div>

          <p className="manifesto-text" ref={textRef}>
            {renderedWords}
          </p>
        </div>

        <div className="manifesto-robot-col">
          <div className="manifesto-robot-anchor">
            <RobotFace
              choreographed
              expression={activeConfig.expression}
              ledOverride={activeConfig.leds}
              scrollProgressRef={scrollProgressRef}
              className="manifesto-robot-face"
            />
          </div>
        </div>
      </div>
    </section>
  );
};
