import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { ORBIT_LAYERS, SKILLS_COPY } from '../model/skills';
import { getLiquidGlassBackdropFilter } from '../lib/liquidGlass';
import { mountParticleSphere } from '../lib/particleSphere';
import './Skills.css';

interface RingTrackMetrics {
  diam: number;
  r: number;
  arcDeg: number;
  gapDeg: number;
}

export const Skills = () => {
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const ringRefs = useRef<(HTMLDivElement | null)[]>([]);
  const sampleBadgeRef = useRef<HTMLButtonElement>(null);

  const [isReducedMotion, setIsReducedMotion] = useState(
    () =>
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  );
  const [glassStyle, setGlassStyle] = useState<CSSProperties>({});
  const [trackMetrics, setTrackMetrics] = useState<Record<string, RingTrackMetrics>>({});

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (e: MediaQueryListEvent) => setIsReducedMotion(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    return mountParticleSphere(canvas, isReducedMotion);
  }, [isReducedMotion]);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;

    let lastBadgeSize = 0;
    let lastRingKey = '';

    const updateOrbitVisuals = () => {
      const sample = sampleBadgeRef.current;
      if (!sample) return;

      const badgeSize = Math.round(sample.getBoundingClientRect().width);
      const stageWidth = Math.round(stage.getBoundingClientRect().width);
      if (!badgeSize) return;

      if (badgeSize !== lastBadgeSize) {
        lastBadgeSize = badgeSize;
        const filterStyles = getLiquidGlassBackdropFilter(badgeSize);
        setGlassStyle({
          backdropFilter: filterStyles.backdropFilter,
          WebkitBackdropFilter: filterStyles.webkitBackdropFilter,
        });
      }

      const ringKey = `${stageWidth}x${badgeSize}`;
      if (ringKey !== lastRingKey) {
        lastRingKey = ringKey;
        const cutoutRadius = badgeSize / 2 + 3.5;
        const nextMetrics: Record<string, RingTrackMetrics> = {};

        ORBIT_LAYERS.forEach((layer, idx) => {
          const ringEl = ringRefs.current[idx];
          if (!ringEl) return;
          const diam = ringEl.getBoundingClientRect().width;
          if (!diam) return;

          const r = diam / 2;
          const step = 360 / layer.icons.length;
          const halfAngleRad = Math.asin(Math.min(0.95, cutoutRadius / r));
          const gapDeg = (halfAngleRad * 2 * 180) / Math.PI;
          const arcDeg = Math.max(0, step - gapDeg);

          nextMetrics[layer.ringClass] = { diam, r, arcDeg, gapDeg };
        });

        setTrackMetrics(nextMetrics);
      }
    };

    updateOrbitVisuals();
    const ro = new ResizeObserver(updateOrbitVisuals);
    ro.observe(stage);
    return () => ro.disconnect();
  }, []);

  const handleStageScroll = () => {
    const stage = stageRef.current;
    if (!stage) return;
    if (stage.scrollTop !== 0 || stage.scrollLeft !== 0) {
      stage.scrollTop = 0;
      stage.scrollLeft = 0;
    }
  };

  return (
    <section id="skills" className="skills-screen" aria-labelledby="skills-title">
      <header className="skills-header" id="skills-header">
        <h2 className="skills-title" id="skills-title">
          {SKILLS_COPY.titlePrefix}{' '}
          <span className="skills-title-accent">{SKILLS_COPY.titleAccent}</span>
        </h2>

        <p className="skills-subtitle">{SKILLS_COPY.subtitle}</p>
      </header>

      <div
        ref={stageRef}
        className={`orbit-stage${isReducedMotion ? ' is-paused' : ''}`}
        id="orbit-stage"
        aria-label="Three-layer technology orbit"
        onScroll={handleStageScroll}
      >
        <div className="particle-globe" aria-hidden="true">
          <canvas ref={canvasRef} id="particle-sphere" />
        </div>

        {ORBIT_LAYERS.map((layer, layerIdx) => {
          const orbitAnim = layer.isCW ? 'skills-orbit-cw' : 'skills-orbit-ccw';
          const counterAnim = layer.isCW ? 'skills-counter-cw' : 'skills-counter-ccw';
          const step = 360 / layer.icons.length;
          const metrics = trackMetrics[layer.ringClass];

          return (
            <div
              key={layer.ringClass}
              ref={(el) => {
                ringRefs.current[layerIdx] = el;
              }}
              className={`orbit-ring ${layer.ringClass}`}
            >
              <svg
                className="orbit-track"
                aria-hidden="true"
                viewBox={metrics ? `0 0 ${metrics.diam} ${metrics.diam}` : undefined}
                style={
                  {
                    '--start-angle': '-90deg',
                    '--orbit-duration': `${layer.duration}s`,
                    '--orbit-anim': orbitAnim,
                  } as CSSProperties
                }
              >
                <circle
                  className="orbit-track-circle"
                  pathLength={360}
                  cx={metrics?.r}
                  cy={metrics?.r}
                  r={metrics?.r}
                  strokeDasharray={
                    metrics ? `${metrics.arcDeg.toFixed(4)} ${metrics.gapDeg.toFixed(4)}` : undefined
                  }
                  strokeDashoffset={metrics ? `${(-metrics.gapDeg / 2).toFixed(4)}` : undefined}
                />
              </svg>

              {layer.icons.map((iconData, iconIdx) => {
                const angle = iconIdx * step;
                const isFirstBadge = layerIdx === 0 && iconIdx === 0;

                return (
                  <div
                    key={iconData.alt}
                    className="orbit-arm"
                    style={
                      {
                        '--start-angle': `${angle}deg`,
                        '--orbit-duration': `${layer.duration}s`,
                        '--orbit-anim': orbitAnim,
                      } as CSSProperties
                    }
                  >
                    <div
                      className="orbit-node"
                      style={
                        {
                          '--counter-offset': `${-angle}deg`,
                          '--orbit-duration': `${layer.duration}s`,
                          '--counter-anim': counterAnim,
                        } as CSSProperties
                      }
                    >
                      <span className="orbit-tooltip" role="tooltip">
                        {iconData.alt}
                      </span>

                      <button
                        ref={isFirstBadge ? sampleBadgeRef : undefined}
                        type="button"
                        className="orbit-badge liquid-glass"
                        aria-label={iconData.alt}
                      >
                        <span className="lg-overlay-bg" />
                        <span className="lg-filter-layer">
                          <span className="glass-box" style={glassStyle} />
                        </span>
                        <span className="lg-content">
                          <img
                            className={`orbit-icon ${iconData.className ?? ''}`.trim()}
                            src={iconData.src}
                            alt={iconData.alt}
                            width={24}
                            height={24}
                            loading="eager"
                          />
                        </span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          );
        })}
      </div>
    </section>
  );
};
