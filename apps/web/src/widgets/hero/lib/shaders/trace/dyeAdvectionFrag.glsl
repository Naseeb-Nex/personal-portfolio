// Semi-Lagrangian advection for the scalar dye field, decoupling velocity and dye texel sizes.
varying vec2 vUv;

uniform sampler2D u_tVelocity;
uniform sampler2D u_tSource;
uniform vec2 u_texelSize;
uniform vec2 u_velTexelSize;
uniform float u_dt;
uniform float u_dissipation;

vec4 bilerp(sampler2D sam, vec2 uv, vec2 tsize) {
  vec2 st = uv / tsize - 0.5;
  vec2 iuv = floor(st);
  vec2 fuv = fract(st);
  vec4 a = texture2D(sam, (iuv + vec2(0.5, 0.5)) * tsize);
  vec4 b = texture2D(sam, (iuv + vec2(1.5, 0.5)) * tsize);
  vec4 c = texture2D(sam, (iuv + vec2(0.5, 1.5)) * tsize);
  vec4 d = texture2D(sam, (iuv + vec2(1.5, 1.5)) * tsize);
  return mix(mix(a, b, fuv.x), mix(c, d, fuv.x), fuv.y);
}

void main() {
  vec2 vel = bilerp(u_tVelocity, vUv, u_velTexelSize).xy;
  vec2 coord = clamp(vUv - u_dt * vel * u_velTexelSize, 0.0, 1.0);
  vec4 result = bilerp(u_tSource, coord, u_texelSize);

  float decay = pow(u_dissipation, u_dt * 60.0);
  gl_FragColor = vec4(result.rgb * decay, 1.0);
}
