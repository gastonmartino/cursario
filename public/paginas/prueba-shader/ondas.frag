// Ondas sobre el plano del Arroyo del Rey: el puntero las genera; el tiempo
// las desplaza. Ejemplo del soporte de shaders (ver documentos/guía.md).
// @textura u_textura0 plano.webp

#ifdef GL_ES
precision mediump float;
#endif

uniform float u_time;
uniform vec2 u_resolution;
uniform vec2 u_mouse;
uniform sampler2D u_textura0;

void main() {
  vec2 st = gl_FragCoord.xy / u_resolution.xy;
  vec2 m = u_mouse / u_resolution;
  // Sin puntero todavía, las ondas salen del centro.
  if (u_mouse.x <= 0.0 && u_mouse.y <= 0.0) m = vec2(0.5);

  float d = distance(st, m);
  float onda = sin(d * 45.0 - u_time * 4.0) * 0.025 * smoothstep(0.45, 0.0, d);
  vec2 uv = st + normalize(st - m + 1e-5) * onda;

  vec3 color = texture2D(u_textura0, uv).rgb;
  // Un velo cobalto que respira.
  color = mix(color, vec3(0.0, 0.22, 0.66), 0.12 + 0.08 * sin(u_time * 0.8));
  gl_FragColor = vec4(color, 1.0);
}
