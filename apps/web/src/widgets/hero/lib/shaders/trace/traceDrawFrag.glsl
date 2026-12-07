// Buttermax DrawShader: packs exponential pointer trail (R) and advected fluid dye (G).
varying vec2 vUv;

uniform sampler2D u_tSource;
uniform sampler2D u_tDye;
uniform vec2 u_dyeTexelSize;
uniform vec2 u_mousePos;
uniform float u_aspectRatio;
uniform float u_size;
uniform float u_dotRadius;
uniform float u_trailDecay;
uniform float u_dt;

float sampleDye(vec2 uv) {
  vec2 st = uv / u_dyeTexelSize - 0.5;
  vec2 iuv = floor(st);
  vec2 fuv = fract(st);
  float a = texture2D(u_tDye, (iuv + vec2(0.5, 0.5)) * u_dyeTexelSize).r;
  float b = texture2D(u_tDye, (iuv + vec2(1.5, 0.5)) * u_dyeTexelSize).r;
  float c = texture2D(u_tDye, (iuv + vec2(0.5, 1.5)) * u_dyeTexelSize).r;
  float d = texture2D(u_tDye, (iuv + vec2(1.5, 1.5)) * u_dyeTexelSize).r;
  return mix(mix(a, b, fuv.x), mix(c, d, fuv.x), fuv.y);
}

void main() {
  float prevTrail = texture2D(u_tSource, vUv).r * pow(u_trailDecay, u_dt * 60.0);

  vec2 diff = vUv - u_mousePos;
  diff.x *= u_aspectRatio;
  float radius = max(u_size * u_dotRadius, 1e-5);
  float circle = u_size > 0.002 ? (1.0 - smoothstep(0.0, 1.0, length(diff) / radius)) : 0.0;

  float trail = min(circle + prevTrail, 1.5);
  float dye = sampleDye(vUv);

  gl_FragColor = vec4(trail, dye, 0.0, 1.0);
}
