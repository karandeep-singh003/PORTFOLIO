const $ = selector => document.querySelector(selector);
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const india = new Intl.DateTimeFormat('en-US', {hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Kolkata'});
function updateTime() { $('#clock').textContent = india.format(new Date()); }
updateTime();
setInterval(updateTime, 15000);
$('#year').textContent = new Date().getFullYear();
$('.hero').addEventListener('pointermove', e => {
  if (e.pointerType !== 'mouse' || motion.matches) return;
  $('.portrait').style.setProperty('--move', (e.clientX / innerWidth - .5) * 24 + 'px');
});
$('.hero').addEventListener('pointerleave', () => $('.portrait').style.removeProperty('--move'));

const details = {
  baaz: {
    copy: 'Two questions drive this site. Can you serve my route? What will it cost? The network map lets people check coverage, while the quote tool brings the shipment details into one place.',
    images: [['map.jpg', 'BAAZ service network map'], ['quote.jpg', 'Instant quote interface for a shipment']]
  },
  mj: {
    copy: 'MJ is an invented brand, so the website had to make the drink believable. The page runs from four in the afternoon to nine at night, and the camera flies between the roofs of a town I built in 3D. Each of the six flavours has its own kite. The label, the sugar and the caffeine are all explained on the way down.',
    images: [['mj-flavours.webp', 'Six MJ cans in a row, each with its own kite'], ['mj-jamun.webp', 'Jamun Black Salt flavour page with sugar, caffeine and price']]
  },
  baby: {
    copy: 'A one-off piece needs room to show its texture. The gallery groups pieces by what people are looking for, from a river table to a ceremonial thali. An enlarged view leads into a commission enquiry.',
    images: [['river-table.webp', 'Ocean blue resin river table'], ['thali.webp', 'Floral pearl and coral thali']]
  },
  risham: {
    copy: 'A shopper might know the embroidery they want before they know a product name. Organising the catalogue by clothing tradition gives them a starting point. Product views bring the colour, fabric and cut together before they enquire.',
    images: [['gulnaar.webp', 'Gulnaar lawn suit'], ['neel.webp','Neel Jaipuri design']]
  },
  beast: {
    copy: 'Supplement shops tend to show every tub on the same white page. Here the whole screen takes on the flavour, so you know what you are choosing before you read the label. Nutrition opens beside the tub, and the bag turns into a ready-written WhatsApp order.',
    images: [['beast-shop.webp', 'Black Grape pre-workout page with pack size, price and flavour switcher'], ['beast-bag.webp', 'Shopping bag holding two flavours, ready to send on WhatsApp']]
  }
};
const dialog = $('#notes');
document.querySelectorAll('[data-show]').forEach(button => {
  button.onclick = () => {
    const id = button.dataset.show;
    const item = details[id];
    $('#projectName').textContent = button.closest('article').querySelector('h3').innerText.replace(/\s+/g, ' ');
    $('.detail p').textContent = item.copy;
    $('.detail a').href = button.closest('article').querySelector('.actions a').href;
    $('.gallery').classList.toggle('wide', id === 'baaz' || id === 'mj' || id === 'beast');
    $('.gallery').replaceChildren(...item.images.map(([file, alt]) => {
      const img = new Image();
      img.alt = alt;
      img.src = 'assets/'+file;
      return img;
    }));
    dialog.showModal();
    dialog.scrollTop = 0;
  };
});
$('#close').onclick = () => dialog.close();
dialog.onclick = e => { if (e.target === dialog) dialog.close(); };
// WhatsApp: the icon opens a small card with an editable message. Without JavaScript it links straight to the chat.
const wa = $('.wa'), waOpen = $('.wa-open'), waCard = $('.wa-card'), waText = $('#wa-text'), waSend = $('.wa-send');
function toggleChat(open) {
  waCard.hidden = !open;
  waOpen.setAttribute('aria-expanded', open);
}
waOpen.setAttribute('role', 'button');
waOpen.setAttribute('aria-controls', 'wa-card');
toggleChat(false);
waOpen.onclick = e => { e.preventDefault(); toggleChat(waCard.hidden); if (!waCard.hidden) waSend.focus({preventScroll: true}); };
waOpen.onkeydown = e => { if (e.key === ' ') { e.preventDefault(); waOpen.click(); } };
waText.oninput = () => { waSend.href = 'https://wa.me/916239635995?text=' + encodeURIComponent(waText.value.trim()); };
waSend.addEventListener('click', () => toggleChat(false));
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !waCard.hidden) { toggleChat(false); waOpen.focus(); } });
document.addEventListener('pointerdown', e => { if (!waCard.hidden && !wa.contains(e.target)) toggleChat(false); });
// The icon steps up when it would sit on top of another button.
const controls = [...document.querySelectorAll('main .actions > *, .watch, .tag button, .reveal, .cups button, .plates button, .flavours button, .explore')];
let waQueued = false;
function clearWay() {
  waQueued = false;
  const size = waOpen.offsetHeight, right = innerWidth - parseFloat(getComputedStyle(wa).right), base = innerHeight - parseFloat(getComputedStyle(wa).bottom);
  const boxes = controls.filter(c => c.getBoundingClientRect().top < (c.closest('.card')?.edge ?? Infinity)).map(c => c.getBoundingClientRect()).filter(r => r.width && r.right > right - size && r.left < right && r.bottom > base - 260 && r.top < innerHeight);
  let lift = 0;
  for (let i = 0; i < 4; i++) {
    const hit = boxes.find(r => r.bottom > base - lift - size - 6 && r.top < base - lift + 6);
    if (!hit) break;
    lift = base - hit.top + 8;
  }
  wa.style.setProperty('--lift', (lift > 200 ? 0 : -lift) + 'px');
}
const queueWay = () => { if (!waQueued) { waQueued = true; requestAnimationFrame(clearWay); } };
addEventListener('scroll', queueWay, {passive: true});
addEventListener('resize', queueWay);
queueWay();

// Load the mesh only when the About section approaches the viewport.
const key = $('#key');
const loader = new IntersectionObserver(entries => {
  if (!entries.some(entry => entry.isIntersecting)) return;
  loader.disconnect();
  const mesh = document.createElement('script');
  mesh.src = 'assets/key.js';
  mesh.onload = () => {
    try { makeKey(window.studioKey); }
    catch (err) { console.warn(err); fallback(); }
  };
  mesh.onerror = fallback;
  document.head.appendChild(mesh);
}, {rootMargin:'700px'});
loader.observe(key);
function fallback(){
  key.querySelector('canvas').hidden = true;
  $('figcaption').textContent = 'Karandeep Singh';
  key.disabled = true;
  key.setAttribute('aria-label','KS monogram');
}
function makeKey(data) {
  const canvas = key.querySelector('canvas');
  const gl = canvas.getContext('webgl', {alpha:true,antialias:true});
  if (!gl) return fallback();
  const program = gl.createProgram();
  function shader(kind, code) {
    const s = gl.createShader(kind);
    gl.shaderSource(s,code);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s));
    gl.attachShader(program,s);
  }
  shader(gl.VERTEX_SHADER,`
    attribute vec3 pos,normal;
    attribute float mat;
    uniform vec2 angle;
    varying vec3 n;
    varying float material;
    mat2 spin(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
    vec3 rotate(vec3 p){
      p.xz=spin(angle.x)*p.xz;
      p.yz=spin(angle.y)*p.yz;
      p.xy=spin(-.28)*p.xy;
      return p;
    }
    void main(){
      vec3 p=rotate(pos*.0001-vec3(0.,.36,0.));
      gl_Position=vec4(p.xy*.399,-p.z*.26,1.-p.z*.085);
      n=rotate(normal);
      material=mat;
    }`);
  shader(gl.FRAGMENT_SHADER,`
    precision highp float;
    varying vec3 n;
    varying float material;
    void main(){
      vec3 N=normalize(n),R=reflect(vec3(0.,0.,-1.),N);
      float diffuse=max(0.,dot(N,normalize(vec3(-.45,.56,.82))));
      float light=pow(max(0.,dot(R,normalize(vec3(-.72,.6,.45)))),18.);
      float edge=pow(1.-abs(N.z),3.);
      vec3 col;
      if(material<.5){
        float u=R.y+R.x*.32;
        float metal=.24+.62*smoothstep(-.08,.07,u)-.7*smoothstep(.36,.41,u)
             +.7*smoothstep(.65,.8,u)+.65*exp(-60.*(u+.48)*(u+.48));
        col=vec3(.96,.985,1.)*(metal+.3*edge+light);
      }else{
        vec3 paint=material<1.5?vec3(1.,.315,.043):material<2.5?vec3(.065,.063,.06):vec3(1.,.98,.9);
        col=paint*(.68+.42*diffuse)+.23*light+.25*edge;
      }
      gl_FragColor=vec4(col,1.);
    }`);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  const [v,ix]=data.map(s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0)));
  function buffer(target,arr){
    gl.bindBuffer(target,gl.createBuffer());
    gl.bufferData(target,arr,gl.STATIC_DRAW);
  }
  buffer(gl.ARRAY_BUFFER,v);
  buffer(gl.ELEMENT_ARRAY_BUFFER,ix);
  for(const [attr,size,type,norm,off] of [['pos',3,gl.SHORT,false,0],['normal',3,gl.BYTE,true,6],['mat',1,gl.BYTE,false,9]]){
    const i=gl.getAttribLocation(program,attr);
    gl.enableVertexAttribArray(i);
    gl.vertexAttribPointer(i,size,type,norm,10,off);
  }
  gl.enable(gl.DEPTH_TEST);
  const uniform=gl.getUniformLocation(program,'angle');
  let rot=.28,target=rot,tilt=.15,pointer=null,frame=0,moved=false;
  function draw(){
    frame=0;
    const size=Math.min(1400,Math.round(key.clientWidth*devicePixelRatio));
    if(canvas.width!==size){canvas.width=canvas.height=size;gl.viewport(0,0,size,size)}
    rot+=(target-rot)*(motion.matches?1:.18);
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    gl.uniform2f(uniform,rot,tilt);
    gl.drawElements(gl.TRIANGLES,ix.length/2,gl.UNSIGNED_SHORT,0);
    if(Math.abs(rot-target)>.001) refresh();
  }
  function refresh(){if(!frame) frame=requestAnimationFrame(draw)}
  new ResizeObserver(refresh).observe(key);
  draw();
  $('.fallback').remove();
  key.onpointerdown=e=>{
    pointer={x:e.clientX,y:e.clientY,start:target};moved=false;
    key.setPointerCapture(e.pointerId);
  };
  key.onpointermove=e=>{
    if(!pointer)return;
    const dx=e.clientX-pointer.x;
    if(Math.abs(dx)>4)moved=true;
    target=pointer.start-dx*6/key.clientWidth;
    tilt=.15+Math.max(-.65,Math.min(.65,(e.clientY-pointer.y)*2/key.clientWidth));
    refresh();
  };
  key.onpointerup=key.onpointercancel=()=>{pointer=null;tilt=.15;refresh()};
  key.onclick=e=>{if(!moved||!e.detail){target+=Math.PI;refresh()}};
  key.onkeydown=e=>{
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
      e.preventDefault();target+=e.key==='ArrowLeft'?.32:-.32;refresh();
    }
  };
}
