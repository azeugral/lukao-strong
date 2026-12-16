/* Hero Lukão Strong: o freehand dentro do arco do altar dos banners dele.
   Cada peça começa na pele limpa, o rascunho aparece em caneta violeta e vermelha (os contornos da própria tattoo,
   traçados de cima para baixo), depois o preto e cinza entra por camadas, do mais escuro ao mais claro, e a caneta some.
   Troca de peça: a pele da próxima se dissolve por cima.
   Celular: MP4 gravado deste mesmo shader (?rec=1); se o play() for recusado, cai no shader. */
(function () {
  var d = document, arco = d.getElementById('arco'), cv = d.getElementById('aGl'), vid = d.getElementById('aVideo');
  if (!arco) return;
  var PECAS = [
    ['h1', 'Fechamento de pescoço e ombro em lettering'], ['h2', 'Lettering na canela'],
    ['h3', 'Tudo posso naquele que me fortalece, na perna'], ['h4', 'Chicana com cartas no braço']
  ];
  var SEGURA = 4.7, TROCA = .55, PASSO = SEGURA + TROCA;
  var REC = /[?&]rec=1/.test(location.search);
  var quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var cel = matchMedia('(max-width:760px)').matches && !REC;

  function semGL() { arco.classList.add('sem-gl'); cv.hidden = true; }
  if (quieto) { semGL(); return; }
  function legenda(i) { arco.setAttribute('aria-label', PECAS[i][1] + ', tatuagem do Lukão Strong'); }
  legenda(0);

  if (cel && vid) {
    vid.hidden = false; cv.hidden = true;
    vid.src = 'img/hero/arco.mp4';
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
      'uniform sampler2D uP,uF,uD,uN;uniform float uT,uX,uS;uniform vec2 uR;',
      'float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}',
      'float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+1.),f.x),f.y);}',
      'float fbm(vec2 p){float s=0.,a=.5;for(int k=0;k<4;k++){s+=a*n(p);p*=2.03;a*=.5;}return s;}',
      'void main(){',
      ' vec2 uv=v;',
      ' vec3 pele=texture2D(uP,uv).rgb,foto=texture2D(uF,uv).rgb;vec4 dd=texture2D(uD,uv);',
      ' float ln=dd.r,ink=dd.g;',
      /* rascunho de caneta: varredura de cima para baixo com a mão tremendo */
      ' float sw=uv.y*.84+fbm(uv*vec2(3.,5.)+uS)*.16;',
      ' float pr=clamp(uT/1.1,0.,1.)*1.12;',
      ' float marc=ln*(1.-smoothstep(pr-.035,pr,sw));',
      ' float m=smoothstep(.38,.62,fbm(uv*vec2(1.6,2.4)+uS*3.1));',
      ' vec3 mc=mix(vec3(.43,.24,.86),vec3(.88,.24,.15),m);',
      /* tinta: camadas do mais escuro ao mais claro */
      ' float ip=clamp((uT-.8)/1.7,0.,1.);ip=ip*ip*(3.-2.*ip);',
      ' float th=1.02-ip*1.14;',
      ' float ia=smoothstep(th,th+.1,ink+(fbm(uv*9.+uS)-.5)*.12);',
      ' vec3 c=mix(pele,foto,ia);',
      ' float mf=1.-smoothstep(2.,2.7,uT);',
      ' c=mix(c,mc,clamp(marc*.9*(1.-ia*.75)*mf,0.,1.));',
      /* troca: a pele da próxima peça se dissolve por cima */
      ' float k=fbm(uv*3.5+uS+4.)*.7+uv.y*.3;',
      ' c=mix(c,texture2D(uN,uv).rgb,smoothstep(k-.08,k,uX*1.12));',
      ' c*=1.-h(floor(uv*uR))*.03;',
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
    var U = {}; ['uP', 'uF', 'uD', 'uN', 'uT', 'uX', 'uS', 'uR'].forEach(function (k) { U[k] = gl.getUniformLocation(pr, k); });
    gl.uniform1i(U.uP, 0); gl.uniform1i(U.uF, 1); gl.uniform1i(U.uD, 2); gl.uniform1i(U.uN, 3);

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
    function peca(i) {
      if (!cache[i]) {
        var n = 'img/hero/' + PECAS[i][0];
        cache[i] = Promise.all([carrega(n + '-p.webp'), carrega(n + '.webp'), carrega(n + '-d.webp')])
          .then(function (r) { return { p: tex(r[0]), f: tex(r[1]), d: tex(r[2]) }; });
      }
      return cache[i];
    }
    var W = 0, H = 0;
    function mede() {
      var dpr = Math.min(devicePixelRatio || 1, 2), w = Math.round(cv.clientWidth * dpr), h = Math.round(cv.clientHeight * dpr);
      if (!w || !h || (w === W && h === H)) return false;
      W = cv.width = w; H = cv.height = h; gl.viewport(0, 0, W, H); gl.uniform2f(U.uR, W, H);
      return true;
    }
    function desenha(A, B, t, x, i) {
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, A.p);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, A.f);
      gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, A.d);
      gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, (B || A).p);
      gl.uniform1f(U.uT, t); gl.uniform1f(U.uX, x); gl.uniform1f(U.uS, i * 1.37);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    function ease(x) { return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; }

    peca(0).then(function (A) {
      mede();
      if (REC) {
        Promise.all(PECAS.map(function (_, i) { return peca(i); })).then(function (ts) {
          window.__quadro = function (t) {
            mede();
            var k = Math.floor(t / PASSO) % PECAS.length, l = t - Math.floor(t / PASSO) * PASSO;
            desenha(ts[k], ts[(k + 1) % PECAS.length], Math.min(l, SEGURA), l < SEGURA ? 0 : ease(Math.min((l - SEGURA) / TROCA, 1)), k);
          };
          window.__pronto = true;
        });
        return;
      }
      peca(1);
      var atual = 0, cur = A, prox = null, t0 = performance.now(), naTela = true, raf = 0, esperando = false;
      function quadro(agora) {
        raf = 0;
        if (d.hidden || !naTela) return;
        mede();
        var l = (agora - t0) / 1000;
        if (l < SEGURA) desenha(cur, null, l, 0, atual);
        else if (!prox) {
          desenha(cur, null, SEGURA, 0, atual);
          if (!esperando) {
            esperando = true;
            var n = (atual + 1) % PECAS.length;
            peca(n).then(function (B) { prox = B; esperando = false; t0 = performance.now() - SEGURA * 1000; peca((n + 1) % PECAS.length); });
          }
        } else {
          var x = Math.min((l - SEGURA) / TROCA, 1);
          desenha(cur, prox, SEGURA, ease(x), atual);
          if (x >= 1) { atual = (atual + 1) % PECAS.length; cur = prox; prox = null; legenda(atual); t0 = agora; }
        }
        pede();
      }
      function pede() { if (!raf) raf = requestAnimationFrame(quadro); }
      pede();
      new IntersectionObserver(function (es) { naTela = es[0].isIntersecting; if (naTela) pede(); }).observe(arco);
      d.addEventListener('visibilitychange', function () { if (!d.hidden) pede(); });
      addEventListener('resize', function () { if (mede()) pede(); });
    }).catch(semGL);
  }
})();
