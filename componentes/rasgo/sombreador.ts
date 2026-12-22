// O papel é desenhado pela placa de vídeo. São dois desenhos:
// FOLHA: a folha com os buracos, a fibra branca na beirada, as sombras e a tira que a pessoa está puxando.
// PECA: cada pedaço solto, uma malha que dobra, gira e vem na direção da tela.

export const MAX_RASGOS = 6;
/** Colunas da tabela de linhas. Cada rasgo usa duas filas. A última fila é a moldura que sobra no fim. */
export const COLUNAS = 1024;
export const FILAS = MAX_RASGOS * 2 + 1;

const COMUM = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D;
uniform vec2 uTela;       // tamanho em pixels de CSS
uniform float uDensidade; // pixels reais por pixel de CSS
uniform float uE;         // escala do papel
uniform float uAlcance;   // comprimento que as colunas de um rasgo cobrem
uniform sampler2D uPapel, uDobras, uGrao, uLinhas;
uniform vec2 uImagem;
uniform vec3 uAvesso;
const vec3 FIBRA = vec3(.985, .968, .93);
const vec3 SOMBRA = vec3(.06, .02, .05);
float cobre(float d){ return clamp(d / max(1.1 * uE, 1. / uDensidade) + .5, 0., 1.); }
float suave(float x){ return 1. / (1. + exp(-1.7 * x)); }
float grao(vec2 p){ return texture(uGrao, p / 128.).r + .5 * texture(uGrao, p / 61. + .37).r - .75; }
vec4 linha(float x, float ate, int fila){
  float u = clamp(x / ate, 0., 1.) * ${COLUNAS - 1}.; float i = floor(u);
  return mix(texelFetch(uLinhas, ivec2(i, fila), 0), texelFetch(uLinhas, ivec2(min(i + 1., ${COLUNAS - 1}.), fila), 0), u - i);
}
vec3 papel(vec2 p){
  float k = max(uTela.x / uImagem.x, uTela.y / uImagem.y);
  return texture(uPapel, (p - uTela * .5) / (uImagem * k) + .5).rgb;
}
float dobras(vec2 p){ return texture(uDobras, p / (vec2(376., 752.) * uE)).r - .5; }
`;

export const VERTICE_FOLHA = `#version 300 es
in vec2 a; void main(){ gl_Position = vec4(a, 0., 1.); }`;

export const FOLHA = `${COMUM}
out vec4 saida;
const int T = ${MAX_RASGOS};
uniform int uQuantos;
uniform vec4 uRasgo[T];  // de onde começa (x, y) e para onde vai (x, y)
uniform vec2 uFaixa[T];  // do lado mais baixo ao mais alto da tira
uniform vec4 uDobra[T];  // até onde rasgou, raio da tira (0 = já saiu), inclinação, meio da tira
uniform vec4 uPuxo;      // o papel estica um pouco: x, y do lugar e x, y do puxão
uniform int uModo;       // 0 = folha, 1 = só o papel, sem sombra, 2 = só a moldura do fim

vec3 cor; float alfa;
void por(vec3 c, float a){ cor = c * a + cor * (1. - a); alfa = a + alfa * (1. - a); }

// Distância até o buraco mais perto. Positiva no papel, negativa no buraco.
// x: contorno exato, y: até onde vai a estampa (depois dela aparece a fibra branca).
vec2 campo(vec2 p, bool macio){
  vec2 f = vec2(1e4);
  for (int i = 0; i < uQuantos; i++) {
    vec2 r = p - uRasgo[i].xy, dir = uRasgo[i].zw, lado = vec2(-dir.y, dir.x);
    float u = dot(r, dir), v = dot(r, lado), folga = 70. * uE;
    if (u < -folga || v < uFaixa[i].x - folga || v > uFaixa[i].y + folga) continue;
    float preso = -1e4;
    if (uDobra[i].y > 0.) {
      float c = cos(uDobra[i].z), s = sin(uDobra[i].z); vec2 n = -vec2(c * dir.x - s * dir.y, s * dir.x + c * dir.y);
      preso = 3. * uE - dot(r - dir * uDobra[i].x - lado * uDobra[i].w, n);
    }
    vec4 k = linha(u, uAlcance, i * 2);
    if (macio) { f.x = min(f.x, max(max(k.z - v, v - k.w), max(-u, preso))); continue; }
    vec4 w = linha(u, uAlcance, i * 2 + 1);
    f = min(f, vec2(max(max(k.x - v, v - k.y), max(-u, preso)), max(max(k.x - v - w.x, v - k.y - w.y), max(-u - 2. * uE, preso))));
  }
  if (uModo == 2) {
    vec4 m = linha(p.x, uTela.x, ${FILAS - 1});
    float d = macio ? max(m.z - p.y, p.y - m.w) : max(m.x - p.y, p.y - m.y);
    f = min(f, vec2(d, d - 5. * uE - 9. * uE * abs(grao(vec2(p.x / (26. * uE), 3.)))));
  }
  return f;
}

// A tira dobrada para trás, presa na folha pela dobra.
void tira(int i, vec2 p){
  float r = uDobra[i].y, E = uE; vec2 dir = uRasgo[i].zw, lado = vec2(-dir.y, dir.x), o = uRasgo[i].xy;
  float c = cos(uDobra[i].z), sn = sin(uDobra[i].z); vec2 n = -vec2(c * dir.x - sn * dir.y, sn * dir.x + c * dir.y);
  vec2 eixo = o + dir * uDobra[i].x + lado * uDobra[i].w;
  float d = dot(p - eixo, n);
  if (d > r + 60. * E) return;
  float t = clamp(d / r, 0., 1.), as = asin(t);
  if (d >= 0. && d <= r) { // subindo
    vec2 q = p + (r * as - d) * n - o; float u = dot(q, dir), v = dot(q, lado);
    vec4 k = linha(u, uAlcance, i * 2), w = linha(u, uAlcance, i * 2 + 1);
    float dd = min(min(v - k.x, k.y - v) - 1.5 * E, u);
    por(mix(FIBRA, papel(q + o), cobre(dd - w.y * .4)) * (1.02 - .62 * t * t), cobre(dd));
  }
  { // sombra da tira na folha
    vec2 z = p - vec2(-6., 20.) * E; float e = dot(z - eixo, n);
    float s = e > 0. ? r * (3.14159 - asin(clamp(e / r, 0., 1.))) : 3.14159 * r - e;
    vec2 q = z + (s - e) * n - o; float u = dot(q, dir), v = dot(q, lado); vec4 k = linha(u, uAlcance, i * 2); float g = 17. * E;
    por(SOMBRA, .6 * suave((r - e) / g) * suave((v - k.z) / g) * suave((k.w - v) / g) * suave(u / g));
  }
  if (d <= r) { // deitada por cima, mostrando o avesso
    float s = d > 0. ? r * (3.14159 - as) : 3.14159 * r - d;
    vec2 q = p + (s - d) * n - o; float u = dot(q, dir), v = dot(q, lado);
    vec4 k = linha(u, uAlcance, i * 2), w = linha(u, uAlcance, i * 2 + 1);
    float dd = min(min(v - k.x, k.y - v) - 1.5 * E, u), h = clamp(d / r, -1., 1.);
    float luz = d > 0. ? 1.12 - .5 * h * h + .1 * exp(-pow((h - .35) / .18, 2.))
                       : 1.12 - .16 * clamp(-d / (3.2 * r), 0., 1.) + .05 * sin(clamp(-d / (2.2 * r), 0., 3.) * 2.2);
    vec3 a = uAvesso * (1. + dobras(q + o) + .04 * grao(p * 1.3));
    por(mix(FIBRA * .98, a, cobre(dd - w.x * .4 - 1.5 * E)) * luz, cobre(dd));
  }
}

void main(){
  vec2 p = vec2(gl_FragCoord.x, uTela.y * uDensidade - gl_FragCoord.y) / uDensidade;
  float E = uE; cor = vec3(0.); alfa = 0.;
  vec2 longe = p - uPuxo.xy; vec2 q = p - uPuxo.zw * exp(-dot(longe, longe) / (2. * pow(150. * E, 2.)));
  float fz = grao(p / (5. * E)) * 2.6 * E;
  vec2 f = campo(q, false) + fz;
  float acima = campo(q - vec2(0., 13. * E), true).x;
  if (uModo != 1) por(SOMBRA, clamp(.58 * suave(acima / (13. * E)) + .33 * suave((f.x + 3. * E) / (3.5 * E)), 0., .8));
  float beira = exp(-abs(f.x) / (16. * E)), sinal = clamp((acima - f.x) / (13. * E), -1., 1.);
  vec3 c = mix(FIBRA * (1. + .12 * grao(p / (3. * E))), papel(q), cobre(f.y));
  por(c * (1. - beira * (.03 + .13 * sinal)), cobre(f.x));
  if (uModo == 0) for (int i = 0; i < uQuantos; i++) if (uDobra[i].y > 0.) tira(i, q);
  saida = vec4(min(cor, vec3(alfa)), alfa);
}`;

export const VERTICE_PECA = `#version 300 es
precision highp float;
in vec2 a;
uniform vec2 uTela;
uniform vec4 uRasgo;            // de onde sai e para onde aponta
uniform vec4 uCaixa;            // começo, fim, lado baixo e lado alto
uniform vec3 uCurva;            // onde dobra, raio e quanto dobra
uniform mat3 uGiro;
uniform vec3 uPivo, uMove, uCamera; // câmera: x, y e distância
uniform vec2 uDesvio;           // deslocamento da sombra
out vec2 vMat, vLocal; out vec3 vN, vPos;
void main(){
  float u = mix(uCaixa.x, uCaixa.y, a.x), v = mix(uCaixa.z, uCaixa.w, a.y);
  float s = max(uCurva.x - u, 0.), f = min(s / uCurva.y, uCurva.z), resto = max(0., s - uCurva.y * uCurva.z);
  float x = u > uCurva.x ? u : uCurva.x - uCurva.y * sin(f) - resto * cos(f);
  float z = uCurva.y * (1. - cos(f)) + resto * sin(f);
  vec2 dir = uRasgo.zw, lado = vec2(-dir.y, dir.x);
  vec3 P = uGiro * (vec3(uRasgo.xy + dir * x + lado * v, z) - uPivo) + uPivo + uMove;
  vN = uGiro * vec3(dir * sin(f), cos(f));
  if (uDesvio.y > 0.) { P.xy += uDesvio * (1. + max(P.z, 0.) * .012); P.z = 0.; }
  vPos = P; vLocal = vec2(u, v); vMat = uRasgo.xy + dir * u + lado * v;
  float w = 1. - P.z / uCamera.z;
  vec2 t = uCamera.xy * w + (P.xy - uCamera.xy);
  gl_Position = vec4(t.x / uTela.x * 2. - w, w - t.y / uTela.y * 2., clamp(-P.z / 6000., -1., 1.) * w, w);
}`;

export const PECA = `${COMUM}
in vec2 vMat, vLocal; in vec3 vN, vPos; out vec4 saida;
uniform vec3 uCamera;
uniform vec2 uDesvio;
uniform int uFila;       // fila das linhas do rasgo, ou -1 quando é um gomo da explosão
uniform vec4 uGomo;      // os dois ângulos do gomo e a semente de cada lado
uniform vec2 uMeio;      // centro da explosão
uniform float uForca;    // a sombra some quando o pedaço se afasta
uniform sampler2D uAssada; // a folha como ela estava na hora de explodir
float lado(float ang, float semente, vec2 r){
  float q = length(r), onda = (grao(vec2(q / (30. * uE), semente * 17.)) * 34. + grao(vec2(q / (7. * uE), semente * 31.)) * 9.) * uE;
  return cos(ang) * r.y - sin(ang) * r.x + onda * min(1., q / (70. * uE));
}
void main(){
  float d, dentro; vec3 frente; float a = 1.;
  if (uFila >= 0) {
    vec4 k = linha(vLocal.x, uAlcance, uFila), w = linha(vLocal.x, uAlcance, uFila + 1);
    d = min(min(vLocal.y - k.x, k.y - vLocal.y) - 1.5 * uE, vLocal.x);
    dentro = d - w.x * .4 - 1.5 * uE; frente = papel(vMat);
  } else {
    vec2 r = vMat - uMeio; vec4 m = linha(vMat.x, uTela.x, ${FILAS - 1});
    d = min(min(lado(uGomo.x, uGomo.z, r), -lado(uGomo.y, uGomo.w, r)), min(vMat.y - m.x, m.y - vMat.y));
    dentro = d - (3. + 8. * abs(grao(vMat / (24. * uE)))) * uE;
    vec4 f = texture(uAssada, vec2(vMat.x / uTela.x, 1. - vMat.y / uTela.y));
    a = (vMat.x < 0. || vMat.y < 0. || vMat.x > uTela.x || vMat.y > uTela.y) ? 0. : f.a; frente = f.rgb / max(f.a, .01);
  }
  if (uDesvio.y > 0.) { saida = vec4(SOMBRA, 1.) * .34 * uForca * suave(d / (9. * uE)) * a; return; }
  a *= cobre(d);
  if (a < .02) discard;
  vec3 N = normalize(vN), olho = normalize(vec3(uCamera.xy, uCamera.z) - vPos);
  bool direita = dot(N, olho) > 0.; if (!direita) N = -N;
  vec3 luz = normalize(vec3(-.4, -.6, .8));
  float difusa = .6 + .46 * max(0., dot(N, luz)), brilho = pow(max(0., dot(N, normalize(luz + olho))), 26.);
  vec3 c = direita ? frente : uAvesso * (1. + dobras(vMat) + .04 * grao(vMat * 1.3));
  c = mix(FIBRA, c, cobre(dentro)) * difusa + brilho * (direita ? .05 : .09);
  saida = vec4(min(c, vec3(1.)) * a, a);
}`;
