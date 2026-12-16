/* Hero Lukão Strong: o arco do altar dos banners dele cheio de tinta.
   Entrada: o arco começa tomado de tinta preta, que drena para baixo e revela a peça real.
   Cada peça fica parada, grande e nítida, com aproximação lenta e uma luz de estúdio passando pela pele.
   Troca: a tinta desce do topo do arco com escorridos, cobre a peça e drena revelando a próxima.
   A borda molhada da tinta pega um reflexo vermelho (o vermelho da marca).
   Celular: MP4 gravado deste mesmo shader (?rec=1); se o play() for recusado, cai no shader. */
(function () {
  var d = document, arco = d.getElementById('arco'), cv = d.getElementById('aGl'), vid = d.getElementById('aVideo');
  if (!arco) return;
  var PECAS = [
    ['h1', 'Fechamento de pescoço e ombro em lettering'], ['h2', 'Lettering na canela'],
    ['h3', 'Tudo posso naquele que me fortalece, na perna'], ['h4', 'Chicana com cartas no braço']
  ];
  var R = 1.05, HOLD = 4.4, C = .85, P = HOLD + C + R;
  var REC = /[?&]rec=1/.test(location.search);
  var quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var cel = matchMedia('(max-width:760px)').matches && !REC;

  function semGL() { arco.classList.add('sem-gl'); cv.hidden = true; }
  if (quieto) { semGL(); return; }
  function legenda(i) { arco.setAttribute('aria-label', PECAS[i][1] + ', tatuagem do Lukão Strong'); }
  legenda(0);

  if (cel && vid) {
    vid.hidden = false; cv.hidden = true;
    vid.src = 'img/hero/arco.mp4?v=2';
    var p = vid.play();
    if (p && p.catch) p.catch(function () { vid.hidden = true; cv.hidden = false; inicia(); });
    return;
  }
  inicia();

  function inicia() {
    var gl = cv.getContext('webgl', { antialias: false, premultipliedAlpha: false, preserveDrawingBuffer: REC });
    if (!gl) { semGL(); return; }
    var VS = 'attribute vec2 p;varying vec2 v;void main(){v=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}';
    var FS = [
      'precision highp float;varying vec2 v;',
      'uniform sampler2D uA;uniform float uLo,uHi,uZ,uT,uS;uniform vec2 uR;',
      'float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}',
      'float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+1.),f.x),f.y);}',
      'float fbm(vec2 p){float s=0.,a=.5;for(int k=0;k<5;k++){s+=a*n(p);p*=2.03;a*=.5;}return s;}',
      /* escorridos: gotas mais longas em colunas aleatórias, com cabeça arredondada */
      'float drip(float x){float c=floor(x*22.+uS*7.),f=fract(x*22.+uS*7.);float l=pow(h(vec2(c,uS)),5.)*.2;float w=1.-pow(abs(f-.5)*2.,2.2);return l*max(w,0.);}',
      'void main(){',
      ' vec2 uv=v;float aa=1.6/uR.y;',
      /* aproximação lenta da foto */
      ' float z=1.-.045*uZ;vec2 q=(uv-vec2(.5,.42))*z+vec2(.5,.42);',
      ' vec3 c=texture2D(uA,q).rgb;',
      /* luz de estúdio passando na diagonal durante a pausa */
      ' float lz=smoothstep(.0,1.,uZ);float bd=(uv.x*.7+uv.y*.3)-(-.35+lz*1.6);',
      ' c*=1.+.07*exp(-bd*bd*40.);',
      ' c=pow(c,vec3(1.04))*1.02;',
      /* bordas da tinta: frente que desce (uHi) com escorridos; topo que drena (uLo) ondulado */
      ' float wob=fbm(vec2(uv.x*5.,uT*.35+uS))*.05;',
      ' float eH=uHi+wob+drip(uv.x)*smoothstep(-.2,.35,uHi);',
      ' float eL=uLo+(fbm(vec2(uv.x*2.4+uS,uT*.25))-.5)*.07;',
      ' float mH=1.-smoothstep(eH-aa,eH+aa,uv.y);',
      ' float mL=smoothstep(eL-aa,eL+aa,uv.y);',
      ' float ink=mH*mL;',
      ' vec3 tinta=vec3(.028,.024,.024)+fbm(uv*vec2(3.,9.)+uS)*.018;',
      /* reflexo molhado: vermelho fino colado na borda e um brilho claro bem estreito */
      ' float dH=abs(uv.y-eH),dL=abs(uv.y-eL);float dd=min(dH+(1.-mL)*9.,dL+(1.-mH)*9.);',
      ' float rim=exp(-dd*uR.y*.22)*ink;',
      ' tinta+=vec3(.6,.06,.08)*rim*.6+vec3(.95,.9,.85)*exp(-dd*uR.y*.8)*ink*.14;',
      /* sombra suave que a tinta joga na pele logo abaixo da frente */
      ' float sh=(1.-ink)*exp(-max(uv.y-eH,0.)*38.)*step(eH,uv.y)*step(eL,eH);',
      ' c*=1.-sh*.35;',
      ' c=mix(c,tinta,ink);',
      ' c*=1.-h(floor(uv*uR)+fract(uT))*.022;',
      ' gl_FragColor=vec4(c,1.);}'
    ].join('\n');
    function sh(t, s) { var o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw gl.getShaderInfoLog(o); return o; }
    var pr;
    try { pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr); }
    catch (e) { semGL(); return; }
    gl.useProgram(pr);
    var b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    var lp = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(lp); gl.vertexAttribPointer(lp, 2, gl.FLOAT, false, 0, 0);
    var U = {}; ['uA', 'uLo', 'uHi', 'uZ', 'uT', 'uS', 'uR'].forEach(function (k) { U[k] = gl.getUniformLocation(pr, k); });
    gl.uniform1i(U.uA, 0);

    function tex(fonte) {
      var t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, fonte); return t;
    }
    function carrega(src) {
      return new Promise(function (ok, erro) { var im = new Image(); im.onload = function () { ok(im); }; im.onerror = erro; im.src = src; });
    }
    var cache = [];
    function peca(i) { if (!cache[i]) cache[i] = carrega('img/hero/' + PECAS[i][0] + '.webp?v=2').then(tex); return cache[i]; }
    var W = 0, H = 0;
    function mede() {
      var dpr = Math.min(devicePixelRatio || 1, 2), w = Math.round(cv.clientWidth * dpr), h = Math.round(cv.clientHeight * dpr);
      if (!w || !h || (w === W && h === H)) return false;
      W = cv.width = w; H = cv.height = h; gl.viewport(0, 0, W, H); gl.uniform2f(U.uR, W, H);
      return true;
    }
    function eIn(x) { return x * x * x; }
    function eInOut(x) { return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; }
    function eOut(x) { return 1 - Math.pow(1 - x, 3); }
    /* estado do ciclo num instante t (determinístico: serve ao vivo e para gravar) */
    function estado(t) {
      if (t < R) return { k: 0, lo: -.35 + eInOut(t / R) * 1.75, hi: 9, z: t / (R + HOLD + C), s: 0 };
      var k = Math.floor((t - R) / P), l = t - R - k * P, z = (l + R) / (R + HOLD + C);
      if (l < HOLD) return { k: k, lo: 9, hi: 9, z: z, s: k };
      if (l < HOLD + C) return { k: k, lo: -9, hi: -.35 + eIn((l - HOLD) / C) * 1.75, z: z, s: k + .5 };
      return { k: k + 1, lo: -.35 + eOut((l - HOLD - C) / R) * 1.75, hi: 9, z: (l - HOLD - C) / (R + HOLD + C), s: k + .5 };
    }
    function desenha(T, e, t) {
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, T);
      gl.uniform1f(U.uLo, e.lo); gl.uniform1f(U.uHi, e.hi); gl.uniform1f(U.uZ, Math.min(e.z, 1));
      gl.uniform1f(U.uT, t); gl.uniform1f(U.uS, (e.s % 8) * 1.37 + .2);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }

    peca(0).then(function () {
      mede();
      if (REC) {
        Promise.all(PECAS.map(function (_, i) { return peca(i); })).then(function (ts) {
          window.__P = P; window.__R = R;
          window.__quadro = function (t) { mede(); var e = estado(t); desenha(ts[e.k % PECAS.length], e, t); };
          window.__pronto = true;
        });
        return;
      }
      for (var i = 1; i < PECAS.length; i++) peca(i);
      var t0 = performance.now(), pausa = 0, naTela = true, raf = 0, ult = -1, tx = [];
      PECAS.forEach(function (_, i) { peca(i).then(function (T) { tx[i] = T; }); });
      function quadro(agora) {
        raf = 0;
        if (d.hidden || !naTela) { pausa = agora; return; }
        mede();
        var t = (agora - t0) / 1000, e = estado(t), i = e.k % PECAS.length;
        if (!tx[i]) { t0 += 16; e = estado((agora - t0) / 1000); i = e.k % PECAS.length; }
        if (tx[i]) { desenha(tx[i], e, t); if (i !== ult && e.lo > .9) { ult = i; legenda(i); } }
        pede();
      }
      function pede() { if (!raf) raf = requestAnimationFrame(function (a) { if (pausa) { t0 += a - pausa; pausa = 0; } quadro(a); }); }
      pede();
      new IntersectionObserver(function (es) { naTela = es[0].isIntersecting; if (naTela) pede(); }).observe(arco);
      d.addEventListener('visibilitychange', function () { if (!d.hidden) pede(); });
      addEventListener('resize', function () { if (mede()) pede(); });
    }).catch(semGL);
  }
})();
