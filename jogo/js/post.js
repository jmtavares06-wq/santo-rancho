// Acabamento de cinema: a cena é desenhada em alta faixa dinâmica, os pontos fortes brilham, o impacto distorce a imagem e a cor é graduada por arena.
import * as THREE from '../lib/three.module.min.js';
const VS = 'varying vec2 u; void main(){ u=uv; gl_Position=vec4(position.xy,0.,1.); }';
export class Post {
  constructor(r) {
    this.r = r; const gl = r.getContext(); this.ok = !!(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float')); if (!this.ok) return;
    this.cam = new THREE.Camera(); this.sc = new THREE.Scene(); this.q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.q.frustumCulled = false; this.sc.add(this.q);
    const M = (f, u) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: f, uniforms: u, depthTest: false, depthWrite: false, toneMapped: false });
    this.down = M(`uniform sampler2D t; uniform vec2 p; uniform float th; varying vec2 u; void main(){ vec3 c=texture2D(t,u).rgb*4.; c+=texture2D(t,u+p*vec2(1.,1.)).rgb+texture2D(t,u+p*vec2(-1.,1.)).rgb+texture2D(t,u+p*vec2(1.,-1.)).rgb+texture2D(t,u+p*vec2(-1.,-1.)).rgb; c=min(c/8.,vec3(9.)); if(th>0.){ float l=max(c.r,max(c.g,c.b)); c*=smoothstep(th*.75,th*1.9,l); } gl_FragColor=vec4(c,1.); }`, { t: { value: null }, p: { value: new THREE.Vector2() }, th: { value: 0 } });
    this.up = M(`uniform sampler2D t; uniform vec2 p; uniform float k; varying vec2 u; void main(){ vec3 c=vec3(0.); c+=texture2D(t,u+vec2(-p.x*2.,0.)).rgb+texture2D(t,u+vec2(p.x*2.,0.)).rgb+texture2D(t,u+vec2(0.,p.y*2.)).rgb+texture2D(t,u+vec2(0.,-p.y*2.)).rgb; c+=(texture2D(t,u+p).rgb+texture2D(t,u-p).rgb+texture2D(t,u+vec2(p.x,-p.y)).rgb+texture2D(t,u+vec2(-p.x,p.y)).rgb)*2.; gl_FragColor=vec4(c/12.*k,1.); }`, { t: { value: null }, p: { value: new THREE.Vector2() }, k: { value: 1 } }); this.up.blending = THREE.CustomBlending; this.up.blendSrc = THREE.OneFactor; this.up.blendDst = THREE.OneFactor; this.up.transparent = true;
    this.fin = M(`uniform sampler2D t,b; uniform float ex,vg,ca,sat,sem,asp,rx; uniform vec3 fr,qt; uniform vec4 on; uniform vec2 px; uniform float nit; varying vec2 u;
      vec3 tm(vec3 x){ return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }
      float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
      void main(){ vec2 q=u, d=u-.5; vec2 w=(u-on.xy)*vec2(asp,1.); float r=length(w), o=on.w*exp(-pow((r-on.z)*11.,2.)); q-=w/max(r,.001)*vec2(1./asp,1.)*o*.05;
        vec3 br=texture2D(b,q).rgb*.5; vec3 c=texture2D(t,q).rgb; if(ca>.0005){ vec2 k=d*dot(d,d)*ca; c.r=texture2D(t,q-k).r; c.b=texture2D(t,q+k).b; } c=tm((c+br)*ex);
        // nitidez adaptativa: recupera o detalhe ao ampliar para a tela cheia, sem criar contornos onde já há contraste
        vec3 n1=tm((texture2D(t,q+vec2(0.,px.y)).rgb+br)*ex), n2=tm((texture2D(t,q-vec2(0.,px.y)).rgb+br)*ex), n3=tm((texture2D(t,q+vec2(px.x,0.)).rgb+br)*ex), n4=tm((texture2D(t,q-vec2(px.x,0.)).rgb+br)*ex);
        vec3 mn=min(c,min(min(n1,n2),min(n3,n4))), mx=max(c,max(max(n1,n2),max(n3,n4))); vec3 am=sqrt(clamp(min(mn,1.-mx)/max(mx,vec3(.001)),0.,1.)); float w5=-nit*am.g; c=clamp((c+(n1+n2+n3+n4)*w5)/(1.+4.*w5),0.,1.); float l=dot(c,vec3(.2126,.7152,.0722)); c=mix(vec3(l),c,sat); c*=mix(fr,qt,smoothstep(.02,.55,l)); float g=dot(c,vec3(.2126,.7152,.0722)); c*=mix(1.,(g*(3.-2.*g)+.30),.42);
        if(rx>0.) c=mix(c,vec3(.45,.8,1.25)*l*1.15,rx*.75*(1.-smoothstep(.15,.45,c.r-c.b)));
        float v=1.-vg*smoothstep(.25,.95,length(d*vec2(1.15,1.))*1.35); c*=v;
        c=pow(max(c,0.),vec3(1./2.2)); gl_FragColor=vec4(c+(h(u*317.+sem)-.5)*.007,1.); }`, { t: { value: null }, b: { value: null }, ex: { value: 1 }, vg: { value: .75 }, ca: { value: 0 }, sat: { value: 1.06 }, sem: { value: 0 }, px: { value: new THREE.Vector2() }, nit: { value: .13 }, asp: { value: 2 }, rx: { value: 0 }, fr: { value: new THREE.Vector3(.90, .98, 1.12) }, qt: { value: new THREE.Vector3(1.06, 1.0, .92) }, on: { value: new THREE.Vector4(.5, .5, 9, 0) } });
    this.onda = 9; this.ondaA = 0; this.caK = 0;
  }
  size(w, h, am = 4) { // pixels reais
    if (!this.ok || this.w === w && this.h === h && this.am === am) return; this.w = w; this.h = h; this.am = am; this.solta(); const o = { type: THREE.HalfFloatType, depthBuffer: false, generateMipmaps: false };
    this.rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: am, stencilBuffer: false }); this.n = []; let a = w >> 1, b = h >> 1; for (let i = 0; i < 5; i++) { a = Math.max(2, a >> 1); b = Math.max(2, b >> 1); this.n.push(new THREE.WebGLRenderTarget(a, b, o)); }
  }
  solta() { this.rt?.dispose(); this.n?.forEach(x => x.dispose()); this.rt = null; }
  impacto(x, y, k) { this.fin.uniforms.on.value.set(x, y, 0, 0); this.onda = 0; this.ondaA = k; this.caK = Math.max(this.caK, k); }
  tempo(dt) { if (this.onda < 3) { this.onda += dt * 2.6; this.ondaA *= Math.exp(-5 * dt); } this.caK *= Math.exp(-7 * dt); }
  pass(m, alvo) { this.q.material = m; this.r.setRenderTarget(alvo); this.r.render(this.sc, this.cam); }
  bloom() {
    const D = this.down.uniforms, U = this.up.uniforms; let src = this.rt; this.r.setScissorTest(false);
    for (let i = 0; i < this.n.length; i++) { D.t.value = src.texture; D.p.value.set(1.2 / src.width, 1.2 / src.height); D.th.value = i ? 0 : 1.05; this.pass(this.down, this.n[i]); src = this.n[i]; }
    for (let i = this.n.length - 1; i > 0; i--) { U.t.value = this.n[i].texture; U.p.value.set(.9 / this.n[i].width, .9 / this.n[i].height); U.k.value = .85; this.pass(this.up, this.n[i - 1]); }
  }
  fecha(t, forca) { const F = this.fin.uniforms; F.t.value = this.rt.texture; F.b.value = this.n[0].texture; F.sem.value = t % 10; F.asp.value = this.w / this.h; F.on.value.z = this.onda; F.on.value.w = this.ondaA; F.ca.value = this.caK * .018; F.px.value.set(1 / this.w, 1 / this.h); this.pass(this.fin, null); }
}
