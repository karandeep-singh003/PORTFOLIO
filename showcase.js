// Interactive work section. Plain JavaScript and WebGL, no libraries.
// Each room starts only when it is close to the viewport and pauses when it leaves.
(() => {
const q = (s, el = document) => el.querySelector(s), qa = (s, el = document) => [...el.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const near = (el, fn, margin = '900px') => {
  const io = new IntersectionObserver(e => { if (e.some(x => x.isIntersecting)) { io.disconnect(); fn(); } }, {rootMargin: margin});
  io.observe(el);
};
// rAF loop that runs only while `el` is on screen, not covered by the next card, and `tick` returns true
function loop(el, tick) {
  let id = 0, seen = false, last = 0;
  const run = t => {
    id = 0;
    const dt = Math.min(.034, (t - last) / 1000 || .016); last = t;
    if (tick(dt, t / 1000) && seen && !el.under) id = requestAnimationFrame(run);
  };
  const wake = () => { if (!id && seen && !el.under) id = requestAnimationFrame(run); };
  el.addEventListener('uncover', wake);
  new IntersectionObserver(e => { seen = e[e.length - 1].isIntersecting; wake(); }).observe(el);
  return wake;
}
function program(gl, vs, fs) {
  const p = gl.createProgram();
  for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
    const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s));
    gl.attachShader(p, s);
  }
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p));
  const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
  for (let i = 0; i < n; i++) { const name = gl.getActiveUniform(p, i).name; u[name] = gl.getUniformLocation(p, name); }
  return {p, u};
}

/* ---------------------------------------------------------------- Stacked cards */
// Every card stays put while the next one slides over it, and dims as it goes under.
const stack = [['.haul', '#baaz', '#mj'], ['.roofs', '#mj', '#baby'], ['.pour', '#baby', '#risham'], ['.suits', '#risham', '#beast']].map(([p, m, n]) => ({panel: q(p), marker: q(m), next: q(n)}));
(function cards() {
  let waiting = false;
  function update() {
    waiting = false;
    for (const {panel, marker, next} of stack) {
      const after = next.getBoundingClientRect().top, held = getComputedStyle(panel).position === 'sticky', was = panel.under;
      panel.edge = held ? after : Infinity;                                                         // anything below this line is hidden by the next card
      panel.under = held && after <= 0;
      if (held) panel.style.setProperty('--shade', (clamp(1 - after / Math.min(innerHeight, panel.offsetHeight)) * .42).toFixed(3));
      if (was && !panel.under) panel.dispatchEvent(new Event('uncover'));
      if (panel === stack[0].panel) { const top = marker.getBoundingClientRect().top; if (top < innerHeight && after > 0) panel.style.setProperty('--approach', 42 * clamp(top / innerHeight) ** 2 + '%'); }   // the truck rolls in
    }
  }
  const refresh = () => { if (!waiting) { waiting = true; requestAnimationFrame(update); } };
  addEventListener('scroll', refresh, {passive: true}); addEventListener('resize', refresh); addEventListener('pageshow', refresh);
  const measure = new ResizeObserver(list => { for (const {target} of list) target.style.setProperty('--h', target.offsetHeight + 'px'); refresh(); });
  for (const {panel, marker, next} of stack) {
    panel.classList.add('card'); measure.observe(panel);
    panel.addEventListener('focusin', e => {                                                        // never leave keyboard focus hidden under the next card
      if (!e.target.matches(':focus-visible')) return;
      const r = e.target.getBoundingClientRect(), box = panel.getBoundingClientRect();
      if (r.bottom <= Math.min(next.getBoundingClientRect().top, innerHeight) && r.top >= 0) return;
      const start = marker.getBoundingClientRect().top + scrollY, spare = Math.max(0, panel.offsetHeight - innerHeight);
      scrollTo({top: start + clamp(r.top - box.top + r.height / 2 - innerHeight / 2, 0, spare), behavior: 'instant'});
    });
  }
  update();
})();

/* ---------------------------------------------------------------- BAAZ: road film */
(function film() {
  const movie = q('#movie'), video = q('video', movie);
  q('.watch').onclick = () => {
    movie.showModal();
    if (!video.hasAttribute('src')) video.src = 'assets/baaz-film.mp4';
    video.currentTime = 0; video.play().catch(() => {});                                          // native controls remain available
  };
  q('button', movie).onclick = () => movie.close();
  movie.onclick = e => { if (e.target === movie) movie.close(); };
  movie.onclose = () => video.pause();
})();

/* ---------------------------------------------------------------- MJ: six flavours, one per scroll step */
(function flavours() {
  const room = q('.roofs'), marker = q('#mj'), road = q('.road'), slot = q('.slot', room), taste = q('.taste', room), title = q('b', taste), note = q('p', taste), [base, wipe] = qa('.paint i', room),
    kites = qa('.row .kite', room), cans = qa('.row .can', room), lines = qa('.row line', room), picks = qa('.flavours button', room);
  const ALL = 6, tall = matchMedia('(max-width:900px) and (orientation:portrait)');
  const LIST = [                                                                                    // name, note, background, text: from the MJ site
    ['Mango Chilli', 'Ripe mango first, then the red chilli you shake on at the cart. The heat turns up late and leaves early.', '#d42a17', '#ffffff'],
    ['Jamun Black Salt', 'Dark, sharp and a little dry on the tongue, with a pinch of kala namak that makes you go back and check.', '#c9b4ea', '#2b0f4a'],
    ['Kinnow Ginger', 'Winter orange with the peel left on. Then ginger, straight to the back of the throat.', '#1547c0', '#ffffff'],
    ['Kokum Lime', 'Sour from both ends. Kokum takes the low notes, lime takes the high ones, and nobody sings the middle.', '#c9e265', '#4a0820'],
    ['Pineapple Mint', 'Sweet, sharp, then cold. The mint arrives at the end and opens every window in the house.', '#ffd62e', '#06402c'],
    ['Rose Cardamom', 'Smells like a cousin’s wedding and drinks like a soda. Cardamom keeps the rose from getting carried away.', '#0e5a45', '#ffffff'],
    [title.textContent, note.textContent, '#1565c8', '#ffffff']];
  const FLY = [.5, .92, .66, 1, .58, .84];                                                          // how high each kite flies in the last row
  const smooth = v => { v = clamp(v); return v * v * (3 - 2 * v); }, mix = (a, b, t) => a + (b - a) * t;
  let g = null, p = calm.matches ? ALL : 0, goal = p, shown = -1, painted = -1;

  function measure() {
    const b = room.getBoundingClientRect(), s = slot.getBoundingClientRect(); if (!s.width) return;
    const small = tall.matches, L = s.left - b.left, T = s.top - b.top, H = s.height, W = s.width;
    const h = small ? Math.min(H * .84, W * 1.05) : Math.min(H * .8, W * .78), lane = W * (small ? .96 : .94) / 6, rh = Math.min(lane * .93 / .4186, H * .6), kw = Math.min(lane * 1.02, H * .3);
    g = {W: b.width, H: b.height, cx: L + W * (small ? .5 : .48), floor: T + H * (small ? .9 : .92), h, gap: W * (small ? .56 : .5), big: small ? Math.min(h * 1.22, W * 1.06, H * .89) : h * 1.22, L: L + W * (small ? .02 : .01), lane, rh, kw, top: T + kw * .6,
      small, rowFloor: small ? T + Math.min(H * .97, H * .5 + (rh + kw * 1.9) / 2) : T + H * .96, sky: small ? kw * .75 : Infinity};
    const w = taste.getBoundingClientRect(), y = g.floor - g.h / 2;
    g.reach = Math.max(g.cx, g.W - g.cx) + Math.max(y, g.H - y);                                      // how far the new colour has to travel: over the whole card, and to the words
    g.words = (Math.abs(g.cx - (w.left - b.left + w.width * .5)) + Math.abs(y - (w.top - b.top + w.height * .6))) / g.reach;
    for (const c of cans) c.style.width = h * .4186 + 'px';                                          // drawn at full size, then only scaled down
    for (const k of kites) k.style.width = g.big + 'px';
    painted = -1; wake();
  }
  function say(i) {
    if (i === shown) return;
    shown = i; const [name, text, bg, on] = LIST[i];
    title.textContent = name; note.textContent = text; room.style.setProperty('--on', on); room.style.setProperty('--off', bg);
    picks.forEach((b, n) => b.setAttribute('aria-pressed', n === i));
  }
  function paint() {                                                                                // the next colour opens as a kite shape from behind the can
    if (Math.abs(p - painted) < .0004) return;
    painted = p; const i = Math.min(ALL, Math.floor(p + .0005)), t = p - i, y = g.floor - g.h / 2, r = g.reach * smooth(t);
    base.style.background = LIST[i][2]; wipe.style.visibility = t > .001 ? 'visible' : 'hidden';
    if (t > .001) { wipe.style.background = LIST[i + 1][2]; wipe.style.clipPath = `polygon(${g.cx}px ${y - r}px,${g.cx + r}px ${y}px,${g.cx}px ${y + r}px,${g.cx - r}px ${y}px)`; }
  }
  function draw(t) {
    const q5 = Math.min(p, 5), still = calm.matches ? 0 : 1;
    for (let i = 0; i < 6; i++) {
      const d = i - q5, r = smooth((p - 5) * 1.5 - Math.abs(i - 5) * .1), wait = clamp(d), gone = smooth(-d);
      // the can: big in the middle, half size while waiting on the right, drops away when its turn is over
      let s = mix(1, .5, smooth(wait)), x = g.cx + Math.max(0, d) * g.gap - gone * (g.small ? g.cx + g.h * .4 : g.h * .12), y = g.floor - g.h * s / 2 + (g.small ? 0 : gone * (g.H - g.floor + g.h * 1.25)), a = -gone * 16 + Math.sin(Math.PI * wait) * 7;
      const rs = g.rh / g.h, rx = g.L + g.lane * (i + .5), ry = g.rowFloor - g.rh / 2;
      s = mix(s, rs, r); x = mix(x, rx, r); y = mix(y, ry, r); a = mix(a, 0, r);
      cans[i].style.transform = `translate(${(x - g.h * .2093).toFixed(1)}px,${(y - g.h / 2).toFixed(1)}px) rotate(${a.toFixed(2)}deg) scale(${s.toFixed(4)})`;
      // its kite: behind the can, small on a thread while waiting, up and away afterwards
      const lid = y - g.h * s / 2, sw = still * Math.sin(t * (.8 + i * .07) + i * 1.7), small = g.kw / g.big;
      let ks = mix(1, small, smooth(wait)), kx = mix(g.cx, x, smooth(wait)) - (g.small ? gone * (g.cx + g.big * .75) : 0) + sw * g.kw * .05, ky = mix(g.floor - g.h * .47, lid - g.kw * 1.05, smooth(wait)) - (g.small ? 0 : gone * (g.floor + g.big * .8)), ka = sw * 3 + gone * 20;
      const space = Math.min(g.sky, g.rowFloor - g.rh - g.kw * .75 - g.top), fy = g.rowFloor - g.rh - g.kw * .75 - Math.max(0, space) * FLY[i];
      ks = mix(ks, small, r); kx = mix(kx, rx + sw * g.kw * .1, r); ky = mix(ky, fy, r); ka = mix(ka, sw * 7, r);
      kites[i].style.transform = `translate(${(kx - g.big / 2).toFixed(1)}px,${(ky - g.big * .55).toFixed(1)}px) rotate(${ka.toFixed(2)}deg) scale(${ks.toFixed(4)})`;
      const l = lines[i], on = Math.max(r > .6 ? (r - .6) / .4 : 0, d > .7 && r < .01 ? (Math.min(1, d) - .7) / .3 : 0);
      l.style.opacity = on; if (on) { l.setAttribute('x1', x); l.setAttribute('y1', lid + 3); l.setAttribute('x2', kx); l.setAttribute('y2', ky); }
    }
  }
  let size = 1;                                                                                       // pixels of scroll per flavour
  const wake = loop(room, (dt, t) => {
    if (!g) return false;
    if (!calm.matches) { const s = clamp(-marker.getBoundingClientRect().top / size, 0, ALL), i = Math.floor(s); goal = Math.min(ALL, i + smooth((s - i - .22) / .56)); p += (goal - p) * (1 - Math.exp(-dt * 11)); if (Math.abs(goal - p) < .0006) p = goal; } else p = goal;
    const i0 = Math.min(ALL, Math.floor(p + .0005)); const k = smooth(p - i0) - g.words; say(i0 + (k > 0));
    taste.style.opacity = p - i0 < .001 ? 1 : clamp(Math.abs(k) / .14).toFixed(3); taste.style.transform = p - i0 < .001 ? '' : `translateY(${(clamp(1 - Math.abs(k) / .14) * (k > 0 ? 22 : -14)).toFixed(1)}px)`;   // the words change while the new colour passes them
    paint(); draw(t);
    return !calm.matches;                                                                             // the kites keep moving in the air
  });
  picks.forEach((b, i) => b.addEventListener('click', () => {
    if (calm.matches) { goal = i; wake(); } else scrollTo({top: marker.getBoundingClientRect().top + scrollY + i * size + (i === ALL ? size * .1 : 0), behavior: 'smooth'});
  }));
  const fit = () => { size = road.offsetHeight / 6.5 || 1; measure(); };
  room.classList.add('live'); say(Math.round(p)); fit();
  near(room, () => { for (const i of qa('img', room)) i.loading = 'eager'; new ResizeObserver(fit).observe(slot); addEventListener('resize', fit); });
})();

/* ---------------------------------------------------------------- Baby's Art Room: fill the 3D copy of a real piece */
(function resin() {
  const room = q('.pour'), bench = q('.bench'), mould = q('.mould'), canvas = q('canvas', mould), piece = q('.piece'), cups = qa('.cups button');
  const button = q('.reveal'), label = q('.piece-name'), stick = q('.stick'), tips = qa('img', stick);
  const FLY = ['peacock', 'Midnight Glow Butterfly'];
  const PIECES = [['ocean', 'Moss Ocean Island'], ['rose', 'Rose Garden Round Table'], ['sapphire', 'Sapphire Gold Geode'], FLY,
    ['river', 'Turtle & Stingray River Table'], [...FLY, 'the artist chose peacock green']];
  let choice = 0, api = null, busy = 0;
  function show(on, x, y) {
    if (x !== undefined) { mould.style.setProperty('--x', x * 100 + '%'); mould.style.setProperty('--y', y * 100 + '%'); }
    const [, name, note] = PIECES[choice]; if (on) rest();
    mould.classList.toggle('set', on);
    button.setAttribute('aria-pressed', on);
    button.textContent = on ? 'Back to the pour' : 'Show the real piece';
    label.textContent = on ? name + (note ? `, ${note}` : '') : room.classList.contains('full') ? 'Filled. Now see the real one.' : name;
    piece.alt = on ? `${name}, handmade resin by the artist` : '';
  }
  label.textContent = PIECES[0][1];
  // ---- the stir stick: rests on the bench, dips in the chosen cup, follows the hand
  function move(cx, cy, held, turn = 28) {
    const b = bench.getBoundingClientRect();
    stick.classList.toggle('held', held);
    stick.style.setProperty('--dx', cx - b.left - stick.offsetLeft + 'px'); stick.style.setProperty('--dy', cy - b.top - stick.offsetTop + 'px');
    stick.style.setProperty('--turn', turn + 'deg');
  }
  function rest() { stick.classList.remove('held'); for (const v of ['--dx', '--dy', '--turn']) stick.style.removeProperty(v); }
  const tint = i => tips.forEach((t, k) => t.classList.toggle('on', k === i));
  const wait = ms => new Promise(r => setTimeout(r, ms));
  async function choose(i, all) {
    cups.forEach((b, k) => b.setAttribute('aria-pressed', k === i));
    const mine = ++busy; choice = i; room.classList.remove('full'); show(false);
    setTimeout(() => { if (mine === busy) piece.src = `assets/piece-${PIECES[i][0]}.webp`; }, calm.matches ? 0 : 420);
    if (api) api.empty(i);
    if (calm.matches) { tint(i); if (api) api.fill(); return; }
    const r = cups[i].getBoundingClientRect(); move(r.left + r.width / 2, r.top + r.height / 2, false);
    await wait(430); if (mine !== busy) return; tint(i);
    await wait(260); if (mine !== busy) return;
    if (!api) return rest();
    if (all) { rest(); api.fill(); } else api.invite();
  }
  button.onclick = () => show(!mould.classList.contains('set'));
  cups.forEach((c, i) => c.onclick = e => choose(i, e.detail === 0));                             // keyboard: pour the whole piece
  const plain = () => { api = null; mould.classList.add('stirred'); show(true); button.hidden = true; cups.forEach(c => c.addEventListener('click', () => show(true))); };
  near(room, () => {
    for (const n of new Set(PIECES.map(p => p[0]))) new Image().src = `assets/piece-${n}.webp`;
    const s = document.createElement('script'); s.src = 'assets/clones.js'; s.onerror = plain;
    s.onload = async () => {
      try { const m = {}; await Promise.all(Object.entries(window.resinClones).map(async ([n, v]) => {
        m[n] = await Promise.all(v.map(src => { const i = new Image(); i.src = src; return i.decode().then(() => i); })); }));
        api = make(m); } catch (e) { console.warn(e); }
      if (!api) plain(); else if (calm.matches) api.fill();
    };
    document.head.append(s);
  }, '1400px');

  function make(maps) {
    const gl = canvas.getContext('webgl2', {alpha: true, antialias: false, premultipliedAlpha: true});
    if (!gl || !(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'))) return null;
    const vs = `#version 300 es
      in vec2 a; out vec2 uv; void main(){uv=a*.5+.5;gl_Position=vec4(a,0.,1.);}`;
    // xy = how far the pigment has travelled, zw = velocity
    const sim = program(gl, vs, `#version 300 es
      precision highp float; in vec2 uv; out vec4 o; uniform sampler2D s; uniform vec2 at,force; uniform float dt;
      void main(){
        vec2 v=texture(s,uv).zw; vec2 from=uv-v*dt; vec4 c=texture(s,from); vec2 e=vec2(1.5/320.,0.);
        c=mix(c,.25*(texture(s,from+e)+texture(s,from-e)+texture(s,from+e.yx)+texture(s,from-e.yx)),.16);   // thick liquid: neighbours drag each other
        vec2 vel=c.zw*exp(-1.5*dt);
        vec2 r=uv-at; float k=.0050; float g=exp(-dot(r,r)/(2.*k)); float x=force.x*r.y-force.y*r.x;
        vel+=g*vec2(force.x-x*r.y/k,force.y+x*r.x/k);          // divergence-free push: resin swirls instead of tearing
        vel*=smoothstep(.5,.46,max(abs(uv.x-.5),abs(uv.y-.5)));
        o=vec4((c.xy-v*dt)*exp(-.10*dt),vel);
      }`);
    // x = how much resin has been poured here; it creeps outward and is held back by rims, veins, moss and wood
    const wet = program(gl, vs, `#version 300 es
      precision highp float; in vec2 uv; out vec4 o; uniform sampler2D h,m; uniform vec2 at; uniform float add,level;
      void main(){
        float me=texture(m,uv).r, c=texture(h,uv).x, f=0.; vec2 px=vec2(2.2/320.,0.);
        for(int i=0;i<4;i++){ vec2 q=uv+(i<2?px.xy:px.yx)*(i%2==0?1.:-1.); f+=(texture(h,q).x-c)*min(me,texture(m,q).r); }
        vec2 r=uv-at; c+=.21*f+add*exp(-dot(r,r)/.0024)*step(.35,me);
        c=mix(c,max(c,1.),level*step(.2,me)); o=vec4(min(c,1.7),0.,0.,1.);
      }`);
    const look = program(gl, vs, `#version 300 es
      precision highp float; in vec2 uv; out vec4 o; uniform sampler2D s,h,base,m; uniform int kind;
      float r1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
      float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(r1(i),r1(i+vec2(1,0)),f.x),mix(r1(i+vec2(0,1)),r1(i+vec2(1,1)),f.x),f.y);}
      float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<5;i++){v+=a*n(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return v;}
      float glitter(vec2 p){vec2 q=p*105.,i=floor(q);float a=r1(i);vec2 c=.25+.5*vec2(r1(i+7.),r1(i+13.));return step(.80,a)*smoothstep(.20,.10,length(q-i-c))*(.35+.65*r1(i+3.));}
      vec3 pigment(vec2 p,vec2 near,vec2 at,out float metal){                          // near: follows the stir less, so fine detail survives
        float k=float(kind);
        vec2 w=vec2(fbm(p*2.6+k*7.),fbm(p*2.6+vec2(5.2,1.3)+k*3.));
        float f=fbm(p*2.+w*2.1+k*11.), b=fbm(mix(p,near,.6)*3.8-w*2.7+4.), t=smoothstep(.22,.78,f);
        float ridge=1.-abs(2.*fbm(near*4.8+w*3.0+2.)-1.), fine=1.-abs(2.*fbm(near*12.+w*4.)-1.);
        float vein=1.-smoothstep(.004,.026,abs(b-.5)), lace=smoothstep(.80,.99,ridge)*(.35+.65*smoothstep(.62,.97,fine))*smoothstep(.36,.60,w.x+.12);
        float glint=glitter(at); vec3 c; metal=0.;
        if(kind==0){ c=mix(vec3(.01,.13,.50),vec3(.02,.46,.80),t); c=mix(c,vec3(.16,.78,.84),smoothstep(.55,.9,t)); c=mix(c,vec3(.94,.98,1.),clamp(lace*.9+vein*.3,0.,.9)); }
        else if(kind==1){ float ring=.5+.5*sin(length(fract(near*5.+w*.9)-.5)*34.+f*9.);
          c=mix(vec3(.34,.0,.08),vec3(.76,.04,.24),t); c=mix(c,vec3(.96,.46,.60),smoothstep(.5,.95,t)*.85); c=mix(c,vec3(.98,.66,.74),ring*.22); c=mix(c,vec3(1.,.86,.90),lace*.55); }
        else if(kind==2){ c=mix(vec3(.01,.03,.20),vec3(.03,.18,.58),t); c=mix(c,vec3(.16,.44,.84),smoothstep(.6,.95,t)); c=mix(c,vec3(.80,.90,1.),lace*.6); metal=vein*glint; }
        else if(kind==3){ float d=length((at-vec2(.505,.45))*vec2(1.,1.05))+(f-.5)*.26;
          c=mix(vec3(.80,.84,.78),vec3(.62,.74,.20),smoothstep(.05,.15,d)); c=mix(c,vec3(.10,.46,.42),smoothstep(.16,.26,d)); c=mix(c,vec3(.02,.14,.20),smoothstep(.28,.42,d));
          c=mix(c,vec3(.75,.88,.82),lace*.35); metal=glint*.8*smoothstep(.62,.35,d); c=mix(c,vec3(.93,.97,.95),metal); metal=0.; }
        else if(kind==4){ c=mix(vec3(.20,.40,.47),vec3(.42,.66,.74),t); c=mix(c,vec3(.66,.87,.93),smoothstep(.52,.95,t)); c=mix(c,vec3(.95,.99,1.),clamp(lace*.8+vein*.25,0.,.85)); }   // sampled from the real river table
        else { c=mix(vec3(.12,.02,.30),vec3(.36,.10,.66),t); c=mix(c,vec3(.74,.46,.94),smoothstep(.55,.95,t)); c=mix(c,vec3(.97,.84,1.),lace*.65); c=mix(c,vec3(.98,.92,1.),glint*.6); }
        return mix(c,mix(vec3(.66,.40,.10),vec3(1.,.84,.46),n(near*70.)),clamp(metal,0.,1.));
      }
      void main(){
        vec4 bg=texture(base,uv); vec3 c=bg.rgb; vec4 mk=texture(m,uv); float lum=dot(c,vec3(.3,.59,.11));
        float edge=min(min(uv.x,1.-uv.x),min(uv.y,1.-uv.y)), alpha=smoothstep(0.,.05,edge);
        float hold=mk.r*smoothstep(.30,.46,lum-1.6*max(0.,abs(c.r-c.b)-.10));                 // moss strands and rims stay in front of the resin
        float thick=texture(h,uv).x+(n(uv*26.)-.5)*.05, wetness=smoothstep(.10,.135,thick), body=hold*wetness;
        if(body>.003){
          vec4 d=texture(s,uv); vec2 seed=vec2(3.1), p=uv+d.xy*.8+seed, near=uv+d.xy*.38+seed; float metal;
          vec3 e=pigment(p,near,uv+d.xy*.25,metal);
          float px=1./320.;
          vec2 gx=texture(s,uv+vec2(px,0)).xy-texture(s,uv-vec2(px,0)).xy, gy=texture(s,uv+vec2(0,px)).xy-texture(s,uv-vec2(0,px)).xy;
          vec2 slope=clamp(vec2(length(gx)*sign(gx.x),length(gy)*sign(gy.y))*1.6,-.2,.2)+(vec2(n(uv*6.+d.xy*3.),n(uv*6.+9.+d.xy*3.))-.5)*.05;
          vec2 dh=vec2(texture(h,uv+vec2(px,0)).x-texture(h,uv-vec2(px,0)).x,texture(h,uv+vec2(0,px)).x-texture(h,uv-vec2(0,px)).x);
          vec2 dm=vec2(texture(m,uv+vec2(px*2.,0)).g-texture(m,uv-vec2(px*2.,0)).g,texture(m,uv+vec2(0,px*2.)).g-texture(m,uv-vec2(0,px*2.)).g);
          vec2 tilt=-dh*(1.-smoothstep(.12,.5,thick))*3.-dm*.55;                                // rounded wet front, small meniscus at every wall
          e*=clamp(lum/.735,.45,1.12)*(1.-.35*(1.-smoothstep(.12,.24,thick)));
          float spec=pow(clamp(dot(normalize(vec3(tilt+slope*.25,.42)),normalize(vec3(-.55,.60,.72))),0.,1.),26.);
          vec2 r=uv+slope-vec2(.36,.70); r=mat2(.8,.6,-.6,.8)*r;
          float win=smoothstep(.012,0.,max(abs(r.x)-.075,abs(r.y)-.05))*smoothstep(.0,.005,abs(r.x))*smoothstep(.0,.005,abs(r.y));
          float sheen=pow(clamp(1.-length(uv+slope*2.-vec2(.30,.76))*1.15,0.,1.),3.);
          e+=(1.-e)*(win*.26+sheen*.12+spec*.5);
          c=mix(c,e,body);
        }
        o=vec4(c*alpha,alpha);
      }`);
    const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const all = [sim, wet, look];
    for (const k of all) { gl.bindAttribLocation(k.p, 0, 'a'); gl.linkProgram(k.p); for (const name in k.u) k.u[name] = gl.getUniformLocation(k.p, name); }
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    const N = 320;
    const settings = () => { for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, b); };
    const pair = () => [0, 1].map(() => {
      const t = gl.createTexture(), f = gl.createFramebuffer();
      gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, N, N, 0, gl.RGBA, gl.HALF_FLOAT, null); settings();
      gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
      if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) throw Error('float target unavailable');
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      return {t, f};
    });
    const flow = pair(), film = pair(), G = 36, scratch = document.createElement('canvas'), sx = scratch.getContext('2d', {willReadFrequently: true});
    scratch.width = scratch.height = G;
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    const upload = im => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, im); settings(); return t; };
    const kits = {};
    for (const [name, [base, mask]] of Object.entries(maps)) {
      sx.drawImage(mask, 0, 0, G, G); const px = sx.getImageData(0, 0, G, G).data;
      kits[name] = {base: upload(base), mask: upload(mask), cells: Array.from({length: G * G}, (_, i) => px[i * 4] > 120)};
    }
    let kind = 0, kit = kits.ocean, done = new Uint8Array(G * G), level = 0, energy = 0, hand = null, demo = 0, last = null, inviting = !calm.matches, touched = false, turn = 0;
    const queue = [], bind = (unit, t) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); };
    function step(at, force, dt, add) {
      gl.viewport(0, 0, N, N);
      gl.useProgram(sim.p); gl.bindFramebuffer(gl.FRAMEBUFFER, flow[1].f); bind(0, flow[0].t);
      gl.uniform2f(sim.u.at, ...at); gl.uniform2f(sim.u.force, ...force); gl.uniform1f(sim.u.dt, dt); gl.drawArrays(gl.TRIANGLES, 0, 3); flow.reverse();
      gl.useProgram(wet.p); gl.bindFramebuffer(gl.FRAMEBUFFER, film[1].f); bind(0, film[0].t); bind(1, kit.mask);
      gl.uniform1i(wet.u.h, 0); gl.uniform1i(wet.u.m, 1); gl.uniform2f(wet.u.at, ...at); gl.uniform1f(wet.u.add, add); gl.uniform1f(wet.u.level, level);
      gl.drawArrays(gl.TRIANGLES, 0, 3); film.reverse();
    }
    function mark([x, y]) {
      const R = .07 * G, cx = x * G, cy = (1 - y) * G;
      for (let j = Math.max(0, cy - R | 0); j < Math.min(G, cy + R + 1); j++) for (let i = Math.max(0, cx - R | 0); i < Math.min(G, cx + R + 1); i++) if (Math.hypot(i + .5 - cx, j + .5 - cy) < R) done[j * G + i] = 1;
    }
    function finished() { let a = 0, b = 0; kit.cells.forEach((c, i) => { if (c) { a++; b += done[i]; } }); return b / a > .72; }
    function fill() { level = calm.matches ? 1 : .012; energy = 1.4; mould.classList.add('stirred'); room.classList.add('full'); inviting = false;
      if (!mould.classList.contains('set')) label.textContent = 'Filled. Now see the real one.'; wake(); }
    // marble the pigment before anything is poured, so the first drop already swirls
    const churn = t => [.5 + .33 * Math.cos(t * 2.3) * Math.cos(t * .41), .5 + .33 * Math.sin(t * 2.3)];
    for (let i = 0; i < 120; i++) { const a = churn(i / 30), b = churn((i + 1) / 30); step(b, [(b[0] - a[0]) * 2.4, (b[1] - a[1]) * 2.4], .016, 0); }
    // a first pour on open areas of each piece, as an invitation
    const PATH = {ocean: [[.24, .60], [.40, .66], [.52, .52], [.44, .40]], rose: [[.62, .64], [.70, .50], [.60, .36], [.72, .30]], sapphire: [[.42, .82], [.56, .78], [.70, .64], [.76, .50]],
      peacock: [[.26, .74], [.34, .64], [.42, .56], [.30, .50]], river: [[.64, .84], [.60, .66], [.66, .50], [.52, .44]]};
    function along(t) { const p = PATH[PIECES[kind][0]], f = clamp(t) * (p.length - 1), i = Math.min(p.length - 2, f | 0), k = f - i, e = k * k * (3 - 2 * k); return [p[i][0] + (p[i + 1][0] - p[i][0]) * e, p[i][1] + (p[i + 1][1] - p[i][1]) * e + Math.sin(t * 26) * .018]; }
    const screen = ([x, y]) => { const r = mould.getBoundingClientRect(); return [r.left + x * r.width, r.top + (1 - y) * r.height]; };
    function stroke(p) {
      if (last) { const d = [p[0] - last[0], p[1] - last[1]], n = clamp(Math.ceil(Math.hypot(...d) / .02), 1, 5);
        for (let i = 1; i <= n; i++) queue.push([[last[0] + d[0] * i / n, last[1] + d[1] * i / n], [d[0] / n * 2.3, d[1] / n * 2.3], .30]); }
      else queue.push([p, [0, 0], .5]);
      mark(p); last = p; energy = 1;
    }
    const wake = loop(room, dt => {
      if (inviting && !touched && mould.classList.contains('ready')) {
        const r = mould.getBoundingClientRect();
        if (demo > 0 || r.top + r.height * .5 < innerHeight) {                                     // wait until the piece is really in view
          demo += dt / 2.6; const p = along(demo); stroke(p); move(...screen(p), demo > .06);
          if (demo >= 1) { inviting = false; last = null; rest(); }
        }
      }
      if (hand) { queue.push([hand, [0, 0], .07]); energy = 1; }                                  // holding still keeps pouring
      const jobs = queue.splice(0, 6); if (!jobs.length) jobs.push([[-9, -9], [0, 0], 0]);
      for (const [at, f, add] of jobs) step(at, f, dt / jobs.length, add);
      energy *= .988;
      const size = Math.min(1000, Math.round(canvas.clientWidth * Math.min(devicePixelRatio, 1.6)));
      if (canvas.width !== size) canvas.width = canvas.height = size;
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, size, size); gl.useProgram(look.p);
      bind(0, flow[0].t); bind(1, film[0].t); bind(2, kit.base); bind(3, kit.mask);
      ['s', 'h', 'base', 'm'].forEach((k, i) => gl.uniform1i(look.u[k], i)); gl.uniform1i(look.u.kind, kind);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      return energy > .02 || queue.length > 0 || (inviting && !touched);
    });
    const spot = e => { const r = mould.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, 1 - (e.clientY - r.top) / r.height]; };
    const follow = e => { if (!calm.matches && !mould.classList.contains('set')) { move(e.clientX, e.clientY, true); mould.style.cursor = 'none'; } };
    mould.addEventListener('pointerdown', e => {
      if (e.button) return;
      const p = spot(e); touched = true; inviting = false; busy++; tint(choice); mould.classList.add('stirred'); mould.setPointerCapture(e.pointerId);
      if (mould.classList.contains('set')) return show(false, p[0], 1 - p[1]);
      hand = p; last = null; stroke(p); follow(e); wake();
    });
    mould.addEventListener('pointermove', e => {
      if (e.pointerType === 'mouse' && !(inviting && !touched)) follow(e);
      if (!hand) return;
      follow(e); hand = spot(e); stroke(hand);
      if (queue.length > 30) queue.splice(0, queue.length - 30);
      if (!level && finished()) fill();
      wake();
    });
    for (const t of ['pointerup', 'pointercancel']) mould.addEventListener(t, e => { hand = last = null; if (e.pointerType !== 'mouse') rest(); });
    mould.addEventListener('pointerleave', () => { if (!hand && !(inviting && !touched)) rest(); mould.style.cursor = ''; });
    canvas.addEventListener('webglcontextlost', () => show(true));
    new ResizeObserver(wake).observe(canvas);
    mould.classList.add('ready'); wake();
    return {
      fill,
      empty(i) {
        const mine = ++turn; mould.classList.remove('ready'); queue.length = 0; hand = last = null; inviting = false;
        setTimeout(() => {
          if (mine !== turn) return;
          kind = i; kit = kits[PIECES[i][0]]; done.fill(0); level = calm.matches ? 1 : 0; gl.clearColor(0, 0, 0, 0);
          for (const t of film) { gl.bindFramebuffer(gl.FRAMEBUFFER, t.f); gl.clear(gl.COLOR_BUFFER_BIT); }
          energy = 1; wake(); mould.classList.add('ready');
        }, calm.matches ? 0 : 320);
      },
      invite() { touched = false; demo = 0; inviting = true; energy = 1; wake(); }
    };
  }
})();

/* ---------------------------------------------------------------- Risham: cloth on a rail */
(function closet() {
  const room = q('.suits'), box = q('.closet'), canvas = q('canvas', box), wall = q('.wall'), holder = q('.hangers'), shades = q('.shadows');
  const title = q('.tag b'), text = q('.tag p span');
  const LOOKS = [
    ['Punjabi suits', 'Patiala pleats, dupattas full of colour'], ['Pakistani suits', 'Long kameez, sweeping dupattas'],
    ['Lucknowi chikankari', 'Shadow-work embroidery, soft as mulmul'], ['Sharara and gharara', 'Flared, festive, made to twirl'],
    ['Anarkali suits', 'Floor-sweeping kalis, a royal flare'], ['Jaipuri cotton prints', 'Hand-block prints, everyday ease']];
  const COUNT = LOOKS.length;
  let current = 2;
  const mod = (a, n) => ((a % n) + n) % n;
  function announce() { title.textContent = LOOKS[current][0]; text.textContent = LOOKS[current][1]; }
  announce();
  let go = step => { current = mod(current + step, COUNT); announce(); qa('.looks li')[current].scrollIntoView({block: 'nearest', inline: 'center'}); };
  qa('.tag button').forEach(b => b.onclick = () => go(+b.dataset.step));
  const plain = why => { if (why) console.warn(why); box.classList.remove('live'); wall.style.backgroundImage = 'none'; box.classList.add('plain'); };
  near(room, () => {
    const s = document.createElement('script'); s.src = 'assets/looks.js';
    s.onerror = () => plain('looks.js missing');
    s.onload = () => Promise.all([...window.rishamLooks, window.rishamWeave].map(src => { const i = new Image(); i.src = src; return i.decode().then(() => i); }))
      .then(make).catch(plain);
    document.head.appendChild(s);
  }, '1200px');

  function make(images) {
    const weave = images.pop();
    const gl = canvas.getContext('webgl', {alpha: true, antialias: true, premultipliedAlpha: true});
    if (!gl) return plain('WebGL unavailable');
    const {p, u} = program(gl, `
      attribute vec3 pos,normal; attribute vec2 uv; uniform vec2 view; uniform vec3 shift; varying vec3 n; varying vec2 t;
      void main(){ vec2 q=pos.xy+shift.xy; float w=1.-pos.z*.0006; n=normal; t=uv;
        gl_Position=vec4((q.x/view.x*2.-1.)*w,(1.-q.y/view.y*2.)*w,-pos.z*.0005,w); }`, `
      precision highp float; varying vec3 n; varying vec2 t; uniform sampler2D img,thread; uniform float lit,shade;
      void main(){
        if(shade>0.){ gl_FragColor=vec4(.15,0.,.055,1.)*shade; return; }
        vec3 N=normalize(n); if(N.z<0.)N=-N;
        vec3 c=texture2D(img,t).rgb;
        float d=dot(N,normalize(vec3(-.55,-.35,.76)));
        float w=texture2D(thread,t*vec2(4.,6.67)).r*2.-1.;                                     // the Blender weave, threads catch the light on folds
        float weave=1.+w*(.24+.30*(1.-max(d,0.)));
        float hem=smoothstep(.0,.004,t.x)*smoothstep(1.,.996,t.x)*smoothstep(1.,.9975,t.y);
        float gloss=pow(max(0.,dot(reflect(vec3(0.,0.,-1.),N),normalize(vec3(-.6,-.3,.72)))),14.);
        c=c*(.38+.80*max(d,0.))*weave*mix(.72,1.,hem)+gloss*(.09+.08*w);
        gl_FragColor=vec4(c*lit,1.);
      }`);
    gl.useProgram(p);
    const threads = gl.createTexture(); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, threads);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, weave); gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.uniform1i(u.thread, 1); gl.activeTexture(gl.TEXTURE0);
    const textures = images.map(im => {
      const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, im);
      for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, b);
      return t;
    });
    const C = 15, R = 24, P = C * R;                                                            // cloth grid
    const uv = new Float32Array(P * 2), index = [];
    for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) {
      uv.set([c / (C - 1), r / (R - 1)], (r * C + c) * 2);
      if (r < R - 1 && c < C - 1) { const i = r * C + c; index.push(i, i + 1, i + C, i + 1, i + C + 1, i + C); }
    }
    const attr = (name, size, data, usage) => {
      const b = gl.createBuffer(), l = gl.getAttribLocation(p, name);
      gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, usage);
      gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, size, gl.FLOAT, false, 0, 0); return b;
    };
    const normals = new Float32Array(P * 3);
    attr('uv', 2, uv, gl.STATIC_DRAW);
    const nBuf = attr('normal', 3, normals, gl.DYNAMIC_DRAW), pBuf = attr('pos', 3, normals, gl.DYNAMIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(index), gl.STATIC_DRAW);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

    let W = 0, H = 0, cw = 0, ch = 0, top = 0, gap = 0, unit = 0;
    let offset = current, target = current, grab = null, drag = null, wind = 0, busy = 2;
    const cloths = LOOKS.map((_, i) => {
      const [img, dim] = [['hanger', holder], ['hanger-shadow', shades]].map(([n, to]) => { const m = new Image(); m.src = `assets/${n}.webp`; m.alt = ''; to.append(m); return m; });
      return {i, img, dim, x: 0, pos: new Float32Array(P * 3), old: new Float32Array(P * 3)};
    });
    const place = i => { let d = mod(i - offset + COUNT / 2, COUNT) - COUNT / 2; return W / 2 + d * gap; };
    const pin = (c, col) => c.x + (col / (C - 1) - .5) * cw * .965;                                // slightly gathered, so folds form
    const fold = col => Math.sin(col / (C - 1) * Math.PI * 5) * cw * .017;
    const sag = col => { const e = Math.abs(col / (C - 1) * 2 - 1); return e > .72 ? 0 : cw * .022 * (1 - (e / .72) ** 2); };   // held by two clips
    function hang(c) {
      for (let r = 0; r < R; r++) for (let k = 0; k < C; k++) {
        const i = (r * C + k) * 3; c.pos[i] = pin(c, k); c.pos[i + 1] = top + r / (R - 1) * ch; c.pos[i + 2] = fold(k);
      }
      c.old.set(c.pos);
    }
    function size() {
      const w = box.clientWidth, h = box.clientHeight; if (!w || !h) return;
      W = w; H = h;
      ch = Math.min(h * .70, w * 1.16); cw = ch * .6; gap = cw * 1.22;
      unit = cw / 3.2;                                                                            // Blender units to pixels
      const drop = unit * 1.12, rod = Math.min(unit * 1.38, Math.max(unit * .5, (h - ch - drop) * .5));  // rod height on the wall
      top = rod + drop;
      const across = Math.max(unit * 24, W);
      wall.style.backgroundImage = 'url(assets/wall.webp)';
      wall.style.backgroundSize = `${across}px ${unit * 14}px`; wall.style.backgroundPosition = `${(W - across) / 2}px ${rod - unit * 1.4}px`;
      cloths.forEach(c => { c.img.style.width = c.dim.style.width = unit * 4.8 + 'px'; c.x = place(c.i); hang(c); });
      const d = Math.min(devicePixelRatio, 2); H = h + Math.min(cw * .36, 130); canvas.style.height = H + 'px'; canvas.width = w * d; canvas.height = H * d;   // room for the shadow below
      gl.viewport(0, 0, canvas.width, canvas.height); gl.uniform2f(u.view, W, H); busy = 2;
    }
    const restX = () => cw / (C - 1), restY = () => ch / (R - 1);
    function link(a, i, j, rest) {
      i *= 3; j *= 3;
      const x = a[j] - a[i], y = a[j + 1] - a[i + 1], z = a[j + 2] - a[i + 2], l = Math.hypot(x, y, z) || 1, k = (l - rest) / l * .5;
      a[i] += x * k; a[i + 1] += y * k; a[i + 2] += z * k; a[j] -= x * k; a[j + 1] -= y * k; a[j + 2] -= z * k;
    }
    function simulate(c, dt, time) {
      const a = c.pos, o = c.old, g = ch * 4.2 * dt * dt, rx = restX(), ry = restY(), diag = Math.hypot(rx, ry);
      for (let i = C; i < P; i++) {
        const k = i * 3, r = (i / C | 0) / R, breeze = Math.sin(time * 1.5 + i % C * .55 + r * 4 + c.i * 2) * ch * .32 * r * dt * dt;
        for (let m = 0; m < 3; m++) {
          const v = (a[k + m] - o[k + m]) * .982; o[k + m] = a[k + m];
          a[k + m] += v + (m === 1 ? g : m === 2 ? breeze : wind * r * dt * dt);
        }
      }
      for (let it = 0; it < 7; it++) {
        for (let r = 0; r < R; r++) for (let k = 0; k < C; k++) {
          const i = r * C + k;
          if (k < C - 1) link(a, i, i + 1, rx);
          if (r < R - 1) { link(a, i, i + C, ry); if (k < C - 1) { link(a, i, i + C + 1, diag); link(a, i + 1, i + C, diag); } }
        }
        for (let k = 0; k < C; k++) { a[k * 3] = pin(c, k); a[k * 3 + 1] = top + sag(k); a[k * 3 + 2] = fold(k); }
        if (grab && grab.c === c) { const k = grab.i * 3; const hx = pin(c, grab.i % C), hy = top + (grab.i / C | 0) / (R - 1) * ch, m = cw * .42;
          a[k] += (clamp(grab.x, hx - m, hx + m) - a[k]) * .2; a[k + 1] += (clamp(grab.y, hy - m, hy + m * .4) - a[k + 1]) * .2; a[k + 2] += (ch * .09 - a[k + 2]) * .2; }
      }
    }
    function paint(c) {
      const a = c.pos;
      for (let r = 0; r < R; r++) for (let k = 0; k < C; k++) {
        const i = (r * C + k) * 3, l = (r * C + Math.max(0, k - 1)) * 3, e = (r * C + Math.min(C - 1, k + 1)) * 3, t = (Math.max(0, r - 1) * C + k) * 3, b = (Math.min(R - 1, r + 1) * C + k) * 3;
        const ax = a[e] - a[l], ay = a[e + 1] - a[l + 1], az = a[e + 2] - a[l + 2], bx = a[b] - a[t], by = a[b + 1] - a[t + 1], bz = a[b + 2] - a[t + 2];
        const nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx, d = Math.hypot(nx, ny, nz) || 1;
        normals[i] = nx / d; normals[i + 1] = ny / d; normals[i + 2] = nz / d;
      }
      gl.bindBuffer(gl.ARRAY_BUFFER, nBuf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, normals);
      gl.bindBuffer(gl.ARRAY_BUFFER, pBuf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, a);
      for (let s = 0; s < 14; s++) { const k = s * 2.4, e = Math.sqrt(s / 14) * .10;                // soft penumbra, thrown the way the Blender window light falls
        gl.uniform1f(u.shade, .042); gl.uniform3f(u.shift, cw * (.20 + e * Math.cos(k)), cw * (.24 + e * Math.sin(k)), 0); gl.drawElements(gl.TRIANGLES, index.length, gl.UNSIGNED_SHORT, 0); }
      gl.uniform1f(u.shade, 0); gl.uniform3f(u.shift, 0, 0, 0);
      gl.uniform1f(u.lit, 1 - .3 * clamp(Math.abs(c.x - W / 2) / gap)); gl.bindTexture(gl.TEXTURE_2D, textures[c.i]);
      gl.drawElements(gl.TRIANGLES, index.length, gl.UNSIGNED_SHORT, 0);
    }
    const wake = loop(room, (dt, time) => {
      if (!W) return false;
      const before = offset;
      offset += (target - offset) * (calm.matches ? 1 : 1 - Math.exp(-dt * 6.5));
      wind *= .93;
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      for (const c of cloths) {
        const x = place(c.i), jumped = Math.abs(x - c.x) > gap * 2; c.x = x;
        if (jumped || calm.matches) hang(c);
        c.img.style.transform = c.dim.style.transform = `translate(${x - unit * 2.15}px,${top - unit * 1.62}px)`;
        if (x < -cw || x > W + cw) { if (!jumped) hang(c); continue; }
        if (!calm.matches) { simulate(c, .016, time); }
        paint(c);
      }
      busy -= dt;
      return !calm.matches || Math.abs(before - offset) > .001;
    });
    const settle = () => { const i = mod(Math.round(target), COUNT); if (i !== current) { current = i; announce(); } };
    go = step => { target = Math.round(target) + step; settle(); wake(); };
    const local = e => { const r = box.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    box.addEventListener('pointerdown', e => {
      const [x, y] = local(e); drag = {x, y, start: target, moved: 0}; box.setPointerCapture(e.pointerId);
      let best = cw * .12;
      for (const c of cloths) for (let i = C; i < P; i++) { const d = Math.hypot(c.pos[i * 3] - x, c.pos[i * 3 + 1] - y); if (d < best) { best = d; grab = {c, i, x, y}; } }
    });
    let lastX = null;
    box.addEventListener('pointermove', e => {
      const [x, y] = local(e);
      if (!drag) {                                                                                // a passing hand brushes the fabric
        if (e.pointerType === 'mouse' && lastX !== null && !calm.matches) {
          const v = clamp(x - lastX, -40, 40);
          for (const c of cloths) if (Math.abs(c.x - x) < cw) for (let i = C; i < P; i++) { const k = i * 3, d = Math.hypot(c.pos[k] - x, c.pos[k + 1] - y); if (d < cw * .3) { const f = 1 - d / (cw * .3); c.old[k] -= v * .11 * f; c.old[k + 2] += Math.abs(v) * .10 * f; } }
        }
        lastX = x; return;
      }
      const dx = x - drag.x; drag.moved = Math.max(drag.moved, Math.abs(dx), Math.abs(y - drag.y));
      if (grab) { grab.x = x; grab.y = y; }
      target = drag.start - Math.sign(dx) * Math.max(0, Math.abs(dx) - cw * .12) / gap; settle(); wake();
    });
    box.addEventListener('pointerleave', () => { lastX = null; });
    for (const t of ['pointerup', 'pointercancel']) box.addEventListener(t, e => {
      if (!drag) return;
      if (t === 'pointerup' && drag.moved < 6) {
        const hit = cloths.find(c => Math.abs(c.x - drag.x) < cw / 2);
        if (hit) target = Math.round(offset) + Math.round((hit.x - W / 2) / gap);
      } else target = Math.round(target);
      drag = grab = null; settle(); wake();
    });
    canvas.addEventListener('webglcontextlost', () => plain('context lost'));
    box.classList.add('live');
    new ResizeObserver(() => { size(); wake(); }).observe(box);
    size(); wake();
  }
})();

/* ---------------------------------------------------------------- BEAST: a barbell that changes the flavour */
(function barbell() {
  // file, name, range, floor colour under the photo, ink
  const FLAVOURS = [
    ['cocoa', 'Midnight Cocoa', 'Whey protein', '#f9d2af', '#260d07', 'a curl of dark chocolate'],
    ['strawberry', 'Strawberry Cream', 'Whey protein', '#fed6dc', '#510716', 'a wave of strawberries and cream'],
    ['kesar', 'Saffron Pistachio', 'Whey protein', '#fbe5b1', '#303810', 'pistachio cream and saffron threads'],
    ['pure', 'Pure', 'Creatine', '#a5c8e2', '#092550', 'a sweep of white powder'],
    ['nimbu', 'Lemon Soda', 'Creatine', '#f3e8bc', '#123045', 'lemon slices and splashing water'],
    ['guava', 'Guava Chilli', 'Pre-workout', '#fdbaaa', '#491811', 'cut guava and a red chilli'],
    ['khatta', 'Black Grape', 'Pre-workout', '#e1cdf1', '#240d3a', 'black grapes and a purple splash'],
    ['aam', 'Green Mango', 'Pre-workout', '#eff7ae', '#123d29', 'green mango and a lime splash']];
  const room = q('.beast'), worlds = q('.worlds', room), label = q('.flavour', room), rack = q('.rack', room), bar = q('.barbell', room), photo = q('img', bar),
    canvas = q('canvas', bar), ground = q('.ground', room), art = document.createElement('canvas'), grip = q('.grip', room), plates = qa('.plates button', room), ctx = canvas.getContext('2d');
  const scenes = [q('.world', room)];
  let current = 0;
  function scene(i) {                                                                              // built when first needed
    if (!scenes[i]) {
      const [file, name, range, floor, , what] = FLAVOURS[i], el = document.createElement('div'), img = new Image();
      el.className = 'world'; el.style.setProperty('--floor', floor);
      img.width = 1672; img.height = 941; img.alt = `BEAST ${name} ${range.toLowerCase()} tub with ${what}`; img.src = `assets/beast-${file}.webp`;
      el.append(img); worlds.append(el); scenes[i] = el;
    }
    return scenes[i];
  }
  let asked = 0;
  async function choose(i, from) {                                                                 // the new world opens from the plate, or from the bar after a rep
    if (i === asked) return;
    asked = i;
    plates.forEach((p, k) => p.setAttribute('aria-pressed', k === i));
    const el = scene(i);
    await q('img', el).decode().catch(() => {});
    if (asked !== i || current === i) return;
    const a = room.getBoundingClientRect(), b = from.getBoundingClientRect(), x = b.left + b.width / 2 - a.left, y = b.top + b.height / 2 - a.top;
    scenes.forEach(s => s.classList.remove('under', 'open'));
    scenes[current].classList.replace('on', 'under');
    el.style.setProperty('--x', x + 'px'); el.style.setProperty('--y', y + 'px'); el.style.setProperty('--r', Math.hypot(Math.max(x, a.width - x), Math.max(y, a.height - y)) + 'px');
    el.classList.add('on', 'open'); current = i;
    const [, name, range, , ink] = FLAVOURS[i];
    room.style.setProperty('--on', ink); q('span', label).textContent = range; q('b', label).textContent = name;
    label.classList.remove('in'); void label.offsetWidth; label.classList.add('in');
  }
  worlds.addEventListener('animationend', e => { if (e.target.classList.contains('on')) { e.target.classList.remove('open'); scenes.forEach(s => s.classList.remove('under')); room.style.backgroundColor = FLAVOURS[current][3]; } });
  const rep = () => { room.classList.add('lifted'); choose((asked + 1) % FLAVOURS.length, grip); };

  // The bar is drawn in thin upright slices, so its loaded ends can lag, sag and whip like a real one.
  let y = 0, v = 0, bend = 0, whip = 0, target = null, counted = false, auto = 0, top = 100, wide = 1000, drawn = null, inviting = false;
  function size() {
    const w = rack.clientWidth, d = Math.min(2, devicePixelRatio || 1);
    if (!w) return;
    wide = w; top = Math.min(150, w * .13); canvas.width = Math.round(w * d); canvas.height = Math.round(rack.clientHeight * 1.5 * d); drawn = null;
    art.width = canvas.width; art.height = Math.round(canvas.height / 1.5); if (photo.naturalWidth) art.getContext('2d').drawImage(photo, 0, 0, art.width, art.height);   // ready at screen size, so slices are plain copies
    draw(); wake();
  }
  function draw() {
    if (drawn !== null && Math.abs(drawn - bend) < .02) return;
    drawn = bend;
    const W = canvas.width, H = canvas.height, h = art.height, d = W / wide, step = 3;
    ctx.clearRect(0, 0, W, H);
    if (Math.abs(bend) < .05) { ctx.drawImage(art, 0, h * .25); return; }
    for (let x = 0; x < W; x += step) {
      const u = Math.abs((x + step / 2) / W * 2 - 1);
      ctx.drawImage(art, x, 0, step, h, x, h * .25 + bend * d * (u * u - .12), step, h);
    }
  }
  const wake = loop(room, dt => {
    if (!photo.naturalWidth) return false;
    for (let n = 0; n < 4; n++) {
      const t = dt / 4, before = v;
      if (auto) { auto -= t; target = top * (inviting ? .3 : 1.04); if (auto <= 0) { auto = 0; target = null; inviting = false; } }
      if (target !== null) v += ((target - y) * 190 - v * 24) * t; else v -= 2600 * (wide / 900) * t;
      y += v * t;
      if (y <= 0) { y = 0; if (v < -60) { whip -= v * .32; v *= -.27; } else v = 0; }
      const load = y > 0 && target !== null ? wide * .013 : 0;                        // held off the floor, the plates pull the ends down
      whip += ((load - bend) * 900 - whip * 9 + (v - before) / t * .035) * t; bend += whip * t;
      const most = wide * .03; if (Math.abs(bend) > most) { bend = Math.sign(bend) * most; whip *= -.2; }
    }
    if (!counted && !inviting && y > top * .86) { counted = true; rep(); }
    if (counted && y < top * .4) counted = false;
    bar.style.transform = y ? `translateY(${-y.toFixed(2)}px)` : ''; ground.style.opacity = (1 - .65 * clamp(y / top)).toFixed(3); draw();
    const moving = target !== null || auto || y > 0 || Math.abs(v) > 1 || Math.abs(bend) > .05 || Math.abs(whip) > 2;
    if (!moving) { bend = whip = 0; draw(); }
    return moving;
  });

  let grab = null, skip = false;
  grip.addEventListener('pointerdown', e => {
    if (e.button || calm.matches) return;
    grab = {id: e.pointerId, y: e.clientY, from: y, far: 0}; auto = 0; inviting = false; target = y; grip.setPointerCapture(e.pointerId); wake();
  });
  grip.addEventListener('pointermove', e => {
    if (!grab || e.pointerId !== grab.id) return;
    const d = grab.y - e.clientY; grab.far = Math.max(grab.far, Math.abs(d)); target = clamp(grab.from + d, 0, top * 1.12); wake();
  });
  for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) grip.addEventListener(t, e => {
    if (!grab || e.pointerId !== grab.id) return;
    skip = grab.far > 6; grab = null; target = null; wake();
  });
  grip.addEventListener('click', e => {                                                            // a tap, Enter or Space does the whole rep
    if (skip && e.detail) { skip = false; return; }
    skip = false;
    if (calm.matches) rep(); else if (!auto) { inviting = false; auto = .62; wake(); }
  });
  plates.forEach((p, i) => p.addEventListener('click', () => {
    room.classList.add('lifted'); choose(i, p);
    if (!calm.matches && y === 0) { v = wide * .3; y = .01; wake(); }                    // the bar hops
  }));
  near(room, () => {
    FLAVOURS.forEach((_, i) => scene(i)); photo.loading = 'eager';
    const ready = () => { bar.classList.add('live'); size(); };
    photo.addEventListener('load', ready); if (photo.complete && photo.naturalWidth) ready();
    new ResizeObserver(size).observe(rack);
  });
  const seen = new IntersectionObserver(e => {                                                     // one small nudge shows that the bar can move
    if (!e[0].isIntersecting) return;
    seen.disconnect();
    if (!calm.matches) setTimeout(() => { if (!grab && !auto && !room.classList.contains('lifted')) { inviting = true; auto = .32; wake(); } }, 500);
  }, {threshold: .8});
  seen.observe(rack);
})();
})();
