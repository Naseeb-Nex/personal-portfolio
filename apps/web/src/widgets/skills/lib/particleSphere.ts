interface SpherePoint {
  x: number;
  y: number;
  z: number;
  tint: string;
}

interface ProjectedPoint {
  sx: number;
  sy: number;
  normDepth: number;
  scale: number;
  z2: number;
  tint: string;
}

export function mountParticleSphere(
  canvas: HTMLCanvasElement,
  isReducedMotion: boolean,
): () => void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return () => {};

  const COUNT = 540;
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));
  const points: SpherePoint[] = [];

  for (let i = 0; i < COUNT; i++) {
    const y = 1 - (i / (COUNT - 1)) * 2;
    const r = Math.sqrt(1 - y * y);
    const theta = goldenAngle * i;
    points.push({
      x: Math.cos(theta) * r,
      y,
      z: Math.sin(theta) * r,
      tint:
        i % 11 === 0
          ? '255, 184, 238'
          : i % 5 === 0
            ? '240, 66, 255'
            : i % 7 === 0
              ? '138, 61, 255'
              : '255, 255, 255',
    });
  }

  let width = 0;
  let height = 0;
  let dpr = 1;
  let rotY = 0;
  const rotX = 0.28;
  let lastTime = performance.now();
  let rafId = 0;

  const resizeCanvas = () => {
    const rect = canvas.getBoundingClientRect();
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = rect.width;
    height = rect.height;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };

  const ro = new ResizeObserver(resizeCanvas);
  ro.observe(canvas);
  resizeCanvas();

  const renderSphere = (now: number) => {
    const dt = Math.min((now - lastTime) / 1000, 0.05);
    lastTime = now;

    if (!isReducedMotion) {
      rotY += dt * 0.28;
    }

    ctx.clearRect(0, 0, width, height);

    if (width > 0 && height > 0) {
      const cx = width / 2;
      const cy = height / 2;
      const radius = Math.min(width, height) * 0.43;
      const perspective = radius * 2.9;
      const cosY = Math.cos(rotY);
      const sinY = Math.sin(rotY);
      const cosX = Math.cos(rotX);
      const sinX = Math.sin(rotX);

      const projected: ProjectedPoint[] = [];
      for (let i = 0; i < points.length; i++) {
        const p = points[i];
        const x1 = p.x * cosY - p.z * sinY;
        const z1 = p.z * cosY + p.x * sinY;
        const y2 = p.y * cosX - z1 * sinX;
        const z2 = z1 * cosX + p.y * sinX;

        const scale = perspective / (perspective - z2 * radius);
        projected.push({
          sx: cx + x1 * radius * scale,
          sy: cy + y2 * radius * scale,
          normDepth: (z2 + 1) * 0.5,
          scale,
          z2,
          tint: p.tint,
        });
      }

      projected.sort((a, b) => a.z2 - b.z2);

      for (let i = 0; i < projected.length; i++) {
        const pt = projected[i];
        const alpha = 0.12 + pt.normDepth * 0.78;
        const dotR = (0.75 + pt.normDepth * 1.25) * pt.scale;
        ctx.beginPath();
        ctx.arc(pt.sx, pt.sy, dotR, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${pt.tint}, ${alpha.toFixed(3)})`;
        ctx.fill();
      }
    }

    rafId = requestAnimationFrame(renderSphere);
  };

  rafId = requestAnimationFrame(renderSphere);

  return () => {
    cancelAnimationFrame(rafId);
    ro.disconnect();
  };
}
