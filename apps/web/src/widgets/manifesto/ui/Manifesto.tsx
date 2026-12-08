import { useCallback, useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { sharedRobotStore } from '../../shared-robot/model/robotStore';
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

const TUBE_PATH_D =
  'M 0 650 C 180 580, 320 710, 520 650 C 700 595, 840 580, 980 620 C 1100 655, 1140 560, 1060 530 C 980 500, 930 610, 860 695 C 790 780, 720 820, 720 900';

export const Manifesto = () => {
  const sectionRef = useRef<HTMLElement>(null);
  const textRef = useRef<HTMLParagraphElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const activePathRef = useRef<SVGPathElement>(null);
  const orbRef = useRef<HTMLDivElement>(null);
  const lastStageRef = useRef<Stage>('idle');
  const lastDrawnProgressRef = useRef<number>(-1);
  const prefersReducedRef = useRef(false);
  const driveRobotRef = useRef(() => {
    const scene = sharedRobotStore.scene;
    if (scene) scene.setScrollDrive(sharedRobotStore.progress);
  });

  const applyStage = useCallback((stage: Stage) => {
    const scene = sharedRobotStore.scene;
    if (!scene) return;
    const cfg = STAGE_MAP[stage];
    scene.setExpression(cfg.expression);
    scene.setLedOverride(cfg.leds);
  }, []);


  useEffect(() => {
    prefersReducedRef.current = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const section = sectionRef.current;
    const textEl = textRef.current;
    const activePath = activePathRef.current;
    if (!section || !textEl || !activePath) return;

    const words = textEl.querySelectorAll<HTMLElement>('.mf-word');
    const highlightWords = textEl.querySelectorAll<HTMLElement>('.mf-word--hands, .mf-word--memory, .mf-word--guardrails');
    const drawPaths = section.querySelectorAll<SVGPathElement>('.mf-tube-draw');
    const orb = orbRef.current;
    const nodeWraps = section.querySelectorAll<HTMLElement>('.mf-node-wrap');
    const nodes = section.querySelectorAll<HTMLElement>('.mf-node');
    const labels = section.querySelectorAll<HTMLElement>('.mf-node-label');

    const totalLen = activePath.getTotalLength();
    const nodeTimes = [0.35, 0.55, 0.75];

    // Pin each stage node directly onto the tube at its exact threshold
    nodeWraps.forEach((wrap, i) => {
      const pt = activePath.getPointAtLength(totalLen * nodeTimes[i]);
      wrap.style.left = `${(pt.x / 1440) * 100}%`;
      wrap.style.top = `${(pt.y / 900) * 100}%`;
    });

    const syncTubeAndOrb = (p: number) => {
      const clamped = Math.max(0, Math.min(1, p));
      if (clamped === lastDrawnProgressRef.current) return;
      lastDrawnProgressRef.current = clamped;
      const offset = totalLen * (1 - clamped);
      drawPaths.forEach((path) => {
        path.style.strokeDashoffset = `${offset}`;
      });
      if (orb) {
        const pt = activePath.getPointAtLength(totalLen * clamped);
        orb.style.left = `${(pt.x / 1440) * 100}%`;
        orb.style.top = `${(pt.y / 900) * 100}%`;
      }
    };

    if (prefersReducedRef.current) {
      // Static fully-lit fallback: no scrub, everything visible.
      gsap.set(words, { opacity: 1 });
      drawPaths.forEach((path) => {
        path.style.strokeDasharray = `${totalLen}`;
        path.style.strokeDashoffset = '0';
      });
      if (orb) {
        const endPt = activePath.getPointAtLength(totalLen);
        orb.style.left = `${(endPt.x / 1440) * 100}%`;
        orb.style.top = `${(endPt.y / 900) * 100}%`;
      }
      gsap.set(nodes, { opacity: 1, scale: 1 });
      gsap.set(labels, { opacity: 1 });
      sharedRobotStore.progress = 1;
      applyStage('guardrails');
      return;
    }

    const ctx = gsap.context(() => {
      drawPaths.forEach((path) => {
        path.style.strokeDasharray = `${totalLen}`;
        path.style.strokeDashoffset = `${totalLen}`;
      });
      syncTubeAndOrb(0);

      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: section,
          start: 'top top',
          end: '+=160%',
          scrub: 1,
          pin: true,
          anticipatePin: 1,
          onUpdate: (self) => {
            sharedRobotStore.progress = self.progress;
            // Sync robot transform from mutable ref (no setState per tick)
            const scene = sharedRobotStore.scene;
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

      // Smooth overlapping word reveal matching origin/dev Manifesto tuning
      // (dim 0.1, 10:1 tween-duration-to-stagger ratio, power1.out ease)
      tl.fromTo(
        words,
        { opacity: 0.1 },
        {
          opacity: 1,
          duration: 0.28,
          stagger: 0.025,
          ease: 'power1.out',
        },
        0,
      );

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

      // Continuous robot, tube, and orb drive via single gsap ticker reading sharedRobotStore.progress
      const onTick = () => {
        driveRobotRef.current();
        syncTubeAndOrb(sharedRobotStore.progress);
      };
      gsap.ticker.add(onTick);
      return () => {
        gsap.ticker.remove(onTick);
      };
    }, section);

    return () => {
      ctx.revert();
    };
  }, [applyStage]);

  const renderWords = (defs: WordDef[]) =>
    defs.map((w, i) => {
      const cls = w.highlight ? `mf-word mf-word--${w.highlight}` : 'mf-word';
      return (
        <span key={i}>
          <span className={cls} data-highlight={w.highlight ?? undefined}>
            {w.text}
          </span>
          {i < defs.length - 1 ? ' ' : null}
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
      {/* GSAP-style thick glossy 3D spectrum tube */}
      <svg
        ref={svgRef}
        className="mf-svg"
        viewBox="0 0 1440 900"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="mf-tube-gradient" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#FFE5F1" />
            <stop offset="30%" stopColor="#F042FF" />
            <stop offset="55%" stopColor="#7226FF" />
            <stop offset="72%" stopColor="#22d3ee" />
            <stop offset="86%" stopColor="#34d399" />
            <stop offset="100%" stopColor="#7226FF" />
          </linearGradient>
          <linearGradient id="mf-tube-rim-gradient" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#FFE5F1" />
            <stop offset="45%" stopColor="#FFB8EE" />
            <stop offset="80%" stopColor="#F042FF" />
            <stop offset="100%" stopColor="#FFE5F1" />
          </linearGradient>
        </defs>

        {/* Faint base track */}
        <path className="mf-tube-track" d={TUBE_PATH_D} fill="none" />

        {/* Layered 3D glossy tube (all drawn together via strokeDashoffset) */}
        <path className="mf-tube-draw mf-tube-glow" d={TUBE_PATH_D} fill="none" stroke="url(#mf-tube-gradient)" />
        <path className="mf-tube-draw mf-tube-shadow" d={TUBE_PATH_D} fill="none" />
        <path ref={activePathRef} className="mf-tube-draw mf-tube-body" d={TUBE_PATH_D} fill="none" stroke="url(#mf-tube-gradient)" />
        <path className="mf-tube-draw mf-tube-rim" d={TUBE_PATH_D} fill="none" stroke="url(#mf-tube-rim-gradient)" />
        <path className="mf-tube-draw mf-tube-gloss" d={TUBE_PATH_D} fill="none" transform="translate(0, -14)" />
      </svg>

      {/* Glossy glowing orb riding the leading tip of the tube */}
      <div ref={orbRef} className="mf-orb" aria-hidden="true" />

      {/* HTML nodes + micro-labels: constant screen px at any viewport.
          Positions (% of stage) sit on the cable, labels in the clear
          band below the text, clamped inside the viewport. */}
      <div className="mf-node-wrap mf-node-wrap--hands">
        <span className="mf-node mf-node--hands" />
        <span className="mf-node-label mf-node-label--hands">APIs / Tools</span>
      </div>
      <div className="mf-node-wrap mf-node-wrap--memory">
        <span className="mf-node mf-node--memory" />
        <span className="mf-node-label mf-node-label--memory">Context / DB</span>
      </div>
      <div className="mf-node-wrap mf-node-wrap--guardrails">
        <span className="mf-node mf-node--guardrails" />
        <span className="mf-node-label mf-node-label--guardrails">RBAC / Evals</span>
      </div>

      <div className="mf-inner">
        <div className="mf-copy">
          <div className="mf-tag">
            <span className="mf-tag-dot" aria-hidden="true" />
            MANIFESTO
          </div>
          <p className="mf-text" ref={textRef}>
            {renderWords(SENTENCE_1)}{' '}
            {renderWords(SENTENCE_2)}
          </p>
        </div>

        <div className="mf-robot">
          {/* Anchor placeholder: SAME shared robot overlays this box. */}
          <div className="mf-robot-anchor" data-robot-anchor="manifesto" aria-hidden="true" />
        </div>
      </div>
    </section>
  );
};
