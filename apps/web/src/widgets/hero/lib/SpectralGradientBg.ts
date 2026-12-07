/**
 * Spectral gradient WebGL background with Catmull-Rom bicubic interpolation
 * and organic continuous ambient flow (no mouse interaction), plus a 2D canvas fallback.
 */

export interface SpectralGradientBgOptions {
  canvas: HTMLCanvasElement;
  container: HTMLElement;
}

const GX = 32;
const GY = 22;
const BG_GAMMA = 1.35;
const BG_BRIGHTNESS = 0.40;

const GRID_RGB = new Uint8Array([
  2,3,24,2,3,24,1,3,24,2,3,24,2,3,24,2,4,25,3,5,26,4,6,27,4,6,27,5,7,28,5,7,28,6,8,28,6,8,29,6,8,29,6,8,29,6,8,30,6,8,31,6,8,31,6,8,30,6,8,29,5,8,29,5,7,29,4,6,28,3,5,26,2,4,24,1,3,23,0,2,23,0,2,22,0,2,22,0,2,23,0,2,23,1,3,23,
  2,3,24,1,3,24,1,3,24,2,3,24,2,4,25,3,5,26,4,7,28,5,8,29,7,9,30,8,10,31,8,10,33,8,10,34,9,11,34,9,11,34,9,11,35,9,11,36,10,11,37,10,11,37,10,11,37,10,11,38,10,11,38,9,11,37,8,10,36,8,10,34,7,9,33,6,8,31,4,6,29,4,6,27,3,5,26,2,4,25,1,3,24,1,3,24,
  1,3,24,1,3,24,1,3,24,2,3,25,3,4,25,4,6,27,5,8,28,6,9,30,8,10,32,9,11,34,10,12,37,11,12,39,11,12,40,12,13,41,12,13,41,12,13,42,13,14,42,13,14,43,13,14,44,13,14,45,13,14,45,13,14,44,12,14,43,12,13,43,11,12,41,10,12,40,10,11,38,9,10,36,7,9,34,6,8,31,4,6,29,3,5,27,
  2,3,24,1,3,24,1,3,24,2,3,25,3,4,26,4,6,27,6,8,29,7,10,32,9,11,35,11,12,38,12,13,41,13,14,43,13,14,45,14,15,46,14,15,47,15,16,48,15,16,48,16,16,49,16,16,50,17,16,51,17,16,51,17,16,51,16,16,51,16,16,50,16,16,50,16,15,48,15,15,48,14,15,47,13,14,45,12,13,43,11,12,41,9,11,38,
  2,3,24,1,3,24,1,3,24,2,3,24,3,4,25,4,6,27,6,8,30,9,10,35,11,12,39,13,14,43,14,15,45,15,16,47,16,16,50,17,17,51,18,17,52,18,18,54,19,18,55,19,18,56,20,18,57,22,18,58,22,18,59,22,18,60,22,18,61,22,18,60,22,18,59,22,18,59,21,18,58,20,18,56,19,17,55,18,17,54,18,17,53,17,16,51,
  1,3,24,1,3,24,2,3,24,2,3,24,3,4,25,5,6,28,8,9,33,10,12,39,13,14,44,15,16,47,16,17,50,17,18,52,18,18,55,20,19,57,22,19,59,22,20,61,23,20,63,26,20,66,28,21,69,29,21,72,29,21,74,30,21,74,29,21,74,29,21,72,28,21,71,28,20,70,27,20,69,26,20,67,25,20,65,25,19,65,24,19,64,23,19,63,
  1,3,24,1,3,24,2,3,24,3,3,24,4,5,26,6,7,31,10,10,37,13,13,43,15,15,47,17,17,52,19,18,55,21,19,59,22,20,63,25,21,66,27,21,68,28,21,70,30,22,75,33,23,81,34,23,83,33,23,82,32,22,79,29,21,74,27,21,70,25,20,66,23,19,63,22,18,62,21,18,61,21,18,60,21,18,59,20,18,58,19,17,57,19,17,56,
  2,3,24,2,3,24,2,3,24,2,3,25,4,5,28,8,8,34,12,12,41,15,14,47,18,17,52,20,18,57,23,20,63,26,21,69,29,22,75,32,23,80,33,23,80,33,23,81,34,24,84,35,24,85,33,23,81,29,21,75,25,19,68,22,18,61,20,18,58,19,18,57,18,17,55,17,16,54,16,16,52,15,15,50,15,15,48,14,15,47,13,15,45,12,14,45,
  2,3,24,2,3,24,2,3,24,2,4,25,5,6,30,9,10,37,13,14,45,18,16,51,21,18,57,25,20,65,29,22,73,33,23,82,38,25,90,39,26,94,39,25,91,37,25,88,34,24,84,32,22,80,28,20,74,25,19,68,24,19,66,26,20,68,28,21,73,27,21,71,22,19,64,18,17,56,16,16,51,16,16,51,18,16,55,18,16,54,18,16,54,18,16,55,
  1,3,24,1,3,24,1,3,24,3,4,26,6,7,31,11,11,40,15,15,49,20,18,56,25,20,65,31,23,76,36,25,86,40,26,95,43,27,101,43,27,101,41,26,96,39,25,91,36,24,86,33,22,82,32,22,82,37,23,88,45,26,100,51,29,109,46,28,103,32,23,81,21,19,62,19,18,56,22,18,61,28,19,72,35,21,84,39,22,91,42,24,96,44,25,100,
  1,3,24,1,3,24,1,3,24,3,5,26,7,8,32,12,12,43,18,16,53,23,19,62,30,23,75,38,26,90,44,28,101,48,29,108,48,30,110,47,29,108,44,27,103,44,27,101,46,28,103,49,28,107,57,31,120,73,37,141,84,41,155,74,37,143,46,28,102,26,20,69,23,19,64,30,21,75,41,24,93,51,26,110,59,28,123,64,30,132,67,32,139,69,32,142,
  2,3,24,1,3,24,2,3,24,4,5,26,8,9,33,14,13,45,20,17,57,27,21,70,36,26,88,46,30,105,53,32,117,56,32,121,55,32,122,53,31,120,53,31,118,58,32,123,69,36,136,83,41,153,102,48,175,121,57,195,114,53,189,72,37,138,35,23,84,28,20,72,37,23,87,50,27,110,63,30,129,71,33,143,76,35,151,79,36,157,80,37,159,81,37,160,
  2,3,24,1,3,24,2,4,24,4,6,27,9,10,36,16,14,49,23,19,64,32,23,81,44,28,101,55,33,121,63,36,133,66,36,138,65,36,137,66,36,138,70,37,142,80,40,154,98,47,173,121,57,196,147,71,217,159,78,226,124,60,194,62,33,123,35,23,85,41,25,94,57,29,120,71,33,142,80,36,156,85,38,163,88,40,168,88,42,170,87,42,170,86,43,169,
  1,3,24,1,3,24,2,4,24,4,6,28,10,11,38,18,16,53,26,20,70,37,25,90,50,31,113,64,36,135,74,40,149,78,41,155,79,41,156,83,42,160,91,45,169,106,51,184,127,61,203,154,76,223,181,94,237,181,96,236,123,62,192,60,32,123,46,26,105,60,30,125,76,35,149,87,39,166,93,42,175,96,44,179,95,45,180,92,47,178,88,48,175,85,48,172,
  2,3,24,1,3,24,1,3,24,4,6,28,10,10,39,19,16,55,29,21,74,41,27,97,56,34,123,71,40,146,83,45,162,89,47,171,94,48,176,100,50,182,112,55,192,128,63,207,150,75,223,177,93,236,201,114,244,191,110,239,125,67,198,72,36,144,66,32,135,81,37,154,95,42,173,102,46,185,104,49,190,102,50,189,96,51,184,88,51,176,81,51,169,76,51,164,
  2,3,24,1,3,24,1,3,24,3,5,27,9,9,37,18,16,54,30,22,75,43,28,101,59,36,128,76,43,153,91,49,173,101,53,185,109,56,192,116,59,200,127,64,209,142,73,220,164,86,232,188,105,241,211,127,246,199,123,242,138,79,214,98,49,179,93,44,172,103,48,184,111,52,195,113,56,199,109,57,197,100,56,188,86,53,173,73,50,156,64,47,144,59,45,138,
  1,3,24,1,3,24,1,3,24,2,4,26,6,7,33,15,13,47,26,20,69,41,27,96,57,36,126,76,45,154,94,53,178,108,59,194,118,63,204,126,67,212,136,72,220,149,80,227,167,92,235,190,111,242,213,135,246,208,139,244,157,102,230,125,71,212,119,62,205,119,63,205,116,64,203,111,65,199,104,64,193,92,61,178,74,54,156,58,47,134,49,42,121,44,38,112,
  1,3,24,1,3,24,1,3,24,2,3,25,4,4,28,9,9,38,20,16,57,35,25,86,52,34,117,70,43,147,89,53,173,107,61,193,121,67,206,130,71,216,139,76,224,149,83,230,163,92,234,182,109,239,205,132,243,216,150,245,184,132,238,141,100,225,122,83,214,111,77,204,101,74,194,99,75,190,98,75,186,87,69,173,70,59,151,56,50,131,46,43,116,40,37,104,
  1,3,24,1,3,24,1,3,24,1,3,24,2,3,24,4,5,28,12,11,43,27,20,71,43,30,103,59,38,131,76,48,156,93,56,179,110,64,196,123,71,209,133,76,220,143,82,227,153,89,231,166,100,235,186,120,239,208,145,243,209,155,243,177,137,235,141,113,220,120,99,208,111,94,200,109,93,197,104,90,191,93,81,177,77,68,158,61,55,135,48,44,116,38,36,100,
  1,3,24,1,3,24,1,3,24,1,3,24,1,3,24,2,3,24,5,6,29,15,12,47,29,22,76,44,31,105,58,39,130,72,47,151,87,55,170,103,63,187,117,70,203,128,76,214,137,82,222,146,89,227,160,102,232,181,124,236,203,150,240,205,158,241,185,148,236,163,133,227,147,122,219,134,113,210,119,102,197,100,87,179,80,71,156,61,55,130,45,41,105,33,31,87,
  2,3,24,2,3,24,1,3,24,2,3,24,1,3,24,1,3,23,2,3,24,5,5,29,13,11,44,26,19,68,39,28,96,51,35,119,62,42,137,74,49,153,88,56,170,102,64,188,114,72,202,125,78,213,134,86,220,149,101,225,174,125,231,196,149,237,197,157,237,182,148,231,162,133,220,141,117,205,118,99,185,93,80,161,70,62,135,50,45,107,35,32,84,24,23,66,
  2,3,24,2,3,24,2,3,24,1,3,24,2,3,24,2,3,24,1,2,23,0,1,20,0,2,19,6,6,30,20,15,57,33,25,86,43,31,106,49,36,118,57,40,133,70,48,152,86,58,173,101,67,192,112,74,205,121,81,212,142,100,219,172,129,228,188,148,231,181,146,224,160,131,210,133,110,189,104,87,163,77,65,134,53,46,104,33,31,78,21,20,59,13,13,46,
]);

const VS_SOURCE = `
  attribute vec2 a_pos;
  varying vec2 v_uv;
  void main() {
    v_uv = a_pos * 0.5 + 0.5;
    v_uv.y = 1.0 - v_uv.y;
    gl_Position = vec4(a_pos, 0.0, 1.0);
  }
`;

const FS_SOURCE = `
  precision highp float;
  varying vec2 v_uv;
  uniform sampler2D u_grid;
  uniform vec2 u_gridSize;
  uniform float u_time;

  vec4 crWeights(float t) {
    float t2 = t * t;
    float t3 = t2 * t;
    return vec4(
      0.5 * (-t + 2.0 * t2 - t3),
      0.5 * (2.0 - 5.0 * t2 + 3.0 * t3),
      0.5 * (t + 4.0 * t2 - 3.0 * t3),
      0.5 * (-t2 + t3)
    );
  }

  vec3 fetchGrid(float ix, float iy) {
    float cx = clamp(ix, 0.0, u_gridSize.x - 1.0);
    float cy = clamp(iy, 0.0, u_gridSize.y - 1.0);
    vec2 uv = vec2((cx + 0.5) / u_gridSize.x, (cy + 0.5) / u_gridSize.y);
    return texture2D(u_grid, uv).rgb;
  }

  void main() {
    // Futuristic precessing aurora warp & holographic wave flow (no mouse interaction)
    float t = u_time * 0.65;
    float angle = t * 0.22;
    vec2 dir = vec2(cos(angle), sin(angle));
    vec2 perp = vec2(-dir.y, dir.x);
    vec2 centered = v_uv - 0.5;
    float d1 = dot(centered, dir);
    float d2 = dot(centered, perp);

    vec2 drift = vec2(
      sin(t * 0.55) * 0.055 + sin(t * 0.31 + 1.2) * 0.025,
      cos(t * 0.48) * 0.048 + cos(t * 0.27) * 0.022
    );
    vec2 ribbon =
      dir * (sin(d2 * 5.2 - t * 1.15 + cos(d1 * 3.4 + t * 0.6) * 0.8) * 0.048) +
      perp * (cos(d1 * 4.6 + t * 0.95 + sin(d2 * 3.8 - t * 0.5) * 0.7) * 0.042);

    vec2 edgeFade = sin(v_uv * 3.14159265);
    float fade = edgeFade.x * edgeFade.y;
    vec2 uv = clamp(v_uv + (drift + ribbon) * (0.25 + 0.75 * fade), 0.0, 1.0);

    vec2 coord = uv * (u_gridSize - 1.0);
    vec2 base = min(floor(coord), u_gridSize - 2.0);
    vec2 f = coord - base;

    vec4 wx = crWeights(f.x);
    vec4 wy = crWeights(f.y);

    vec3 col = vec3(0.0);
    for (int j = -1; j <= 2; j++) {
      float wyj = (j == -1) ? wy.x : (j == 0) ? wy.y : (j == 1) ? wy.z : wy.w;
      vec3 rowCol =
        fetchGrid(base.x - 1.0, base.y + float(j)) * wx.x +
        fetchGrid(base.x + 0.0, base.y + float(j)) * wx.y +
        fetchGrid(base.x + 1.0, base.y + float(j)) * wx.z +
        fetchGrid(base.x + 2.0, base.y + float(j)) * wx.w;
      col += rowCol * wyj;
    }

    col = pow(max(col, vec3(0.0)), vec3(${BG_GAMMA.toFixed(2)})) * ${BG_BRIGHTNESS.toFixed(2)};

    // Traveling holographic energy wave & iridescent shimmer on lit spectral regions only
    float wavePhase = d1 * 4.8 - t * 1.35 + sin(d2 * 3.6 + t * 0.75) * 1.1;
    float wave = sin(wavePhase);
    float pulse = 0.85 + 0.17 * wave;
    float maxCh = max(col.r, max(col.g, col.b));
    float glow = smoothstep(0.03, 0.32, maxCh);
    vec3 shimmer = vec3(
      0.040 * sin(wavePhase + 0.4),
      0.018 * sin(wavePhase + 2.3),
      0.050 * cos(wavePhase + 0.9)
    ) * glow;
    col = col * pulse + shimmer;

    gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
  }
`;

function sampleGrid(ix: number, iy: number): [number, number, number] {
  const cx = Math.max(0, Math.min(GX - 1, ix));
  const cy = Math.max(0, Math.min(GY - 1, iy));
  const idx = (cy * GX + cx) * 3;
  return [
    GRID_RGB[idx] / 255,
    GRID_RGB[idx + 1] / 255,
    GRID_RGB[idx + 2] / 255,
  ];
}

function subdueChannel(value: number): number {
  return Math.pow(Math.max(0, value), BG_GAMMA) * BG_BRIGHTNESS;
}

function catmullRom(p0: number, p1: number, p2: number, p3: number, t: number): number {
  const t2 = t * t;
  const t3 = t2 * t;
  return 0.5 * (
    2 * p1 +
    (-p0 + p2) * t +
    (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 +
    (-p0 + 3 * p1 - 3 * p2 + p3) * t3
  );
}

/**
 * Renders the animated spectral mesh gradient onto a canvas element,
 * falling back to 2D Catmull-Rom interpolation if WebGL is unavailable.
 */
export class SpectralGradientBg {
  private canvas: HTMLCanvasElement;
  private container: HTMLElement;
  private rafId = 0;
  private isDisposed = false;
  private resizeObserver: ResizeObserver | null = null;
  private cleanupBackend: (() => void) | null = null;

  constructor(options: SpectralGradientBgOptions) {
    this.canvas = options.canvas;
    this.container = options.container;

    if (!this.initWebGL()) {
      this.initCanvas2DFallback();
    }
  }

  private getContainerSize(): { width: number; height: number } {
    return {
      width: Math.max(1, this.container.clientWidth || window.innerWidth),
      height: Math.max(1, this.container.clientHeight || window.innerHeight),
    };
  }

  private observeResize(onResize: () => void): () => void {
    if (typeof ResizeObserver !== 'undefined') {
      const observer = new ResizeObserver(onResize);
      observer.observe(this.container);
      this.resizeObserver = observer;
      return () => {
        observer.disconnect();
        if (this.resizeObserver === observer) {
          this.resizeObserver = null;
        }
      };
    }

    window.addEventListener('resize', onResize, { passive: true });
    return () => window.removeEventListener('resize', onResize);
  }

  private initWebGL(): boolean {
    const gl = this.canvas.getContext('webgl', {
      alpha: false,
      antialias: false,
      depth: false,
      stencil: false,
      preserveDrawingBuffer: true,
    });
    if (!gl) return false;

    const compile = (type: number, src: string): WebGLShader | null => {
      const shader = gl.createShader(type);
      if (!shader) return null;
      gl.shaderSource(shader, src);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        gl.deleteShader(shader);
        return null;
      }
      return shader;
    };

    const vs = compile(gl.VERTEX_SHADER, VS_SOURCE);
    const fs = compile(gl.FRAGMENT_SHADER, FS_SOURCE);
    if (!vs || !fs) {
      if (vs) gl.deleteShader(vs);
      if (fs) gl.deleteShader(fs);
      return false;
    }

    const prog = gl.createProgram();
    if (!prog) {
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      return false;
    }
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      gl.deleteProgram(prog);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      return false;
    }
    gl.useProgram(prog);

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW
    );
    const posLoc = gl.getAttribLocation(prog, 'a_pos');
    gl.enableVertexAttribArray(posLoc);
    gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, GX, GY, 0, gl.RGB, gl.UNSIGNED_BYTE, GRID_RGB);

    gl.uniform1i(gl.getUniformLocation(prog, 'u_grid'), 0);
    gl.uniform2f(gl.getUniformLocation(prog, 'u_gridSize'), GX, GY);
    const uTimeLoc = gl.getUniformLocation(prog, 'u_time');

    const resizeGL = () => {
      if (this.isDisposed) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const { width, height } = this.getContainerSize();
      const w = Math.max(1, Math.floor(width * dpr));
      const h = Math.max(1, Math.floor(height * dpr));
      if (this.canvas.width !== w || this.canvas.height !== h) {
        this.canvas.width = w;
        this.canvas.height = h;
      }
      gl.viewport(0, 0, w, h);
    };

    const drawFrame = (timeSec: number) => {
      gl.uniform1f(uTimeLoc, timeSec);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
    };

    const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    const stopResize = this.observeResize(() => {
      resizeGL();
      if (reduceMotion && !this.isDisposed) {
        drawFrame(0);
      }
    });

    resizeGL();

    if (reduceMotion) {
      drawFrame(0);
    } else {
      const startMs = performance.now();
      const animateGL = (nowMs: number) => {
        if (this.isDisposed) return;
        drawFrame((nowMs - startMs) * 0.001);
        this.rafId = window.requestAnimationFrame(animateGL);
      };
      this.rafId = window.requestAnimationFrame(animateGL);
    }

    this.cleanupBackend = () => {
      stopResize();
      if (buf) gl.deleteBuffer(buf);
      if (tex) gl.deleteTexture(tex);
      gl.deleteProgram(prog);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
    };

    return true;
  }

  private initCanvas2DFallback(): void {
    const ctx = this.canvas.getContext('2d');
    if (!ctx) return;

    const render2D = () => {
      if (this.isDisposed) return;
      const { width: w, height: h } = this.getContainerSize();
      this.canvas.width = w;
      this.canvas.height = h;
      const imgData = ctx.createImageData(w, h);
      const data = imgData.data;

      const rowR = [0, 0, 0, 0];
      const rowG = [0, 0, 0, 0];
      const rowB = [0, 0, 0, 0];

      for (let y = 0; y < h; y++) {
        const v = (h > 1 ? y / (h - 1) : 0) * (GY - 1);
        const iy = Math.min(GY - 2, Math.floor(v));
        const fy = v - iy;

        for (let x = 0; x < w; x++) {
          const u = (w > 1 ? x / (w - 1) : 0) * (GX - 1);
          const ix = Math.min(GX - 2, Math.floor(u));
          const fx = u - ix;

          for (let j = 0; j < 4; j++) {
            const c0 = sampleGrid(ix - 1, iy - 1 + j);
            const c1 = sampleGrid(ix, iy - 1 + j);
            const c2 = sampleGrid(ix + 1, iy - 1 + j);
            const c3 = sampleGrid(ix + 2, iy - 1 + j);
            rowR[j] = catmullRom(c0[0], c1[0], c2[0], c3[0], fx);
            rowG[j] = catmullRom(c0[1], c1[1], c2[1], c3[1], fx);
            rowB[j] = catmullRom(c0[2], c1[2], c2[2], c3[2], fx);
          }

          const r = subdueChannel(catmullRom(rowR[0], rowR[1], rowR[2], rowR[3], fy));
          const g = subdueChannel(catmullRom(rowG[0], rowG[1], rowG[2], rowG[3], fy));
          const b = subdueChannel(catmullRom(rowB[0], rowB[1], rowB[2], rowB[3], fy));

          const p = (y * w + x) * 4;
          data[p] = Math.max(0, Math.min(255, Math.round(r * 255)));
          data[p + 1] = Math.max(0, Math.min(255, Math.round(g * 255)));
          data[p + 2] = Math.max(0, Math.min(255, Math.round(b * 255)));
          data[p + 3] = 255;
        }
      }

      ctx.putImageData(imgData, 0, 0);
    };

    const stopResize = this.observeResize(render2D);
    render2D();
    this.cleanupBackend = stopResize;
  }

  dispose(): void {
    this.isDisposed = true;
    if (this.rafId) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = 0;
    }
    if (this.cleanupBackend) {
      this.cleanupBackend();
      this.cleanupBackend = null;
    }
  }
}
