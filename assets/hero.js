/* Flat name and dot art on white, bent by water ripples that follow the pointer. */
(async () => {
  const hero = document.querySelector('.hero'), cv = hero && hero.querySelector('canvas');
  if (!cv || !window.ART) return;
  const gl = cv.getContext('webgl', {antialias:false, powerPreference:'low-power'});
  if (!gl) { hero.classList.add('plain'); return; }
  try { await document.fonts.load('100px "Instrument Serif"'); } catch (e) {}
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const N = 14;
  const vs = 'attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}';
  const fs = `precision highp float;
  varying vec2 v; uniform sampler2D T; uniform vec2 size; uniform vec3 D[${N}];
  void main(){
    vec2 p=v*size, off=vec2(0.); float crest=0.;
    for(int i=0;i<${N};i++){
      float age=D[i].z; if(age<0.||age>2.2) continue;
      vec2 q=p-D[i].xy; float d=length(q), x=d-age*340.;
      float w=sin(x*.085)*exp(-x*x/3600.)*exp(-age*1.7);
      off+=q/(d+1.)*w*13.; crest+=w;
    }
    vec4 s=texture2D(T,(p+off)/size);
    float art=s.b*(1.-smoothstep(.02,.3,s.g));
    vec3 ink=vec3(.541,.616,.353), nm=vec3(.761,.239,.518);
    float ring=max(crest,0.)*.14, a=0.;
    vec3 col=vec3(0.);
    a=max(art*.85,ring); col=ink*art*.85;
    col=mix(col,vec3(.165,.157,.22)*ring,step(art*.85,ring)*(1.-s.r));
    col=col*(1.-s.r)+nm*s.r; a=a*(1.-s.r)+s.r;
    gl_FragColor=vec4(col,a);
  }`;
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
  const prog = gl.createProgram();
  gl.attachShader(prog, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, fs));
  gl.linkProgram(prog); gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1,3,-1,-1,3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
  const uSize = gl.getUniformLocation(prog,'size'), uD = gl.getUniformLocation(prog,'D');
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  [[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR]]
    .forEach(([k,val]) => gl.texParameteri(gl.TEXTURE_2D,k,val));

  /* texture channels: red = name, green = breathing room around it, blue = art */
  function build() {
    const box = hero.getBoundingClientRect(), W = box.width, H = box.height;
    const dpr = Math.min(devicePixelRatio || 1, 2, 4096 / Math.max(W, H));
    cv.width = Math.round(W*dpr); cv.height = Math.round(H*dpr);
    const c = document.createElement('canvas'); c.width = cv.width; c.height = cv.height;
    const x = c.getContext('2d'); x.scale(dpr, dpr);
    x.fillStyle = '#000'; x.fillRect(0,0,W,H);
    x.globalCompositeOperation = 'lighter';
    const wide = W > 760, side = wide ? Math.max(H*1.14, W*.64) : W*1.05;
    const ox = W - side*(wide ? .9 : .7), oy = wide ? -side*.06 : -side*.06, u = side/ART.n;
    x.fillStyle = '#0000ff'; x.beginPath();
    for (let i = 0; i < ART.p.length; i += 2) {
      const px = ox+(ART.p[i]+.5)*u, py = oy+(ART.p[i+1]+.5)*u;
      x.moveTo(px+u*.36, py); x.arc(px, py, u*.36, 0, 6.2832);
    }
    x.fill();
    const spans = hero.querySelectorAll('.name span');
    spans.forEach(el => {
      const b = el.getBoundingClientRect(), cs = getComputedStyle(el), fs = parseFloat(cs.fontSize);
      x.font = `400 ${fs}px "Instrument Serif", Georgia, serif`;
      if ('letterSpacing' in x) x.letterSpacing = cs.letterSpacing;
      x.textBaseline = 'middle';
      const tx = b.left-box.left, ty = b.top-box.top+b.height/2;
      x.strokeStyle = '#00ff00'; x.lineWidth = fs*.11; x.lineJoin = 'round'; x.strokeText(el.textContent, tx, ty);
      x.fillStyle = '#00ff00'; x.fillText(el.textContent, tx, ty);
      x.fillStyle = '#ff0000'; x.fillText(el.textContent, tx, ty);
    });
    /* keep the art out from under the small text */
    hero.querySelectorAll('.hero-copy > p, .hero-copy .btn, .creds > div').forEach(el => {
      const r = document.createRange(); r.selectNodeContents(el);
      x.fillStyle = '#00ff00';
      for (const b of r.getClientRects()) x.fillRect(b.left-box.left-10, b.top-box.top-6, b.width+20, b.height+12);
    });
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,c);
    gl.viewport(0,0,cv.width,cv.height);
    gl.uniform2f(uSize, W, H);
  }

  const drops = Array.from({length:N}, () => ({x:0,y:0,t:-1e9}));
  let next = 0, raf = 0, lastDrop = 0;
  const data = new Float32Array(N*3);
  function draw() {
    const now = performance.now(); let alive = false;
    drops.forEach((d,i) => { const age = (now-d.t)/1000; if (age < 2.2) alive = true; data.set([d.x, d.y, age < 2.2 ? age : -1], i*3); });
    gl.uniform3fv(uD, data); gl.drawArrays(gl.TRIANGLES,0,3);
    raf = alive ? requestAnimationFrame(draw) : 0;
  }
  const kick = () => { if (!raf) raf = requestAnimationFrame(draw); };
  const drop = (x, y) => { Object.assign(drops[next], {x, y, t:performance.now()}); next = (next+1) % N; kick(); };
  const at = e => { const b = cv.getBoundingClientRect(); drop(e.clientX-b.left, b.bottom-e.clientY); };
  if (!calm) {
    hero.addEventListener('pointermove', e => { if (e.timeStamp-lastDrop > 110) { lastDrop = e.timeStamp; at(e); } });
    hero.addEventListener('pointerdown', at);
  }
  let last = '', timer;
  const rebuild = () => { const s = hero.clientWidth+'x'+hero.clientHeight; if (s === last) return; last = s;
    build(); hero.classList.add('live'); kick(); };
  new ResizeObserver(() => { clearTimeout(timer); timer = setTimeout(rebuild, last ? 180 : 0); }).observe(hero);
  if (!calm) setTimeout(() => drop(cv.clientWidth*.45, cv.clientHeight*.6), 500);
})();
