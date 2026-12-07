// Maps tDraw (R = pointer trail, G = fluid dye) into smooth Future-spectrum contours.
uniform sampler2D u_tDraw;
uniform float u_time;

varying vec2 v_uv;

// Cubic Hermite helper (smootherstep) for ultra-smooth gradient transitions
float smootherstep(float edge0, float edge1, float x) {
  float t = clamp((x - edge0) / (edge1 - edge0), 0.0, 1.0);
  return t * t * t * (t * (t * 6.0 - 15.0) + 10.0);
}

// Matches --gradient-spectrum-text in global.css: #FFB8EE, #F042FF, #8A3DFF
vec3 futureSpectrum(float t) {
  float p = fract(t);
  vec3 cPink = vec3(1.000, 0.722, 0.933);         // #FFB8EE
  vec3 cMagenta = vec3(0.941, 0.259, 1.000);      // #F042FF
  vec3 cFutureViolet = vec3(0.541, 0.239, 1.000); // #8A3DFF

  if (p < 0.3333) return mix(cPink, cMagenta, smootherstep(0.0, 0.3333, p));
  if (p < 0.6667) return mix(cMagenta, cFutureViolet, smootherstep(0.3333, 0.6667, p));
  return mix(cFutureViolet, cPink, smootherstep(0.6667, 1.0, p));
}

void main() {
  vec2 draw = texture2D(u_tDraw, v_uv).rg;
  float trail = draw.r;
  float dye = draw.g;
  float field = clamp(trail + dye, 0.0, 1.5);

  if (field <= 0.02) {
    discard;
  }

  vec3 cWhite = vec3(1.000); // #FFFFFF pure white center

  float spectrumPhase = u_time * 0.24 + v_uv.x * 0.85 + sin(v_uv.y * 5.0 + trail * 10.0 + dye * 10.0) * 0.14;
  vec3 outerSpectrum = futureSpectrum(spectrumPhase) * 0.72;
  vec3 midSpectrum = futureSpectrum(spectrumPhase + 0.14) * 0.92;

  float midMix = smootherstep(0.12, 0.52, field);
  float coreMix = smootherstep(0.52, 0.92, field);

  vec3 color = mix(outerSpectrum, midSpectrum, midMix);
  color = mix(color, cWhite, coreMix);

  // ~80% opacity on pink/violet Future spectrum body and white center
  float spectrumAlpha = smootherstep(0.02, 0.32, field) * 0.80;
  float alpha = mix(spectrumAlpha, 0.80, coreMix);

  gl_FragColor = vec4(color, alpha);
}
