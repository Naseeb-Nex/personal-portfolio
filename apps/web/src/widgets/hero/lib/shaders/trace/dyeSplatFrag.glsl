// Buttermax-style capsule dye splat with (1 - cubicOut) radial falloff.
uniform sampler2D u_tTarget;
uniform float u_aspectRatio;
uniform vec2 u_splatPosition;
uniform vec2 u_prevPoint;
uniform float u_splatRadius;
uniform float u_splatStrength;

varying vec2 vUv;

void main() {
  vec2 uv = vUv;
  vec2 a = u_prevPoint;
  vec2 b = u_splatPosition;

  uv.x *= u_aspectRatio;
  a.x *= u_aspectRatio;
  b.x *= u_aspectRatio;

  vec2 ab = b - a;
  float t = clamp(dot(uv - a, ab) / max(dot(ab, ab), 1e-6), 0.0, 1.0);
  float dist = length(uv - (a + t * ab));

  float normDist = clamp(dist / max(u_splatRadius, 1e-4), 0.0, 1.0);
  float falloff = pow(1.0 - normDist, 3.0);

  float base = texture2D(u_tTarget, vUv).r;
  float nextDye = min(base + falloff * u_splatStrength, 1.25);

  gl_FragColor = vec4(nextDye, nextDye, nextDye, 1.0);
}
