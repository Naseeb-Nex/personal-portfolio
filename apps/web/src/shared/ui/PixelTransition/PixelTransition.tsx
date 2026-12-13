import React, { useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';

gsap.registerPlugin(ScrollTrigger);

interface PixelTransitionProps {
  children?: React.ReactNode;
  /** Fill color for the dissolving blocks (supports CSS color or var(--token)). */
  color?: string;
  /** Background color behind the canvas (e.g. 'transparent' when overlapping). */
  backgroundColor?: string;
  /** Overlap the following section by pulling it up under the 300px canvas. */
  overlapNext?: boolean;
  /** ScrollTrigger end position (default 'bottom 35%' so it finishes before sticky pin). */
  scrollEnd?: string;
}

export const PixelTransition: React.FC<PixelTransitionProps> = ({
  children,
  color = 'var(--about-bg, #f2ebe5)',
  backgroundColor = 'transparent',
  overlapNext = true,
  scrollEnd = 'bottom 35%',
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useGSAP(() => {
    if (!canvasRef.current || !containerRef.current) return;
    const canvas = canvasRef.current;
    const container = containerRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      return;
    }

    let blocks: { x: number; y: number; w: number; h: number; sortKey: number }[] = [];
    const progressObj = { value: 0 };

    const resolveColor = (): string => {
      const probe = document.createElement('span');
      probe.style.color = color;
      probe.style.display = 'none';
      container.appendChild(probe);
      const resolved = getComputedStyle(probe).color || '#f2ebe5';
      container.removeChild(probe);
      return resolved;
    };

    let fillColor = resolveColor();

    const render = (progress: number) => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const logicalW = canvas.width / dpr;
      const logicalH = canvas.height / dpr;
      ctx.clearRect(0, 0, logicalW, logicalH);

      const blocksToRemove = Math.floor(progress * blocks.length);
      if (blocksToRemove >= blocks.length) return;

      ctx.fillStyle = fillColor;
      for (let i = blocksToRemove; i < blocks.length; i++) {
        const b = blocks[i];
        ctx.fillRect(b.x, b.y, b.w + 1, b.h + 1);
      }
    };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const width = container.clientWidth || window.innerWidth;
      const height = 300;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      fillColor = resolveColor();

      const blockWidth = 80;
      const blockHeight = 40;
      const cols = Math.ceil(width / blockWidth);
      const rows = Math.ceil(height / blockHeight);

      blocks = [];
      for (let y = 0; y < rows; y++) {
        for (let x = 0; x < cols; x++) {
          const bottomY = (y + 1) * blockHeight;
          let key = -bottomY;
          const advance = Math.random() > 0.6
            ? Math.random() * blockHeight * 4
            : Math.random() * blockHeight;
          key -= advance;

          blocks.push({
            x: x * blockWidth,
            y: y * blockHeight,
            w: blockWidth,
            h: blockHeight,
            sortKey: key,
          });
        }
      }

      blocks.sort((a, b) => a.sortKey - b.sortKey);
      render(progressObj.value);
    };

    const ro = new ResizeObserver(resize);
    ro.observe(container);
    resize();

    gsap.to(progressObj, {
      value: 1,
      ease: 'none',
      scrollTrigger: {
        trigger: container,
        start: 'top bottom',
        end: scrollEnd,
        scrub: true,
        invalidateOnRefresh: true,
        onUpdate: () => {
          render(progressObj.value);
        },
        onLeave: () => {
          render(1);
        },
        onLeaveBack: () => {
          render(0);
        },
      },
    });

    return () => {
      ro.disconnect();
    };
  }, { scope: containerRef, dependencies: [color, scrollEnd] });

  return (
    <>
      <div
        ref={containerRef}
        aria-hidden="true"
        style={{
          width: '100%',
          height: '300px',
          position: 'relative',
          backgroundColor,
          zIndex: 6,
          marginTop: '-1px',
          marginBottom: overlapNext ? '-300px' : undefined,
          pointerEvents: 'none',
        }}
      >
        <canvas
          ref={canvasRef}
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            width: '100%',
            height: '100%',
            pointerEvents: 'none',
          }}
        />
      </div>
      {children ? (
        <div style={{ position: 'relative', zIndex: 6, backgroundColor }}>
          {children}
        </div>
      ) : null}
    </>
  );
};
