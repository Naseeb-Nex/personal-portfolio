import { useCallback, useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { RobotFace } from '../../hero/ui/RobotFace';
import type { RobotScene } from '../../hero/lib/robot';
import type { ExpressionName, Leds } from '../../hero/lib/robot/expressions';
import './Manifesto.css';

gsap.registerPlugin(ScrollTrigger);

type Stage = 'idle' | 'hands' | 'memory' | 'guardrails';

type WordDef = { text: string; highlight?: 'hands' | 'memory' | 'guardrails' };

const SENTENCE_1: WordDef[] = [
  { text: 'A' },
  { text: 'language' },
  { text: 'model' },
  { text: 'alone' },
  { text: 'is' },
  { text: 'just' },
  { text: 'a' },
  { text: 'brain' },
  { text: 'in' },
  { text: 'a' },
  { text: 'jar.' },
];

const SENTENCE_2: WordDef[] = [
  { text: 'I' },
  { text: 'give' },
  { text: 'it' },
  { text: 'hands,', highlight: 'hands' },
  { text: 'memory,', highlight: 'memory' },
  { text: 'and' },
  { text: 'guardrails—turning', highlight: 'guardrails' },
  { text: 'raw' },
  { text: 'intelligence' },
  { text: 'into' },
  { text: 'software' },
  { text: 'your' },
  { text: 'business' },
  { text: 'can' },
  { text: 'actually' },
  { text: 'depend' },
  { text: 'on.' },
];

const HIGHLIGHT_COLORS: Record<NonNullable<WordDef['highlight']>, string> = {
  hands: '#22d3ee',
  memory: '#a78bfa',
  guardrails: '#34d399',
};

const STAGE_MAP: Record<Stage, { expression: ExpressionName; leds: Leds; color?: string }> = {
  idle: {
    expression: 'sleepy',
    leds: { colors: ['#111111', '#111111', '#111111'], mode: 'steady', speed: 0 },
  },
  hands: {
    expression: 'excited',
    leds: { colors: ['#22d3ee', '#22d3ee', '#22d3ee'], mode: 'breathe', speed: 1.2 },
    color: '#22d3ee',
  },
  memory: {
    expression: 'confused',
    leds: { colors: ['#a78bfa', '#a78bfa', '#a78bfa'], mode: 'breathe', speed: 1 },
    color: '#a78bfa',
  },
  guardrails: {
    expression: 'happy',
    leds: { colors: ['#34d399', '#34d399', '#34d399'], mode: 'breathe', speed: 1 },
    color: '#34d399',
  },
};

function stageForProgress(p: number): Stage {
  if (p >= 0.75) return 'guardrails';
  if (p >= 0.55) return 'memory';
  if (p >= 0.35) return 'hands';
  return 'idle';
}

export const Manifesto = () => {
  const sectionRef = useRef<HTMLElement>(null);
  const textRef = useRef<HTMLParagraphElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const basePathRef = useRef<SVGPathElement>(null);
  const activePathRef = useRef<SVGPathElement>(null);
  const robotRef = useRef<RobotScene | null>(null);
  const progressRef = useRef<number>(0);
  const lastStageRef = useRef<Stage>('idle');
  const prefersReducedRef = useRef(false);
  const driveRobotRef = useRef(() => {
    const scene = robotRef.current;
    if (scene) scene.setScrollDrive(progressRef.current);
  });

  const applyStage = useCallback((stage: Stage) => {
    const scene = robotRef.current;
    if (!scene) return;
    const cfg = STAGE_MAP[stage];
    scene.setExpression(cfg.expression);
    scene.setLedOverride(cfg.leds);
  }, []);

  const onRobotReady = useCallback((scene: RobotScene) => {
    robotRef.current = scene;
    // Apply current stage immediately (in case ScrollTrigger already fired)
    applyStage(lastStageRef.current);
  }, [applyStage]);

  useEffect(() => {
    prefersReducedRef.current = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const section = sectionRef.current;
    const textEl = textRef.current;
    const activePath = activePathRef.current;
    if (!section || !textEl || !activePath) return;

    const words = textEl.querySelectorAll<HTMLElement>('.mf-word');
    const highlightWords = textEl.querySelectorAll<HTMLElement>('.mf-word--hands, .mf-word--memory, .mf-word--guardrails');
    const nodes = section.querySelectorAll<HTMLElement>('.mf-node');
    const labels = section.querySelectorAll<HTMLElement>('.mf-node-label');

    if (prefersReducedRef.current) {
      // Static fully-lit fallback: no scrub, everything visible.
      gsap.set(words, { opacity: 1 });
      gsap.set(activePath, { strokeDashoffset: 0 });
      gsap.set(nodes, { opacity: 1, scale: 1 });
      gsap.set(labels, { opacity: 1 });
      progressRef.current = 1;
      applyStage('guardrails');
      return;
    }

    const ctx = gsap.context(() => {
      const totalLen = activePath.getTotalLength();
      gsap.set(activePath, {
        strokeDasharray: totalLen,
        strokeDashoffset: totalLen,
      });

      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: section,
          start: 'top bottom',
          end: 'bottom bottom',
          scrub: 1,
          pin: false,
          onUpdate: (self) => {
            progressRef.current = self.progress;
            // Sync robot transform from mutable ref (no setState per tick)
            const scene = robotRef.current;
            if (scene) {
              scene.setScrollDrive(self.progress);
            }
            // Discrete stage transitions only
            const stage = stageForProgress(self.progress);
            if (stage !== lastStageRef.current) {
              lastStageRef.current = stage;
              applyStage(stage);
            }
          },
        },
        defaults: { ease: 'none' },
      });

      // Active cable draws across whole scroll
      tl.to(activePath, { strokeDashoffset: 0, duration: 1, ease: 'none' }, 0);

      // Words reveal one-by-one across full timeline (non-overlapping tweens)
      const wordCount = words.length;
      words.forEach((el, i) => {
        const start = (i / wordCount) * 0.92;
        tl.fromTo(el, { opacity: 0.2 }, { opacity: 1, duration: 0.03, ease: 'none' }, start);
      });

      // Robot stage thresholds driven by ScrollTrigger progress must align
      // with the timeline's *visual* progress. ScrollTrigger start 'top bottom'
      // -> 'bottom bottom' maps 0..1 across the tall section; we scroll-drive
      // stage from the same progress but offset so 35/55/75% land on node arrivals.
      // (stageForProgress uses raw progress; timeline positions below match it.)
      highlightWords.forEach((el) => {
        const kind = el.dataset.highlight as 'hands' | 'memory' | 'guardrails';
        const startAt = kind === 'hands' ? 0.35 : kind === 'memory' ? 0.55 : 0.75;
        tl.fromTo(
          el,
          { color: '#ffffff' },
          { color: HIGHLIGHT_COLORS[kind], duration: 0.04, ease: 'none' },
          startAt,
        );
      });

      // Nodes + labels fade in as line reaches them (synced to same thresholds)
      const nodeTimes = [0.35, 0.55, 0.75];
      nodes.forEach((node, i) => {
        tl.fromTo(
          node,
          { opacity: 0.25, scale: 0.8 },
          { opacity: 1, scale: 1, duration: 0.05, ease: 'none' },
          nodeTimes[i],
        );
      });
      labels.forEach((label, i) => {
        tl.fromTo(
          label,
          { opacity: 0 },
          { opacity: 1, duration: 0.05, ease: 'none' },
          nodeTimes[i] + 0.02,
        );
      });

      // Continuous robot drive via gsap ticker reading progressRef (no setState); removed in cleanup below.
      gsap.ticker.add(driveRobotRef.current);
    }, section);

    return () => {
      // eslint-disable-next-line react-hooks/exhaustive-deps -- ref callback is stable for component lifetime
      gsap.ticker.remove(driveRobotRef.current);
      ctx.revert();
    };
  }, [applyStage]);

  const idleLeds = STAGE_MAP.idle.leds;

  const renderWords = (defs: WordDef[]) =>
    defs.map((w, i) => {
      const cls = w.highlight ? `mf-word mf-word--${w.highlight}` : 'mf-word';
      return (
        <span key={i} className={cls} data-highlight={w.highlight ?? undefined}>
          {w.text}
        </span>
      );
    });

  return (
    <section
      className="mf-section"
      aria-label="Manifesto"
      ref={sectionRef}
      data-testid="manifesto-section"
    >
      {/* Double-layered curly SVG cable */}
      <svg
        ref={svgRef}
        className="mf-svg"
        viewBox="0 0 1440 900"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="mf-cable-gradient" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#22d3ee" />
            <stop offset="45%" stopColor="#a78bfa" />
            <stop offset="75%" stopColor="#34d399" />
            <stop offset="100%" stopColor="#ffffff" />
          </linearGradient>
        </defs>

        {/* Curly path: left -> weave under text -> loop to robot left edge -> down-left -> vertical exit */}
        <path
          ref={basePathRef}
          className="mf-path-base"
          d="M 0 300 C 140 240, 260 360, 430 310 C 560 272, 640 230, 790 280 C 880 310, 940 330, 1010 300 L 1000 420 L 960 620 L 960 900"
          fill="none"
        />
        <path
          ref={activePathRef}
          className="mf-path-active"
          d="M 0 300 C 140 240, 260 360, 430 310 C 560 272, 640 230, 790 280 C 880 310, 940 330, 1010 300 L 1000 420 L 960 620 L 960 900"
          fill="none"
          stroke="url(#mf-cable-gradient)"
        />

        {/* Nodes: hands on weave, memory at robot approach, guardrails on vertical exit */}
        <circle className="mf-node mf-node--hands" cx="500" cy="298" r="7" />
        <text className="mf-node-label mf-node-label--hands" x="514" y="278">APIs / Tools</text>

        <circle className="mf-node mf-node--memory" cx="880" cy="312" r="7" />
        <text className="mf-node-label mf-node-label--memory" x="894" y="292">Context / DB</text>

        <circle className="mf-node mf-node--guardrails" cx="960" cy="620" r="7" />
        <text className="mf-node-label mf-node-label--guardrails" x="974" y="616">RBAC / Evals</text>
      </svg>

      <div className="mf-inner">
        <div className="mf-copy">
          <p className="mf-text" ref={textRef}>
            {renderWords(SENTENCE_1)}{' '}
            {renderWords(SENTENCE_2)}
          </p>
        </div>

        <div className="mf-robot" aria-hidden="false">
          <RobotFace
            onReady={onRobotReady}
            manualMode
            ledOverride={idleLeds}
          />
        </div>
      </div>
    </section>
  );
};
