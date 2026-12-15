import * as T from 'three';
/* Each object is a swept, rounded section on a closed curve. The grooves are actually modelled. */
const canvas = document.querySelector('#sculpt'),
  stage = canvas.parentElement;
function sculpture() {
  const renderer = new T.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    powerPreference: 'low-power',
    preserveDrawingBuffer: true,
  });
  const camera = new T.PerspectiveCamera(34, 1, 0.1, 50);
  camera.position.z = 8.85;
  const scene = new T.Scene(),
    PI = Math.PI,
    { cos, sin, pow } = Math;
  const n = window.innerWidth < 700 ? 520 : 780,
    m = 64;
  const make = (k) => {
    let points = [];
    for (let i = 0; i < 240; i++) {
      let t = (i * PI) / 120;
      if (k === 0)
        points.push(
          new T.Vector3(
            0.564 * (sin(t) + 2 * sin(2 * t)),
            0.565 * (cos(t) - 2 * cos(2 * t)),
            -0.73 * sin(t * 3),
          ),
        );
      if (k === 1) points.push(new T.Vector3(1.68 * sin(t), 1.1 * sin(2 * t), 0.84 * cos(t)));
      if (k === 2)
        points.push(
          new T.Vector3(
            (1.46 + 0.24 * cos(5 * t)) * cos(t),
            (1.46 + 0.24 * cos(5 * t)) * sin(t),
            0.61 * sin(5 * t),
          ),
        );
    }
    let curve = new T.CatmullRomCurve3(points, true),
      frames = curve.computeFrenetFrames(n, true),
      vs = [],
      uvs = [],
      ids = [];
    for (let i = 0; i <= n; i++) {
      let u = i / n,
        p = curve.getPointAt(u),
        v = frames.normals[i],
        w = frames.binormals[i];
      for (let j = 0; j <= m; j++) {
        let a = (j / m) * PI * 2,
          theta = u * 2 * PI;
        let c = cos(a),
          s = sin(a),
          rot = theta * [2, 3, 1][k];
        let r = (k === 0 ? 0.448 : k === 1 ? 0.54 : 0.46) * (1 + 0.11 * cos(theta * (3 + k) + 1));
        let rib = pow((1 + cos(theta * 65)) * 0.5, 4);
        let width = k === 0 ? 1 : k === 1 ? 1.19 : 1.1,
          height = k === 0 ? 0.96 : k === 1 ? 0.68 : 0.7;
        let exp = k === 0 ? 0.8 : k === 1 ? 0.55 : 0.72;
        let dx = Math.sign(c) * pow(Math.abs(c), exp) * width * r * (1 - 0.0045 * rib);
        let dy = Math.sign(s) * pow(Math.abs(s), exp) * height * r * (1 - 0.0045 * rib);
        let pos = p
          .clone()
          .addScaledVector(v, dx * cos(rot) - dy * sin(rot))
          .addScaledVector(w, dx * sin(rot) + dy * cos(rot));
        vs.push(pos.x, pos.y, pos.z);
        uvs.push(u, j / m);
        if (i < n && j < m) {
          let x = i * (m + 1) + j;
          ids.push(x, x + 1, x + m + 1, x + 1, x + m + 2, x + m + 1);
        }
      }
    }
    let g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(vs, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2));
    g.setIndex(ids);
    g.computeVertexNormals();
    g.center();
    const norm = g.attributes.normal;
    function stitch(a, b) {
      let v = new T.Vector3()
        .fromBufferAttribute(norm, a)
        .add(new T.Vector3().fromBufferAttribute(norm, b))
        .normalize();
      for (const h of [a, b]) norm.setXYZ(h, v.x, v.y, v.z);
    }
    for (let i = 0; i <= n; i++) stitch(i * (m + 1), i * (m + 1) + m);
    for (let j = 0; j <= m; j++) stitch(j, n * (m + 1) + j);
    return g;
  };
  const g = make(0),
    uni = { phase: { value: 0 }, tint: { value: 0 }, flip: { value: 0 }, flare: { value: 0 } };
  const mat = new T.ShaderMaterial({
    uniforms: uni,
    side: T.DoubleSide,
    vertexShader: `
varying vec2 coords;varying vec3 N;varying vec3 V;
uniform float flip;
attribute vec3 targetPos;
attribute vec3 targetNormal;
void main(){
 coords=uv;
 N=normalize(normalMatrix*mix(normal,targetNormal,flip));
 vec4 p=modelViewMatrix*vec4(mix(position,targetPos,flip),1.);
 V=-p.xyz;
 gl_Position=projectionMatrix*p;
}`,
    fragmentShader: `
varying vec2 coords;varying vec3 N;varying vec3 V;
uniform float phase; uniform float tint; uniform float flare;
float strip(float d,float w,float blur){return 1.-smoothstep(w-blur,w+blur,abs(d));}
void main(){
 vec3 n=normalize(N), v=normalize(V);
 vec3 r=reflect(-v,n);
 float f=pow(1.-abs(dot(n,v)),3.);
 float y=r.y+0.16*r.x+0.08*sin(4.*r.x+phase*.3);
 float light = .16+.24*y+.48*smoothstep(.04,.24,y)+.2*sin(6.*r.x-3.*r.z);
 light+=.35*strip(y+.58,.13,.14)+.32*strip(y-.49,.22,.07);
 light=clamp(light,.025,1.);
 float box=strip(y-.69,.092,.038)*.86+strip(y+.32,.033,.016)*.59;
 box+=strip(r.x-.65*r.z+.34,.085,.042)*smoothstep(-.3,.15,y)*.91;
 box+=.32*strip(r.x-.65*r.z+.17,.015,.009);
 float rib=pow(.5+.5*cos(coords.x*408.407),6.);
 float band=smoothstep(.055,.071,abs(fract(coords.y*2.+.14)-.5));
 vec3 ink=mix(vec3(.014,.043,.26),vec3(.088,.27,.995),pow(light,.8));
 ink=mix(ink,vec3(.35,.61,1.),smoothstep(.81,1.,light)*.7);
 vec3 silver=vec3(.026,.036,.086)+vec3(.93,.945,.95)*light;
 float stripe=.5+.5*sin(18.84956*coords.x+.34+phase*.32);
 float wave=smoothstep(.35,.38,stripe);
 float selectBlue=mix(.93,.18,tint);
 vec3 col=mix(silver,ink,mix(selectBlue,1.,wave));
 col=mix(col,silver,1.-band);
 col*=.8+.2*max(n.y,0.);
 col+=box*vec3(.93,.99,1.)*(1.-rib*.35);
 col+=vec3(.35,.44,.76)*f+flare*.21;
 col*=1.-.10*rib;
 gl_FragColor=vec4(col,1.);
}`,
  });
  let obj = new T.Mesh(g, mat);
  scene.add(obj);
  g.setAttribute('targetPos', g.attributes.position);
  g.setAttribute('targetNormal', g.attributes.normal);
  let models = [g],
    current = 0,
    next = 0,
    start = 0,
    old = 0,
    visible = true,
    down = false,
    prev = [0, 0],
    rx = 0,
    ry = 0,
    tx = 0,
    ty = 0,
    mx = 0,
    my = 0,
    last = 0,
    time = 0,
    raf = 0,
    drag = 0,
    speed = 0;
  function advance() {
    if (visible && !document.hidden && !raf) raf = requestAnimationFrame(draw);
  }
  function stop() {
    cancelAnimationFrame(raf);
    raf = 0;
  }
  function resize() {
    const rect = canvas.getBoundingClientRect(),
      w = rect.width,
      h = rect.height;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.65, 1180 / w));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.position.z = 8.32 / Math.min(1, camera.aspect);
    camera.updateProjectionMatrix();
    advance();
  }
  new ResizeObserver(resize).observe(canvas);
  resize();
  function settle(t) {
    const value = t >= 1 ? 1 : t * t * (3 - 2 * t);
    uni.flip.value = value;
    uni.flare.value = sin(PI * value);
    uni.tint.value = [0.65, 1, 0][old] * (1 - value) + [0.65, 1, 0][next] * value;
    if (value === 1) {
      current = next;
      start = 0;
      let x = models[next];
      obj.geometry = x;
      x.setAttribute('targetPos', x.attributes.position);
      x.setAttribute('targetNormal', x.attributes.normal);
      uni.flip.value = 0;
    }
  }
  function change(i) {
    if (start) settle(1);
    if (i !== current) {
      let x = models[i] || (models[i] = make(i));
      old = current;
      next = i;
      start = performance.now();
      obj.geometry.setAttribute('targetPos', x.attributes.position);
      obj.geometry.setAttribute('targetNormal', x.attributes.normal);
      tx = ty = mx = my = speed = 0;
      if (window.still) settle(1);
      advance();
    }
  }
  function draw(now) {
    raf = 0;
    let dt = last ? Math.min(0.045, (now - last) / 1e3) : 0;
    last = now;
    let animate = !window.still;
    if (animate) time += dt;
    if (start) settle(animate ? Math.min(1, (now - start) / 880) : 1);
    if (!down && animate) {
      tx += speed * dt;
      speed *= Math.exp(-dt * 4.7);
    }
    let ease = animate ? 1 - Math.exp(-dt * 9) : 1;
    rx += (tx - rx) * ease;
    ry += (ty - ry) * ease;
    let k = uni.flare.value,
      q = animate ? Math.min(1, scrollY / innerHeight) : 0;
    obj.rotation.set(
      0.15 + ry + sin(time * 0.52) * 0.24 + my,
      0.14 + rx + 0.33 * sin(time * 0.46) + mx + q * 0.85,
      0.18 + sin(time * 0.33) * 0.23 + q * 0.47 + k * 0.48,
    );
    obj.position.y = sin(time * 1.05) * 0.055;
    obj.scale.setScalar(1.002 - k * 0.095);
    uni.phase.value = time;
    renderer.render(scene, camera);
    if (animate) advance();
  }
  canvas.addEventListener('pointerdown', (e) => {
    down = true;
    drag = speed = 0;
    prev = [e.clientX, e.clientY];
    canvas.setPointerCapture(e.pointerId);
    advance();
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!down) return;
    const dx = e.clientX - prev[0],
      dy = e.clientY - prev[1];
    drag += Math.abs(dx) + Math.abs(dy);
    tx += 0.011 * dx;
    ty += 0.011 * dy;
    speed = Math.min(7, Math.max(-7, dx * 0.3));
    prev = [e.clientX, e.clientY];
    advance();
  });
  canvas.addEventListener('pointerup', () => {
    down = false;
    if (drag < 6) window.swapScene(1);
  });
  canvas.addEventListener('pointercancel', () => {
    down = false;
    speed = 0;
  });
  document.addEventListener('pointermove', (e) => {
    if (!down && e.pointerType === 'mouse' && !window.still) {
      mx = (e.clientX / innerWidth - 0.5) * 0.27;
      my = (e.clientY / innerHeight - 0.5) * 0.22;
    }
  });
  new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    visible ? advance() : stop();
  }).observe(stage);
  document.addEventListener('visibilitychange', () => (document.hidden ? stop() : advance()));
  window.addEventListener('mode', () => {
    mx = my = speed = 0;
    advance();
  });
  window.addEventListener('model', (e) => change(e.detail));
  canvas.addEventListener('webglcontextlost', () => {
    stage.classList.add('no3d');
    stop();
  });
  canvas.addEventListener('webglcontextrestored', () => {
    stage.classList.remove('no3d');
    advance();
  });
  uni.tint.value = 0.65;
  draw(performance.now());
  stage.classList.add('ready');
}
try {
  if (!canvas.getContext('webgl2', { alpha: true, antialias: true, preserveDrawingBuffer: true }))
    throw new Error('WebGL unavailable');
  sculpture();
} catch (err) {
  stage.classList.add('no3d');
  console.warn(err.message);
}
