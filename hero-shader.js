(function () {
  'use strict';

  var DEFAULT_MODE = 'patch';
  var MODE_INDEX = { patch: 0, 'patch-quiet': 1, full: 2, wave: 3, settle: 4, static: 5 };
  var MODE_LABELS = {
    patch: '1 · Soft Patch (full width + bio contrast)',
    'patch-quiet': '2 · Soft Patch (quiet left comparison)',
    full: '3 · Full Cosine Denoise',
    wave: '4 · Denoising Wave',
    settle: '5 · Settle + Breath',
    static: '6 · Static Crisp Topo'
  };
  var KEY_TO_MODE = { '1': 'patch', '2': 'patch-quiet', '3': 'full', '4': 'wave', '5': 'settle', '6': 'static' };

  function initHeroShader() {
    var canvas = document.getElementById('hero-canvas');
    var hero = document.getElementById('top');
    var TOPO = window.ZURICH_TOPO;
    if (!canvas || !hero || !TOPO) return;

    var mode = DEFAULT_MODE;
    try {
      var param = new URLSearchParams(window.location.search).get('bg');
      if (param && Object.prototype.hasOwnProperty.call(MODE_INDEX, param)) {
        mode = param;
      }
    } catch (e) {
      mode = DEFAULT_MODE;
    }

    var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) mode = 'static';

    var lakePath = new Path2D(TOPO.lake);
    var contourDefs = [
      { elev: '455', color: 'rgba(16, 185, 129, 0.24)', w: 0.95 },
      { elev: '520', color: 'rgba(52, 211, 153, 0.29)', w: 1.05 },
      { elev: '595', color: 'rgba(52, 211, 153, 0.36)', w: 1.2 },
      { elev: '680', color: 'rgba(52, 211, 153, 0.32)', w: 1.05 },
      { elev: '775', color: 'rgba(110, 231, 183, 0.42)', w: 1.25 },
      { elev: '880', color: 'rgba(110, 231, 183, 0.36)', w: 1.1 },
      { elev: '990', color: 'rgba(167, 243, 208, 0.44)', w: 1.2 }
    ];
    var contourGroups = contourDefs.map(function (g) {
      return {
        color: g.color,
        w: g.w,
        paths: (TOPO.contours[g.elev] || []).map(function (d) { return new Path2D(d); })
      };
    });

    function renderTopoCanvas(w, h, dpr, blurPx) {
      var c = document.createElement('canvas');
      c.width = Math.round(w * dpr);
      c.height = Math.round(h * dpr);
      var ctx = c.getContext('2d');
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      if (blurPx > 0 && 'filter' in ctx) {
        ctx.filter = 'blur(' + blurPx + 'px)';
      }

      // Desktop: span the 1200px Zürich basin across the hero; mobile: frame Lake Zürich + Pfannenstiel + Uetliberg cleanly
      var scale, ox, oy;
      if (w < 780) {
        scale = Math.max(h / 455, w / 680);
        ox = w * 0.5 - 615 * scale;
        oy = (h - 460 * scale) * 0.48;
      } else {
        scale = Math.max(h / 440, w / 1180);
        ox = w - 1200 * scale + 20 * scale;
        oy = (h - 460 * scale) * 0.52;
      }

      ctx.save();
      ctx.translate(ox, oy);
      ctx.scale(scale, scale);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      contourGroups.forEach(function (g) {
        ctx.strokeStyle = g.color;
        ctx.lineWidth = g.w / Math.sqrt(scale);
        g.paths.forEach(function (p) { ctx.stroke(p); });
      });

      var lakeGrad = ctx.createLinearGradient(500, 100, 1180, 420);
      lakeGrad.addColorStop(0, 'rgba(16, 185, 129, 0.34)');
      lakeGrad.addColorStop(1, 'rgba(4, 120, 87, 0.17)');
      ctx.fillStyle = lakeGrad;
      ctx.fill(lakePath);
      ctx.strokeStyle = 'rgba(110, 231, 183, 0.64)';
      ctx.lineWidth = 1.45 / Math.sqrt(scale);
      ctx.stroke(lakePath);

      var zh = TOPO.landmarks && TOPO.landmarks.zurich;
      if (zh) {
        ctx.fillStyle = 'rgba(167, 243, 208, 0.90)';
        ctx.beginPath();
        ctx.arc(zh[0], zh[1], 2.5 / Math.sqrt(scale), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
      return c;
    }

    var gl = null;
    try {
      gl = canvas.getContext('webgl', { antialias: true, alpha: false, premultipliedAlpha: false });
    } catch (e) {
      gl = null;
    }

    if (!gl) {
      var drawFallback = function () {
        var rect = hero.getBoundingClientRect();
        var w = Math.max(320, Math.round(rect.width));
        var h = Math.max(260, Math.round(rect.height));
        var dpr = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
        var ctx2d = canvas.getContext('2d');
        if (!ctx2d) return;
        ctx2d.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx2d.fillStyle = '#02140f';
        ctx2d.fillRect(0, 0, w, h);
        ctx2d.globalAlpha = 0.55;
        ctx2d.drawImage(renderTopoCanvas(w, h, dpr, 0), 0, 0, w, h);
        ctx2d.globalAlpha = 1;
      };
      drawFallback();
      window.addEventListener('resize', drawFallback);
      return;
    }

    var vsSrc = [
      'attribute vec2 aPos;',
      'varying vec2 vUv;',
      'void main() {',
      '  vUv = vec2(aPos.x * 0.5 + 0.5, 0.5 - aPos.y * 0.5);',
      '  gl_Position = vec4(aPos, 0.0, 1.0);',
      '}'
    ].join('\n');

    var fsSrc = [
      'precision highp float;',
      'varying vec2 vUv;',
      'uniform sampler2D uSharp;',
      'uniform sampler2D uMid;',
      'uniform sampler2D uCoarse;',
      'uniform vec2 uRes;',
      'uniform float uTime;',
      'uniform int uMode;',
      'uniform float uNarrow;',
      '',
      'float hash21(vec2 p) {',
      '  p = fract(p * vec2(234.34, 435.345));',
      '  p += dot(p, p + 34.23);',
      '  return fract(p.x * p.y);',
      '}',
      '',
      'float vnoise(vec2 p) {',
      '  vec2 i = floor(p);',
      '  vec2 f = fract(p);',
      '  vec2 u = f * f * (3.0 - 2.0 * f);',
      '  float a = hash21(i);',
      '  float b = hash21(i + vec2(1.0, 0.0));',
      '  float c = hash21(i + vec2(0.0, 1.0));',
      '  float d = hash21(i + vec2(1.0, 1.0));',
      '  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);',
      '}',
      '',
      'float diffusionNoise(vec2 px, float t) {',
      '  float drift = t * 0.35;',
      '  float tick = floor(t * 10.0) * 0.13;',
      '  float nFine = hash21(floor(px * 0.65) + tick) + hash21(floor(px * 0.65) + vec2(17.3, 9.1) + tick) - 1.0;',
      '  float nMed  = vnoise(px * 0.045 + vec2(drift, -drift * 0.7)) * 2.0 - 1.0;',
      '  float nLow  = vnoise(px * 0.016 - vec2(drift * 0.5, drift * 0.3)) * 2.0 - 1.0;',
      '  return nFine * 0.42 + nMed * 0.38 + nLow * 0.20;',
      '}',
      '',
      'float patchNoiseLevel(vec2 cell, float t) {',
      '  float h = hash21(cell);',
      '  float wave = sin(t * 0.48 - (cell.x * 0.36 + cell.y * 0.24) + h * 6.2831);',
      '  return smoothstep(0.35, 0.96, wave) * 0.85;',
      '}',
      '',
      'void main() {',
      '  vec2 px = vUv * uRes;',
      '  vec3 bg = vec3(0.006, 0.068, 0.052);',
      '  vec2 glowCenter = mix(vec2(0.80, 0.56), vec2(0.56, 0.42), uNarrow);',
      '  float glowD = length((vUv - glowCenter) * vec2(1.2, 1.6));',
      '  bg += vec3(0.011, 0.105, 0.075) * exp(-glowD * glowD * 2.1) * 0.72;',
      '',
      '  // Visibility mask: mode 0 gently reveals western contours behind avatar/icons while protecting bio text contrast',
      '  float baseMask;',
      '  if (uMode == 1) {',
      '    baseMask = smoothstep(0.34, 0.72, vUv.x);',
      '  } else {',
      '    // Subtle continuous texture behind profile on left (0.34) rising smoothly toward Lake Zürich on right (0.95)',
      '    float wideGrad = mix(0.36, 0.96, smoothstep(0.08, 0.82, vUv.x));',
      '    // Soft contrast pocket directly underneath the bio text column so prose pops effortlessly',
      '    vec2 bioDelta = (vUv - vec2(0.54, 0.48)) / vec2(0.28, 0.42);',
      '    float bioPocket = 1.0 - 0.62 * exp(-dot(bioDelta, bioDelta) * 1.45);',
      '    baseMask = wideGrad * bioPocket;',
      '  }',
      '  // Mobile: show Lake Zürich & contours clearly around avatar/edges while keeping a soft contrast pocket behind bio text',
      '  float mobBase = mix(0.84, 0.74, smoothstep(0.05, 0.95, vUv.y));',
      '  vec2 mobBioD = (vUv - vec2(0.50, 0.69)) / vec2(0.42, 0.24);',
      '  float mobBioPocket = 1.0 - 0.46 * exp(-dot(mobBioD, mobBioD) * 1.4);',
      '  float mobileMask = mobBase * mobBioPocket;',
      '  float visMask = mix(baseMask, mobileMask, uNarrow);',
      '',
      '  float sigma = 0.0;',
      '',
      '  if (uMode == 0 || uMode == 1) {',
      '    float ps = 64.0;',
      '    vec2 gp = px / ps;',
      '    vec2 id = floor(gp);',
      '    vec2 f = fract(gp);',
      '    vec2 s = smoothstep(0.18, 0.82, f);',
      '    float n00 = patchNoiseLevel(id, uTime);',
      '    float n10 = patchNoiseLevel(id + vec2(1.0, 0.0), uTime);',
      '    float n01 = patchNoiseLevel(id + vec2(0.0, 1.0), uTime);',
      '    float n11 = patchNoiseLevel(id + vec2(1.0, 1.0), uTime);',
      '    sigma = mix(n00, mix(mix(n00, n10, s.x), mix(n01, n11, s.x), s.y), 0.58);',
      '  } else if (uMode == 2) {',
      '    float cyc = mod(uTime, 12.0);',
      '    if (cyc < 4.5) sigma = 1.0 - smoothstep(0.0, 4.5, cyc);',
      '    else if (cyc < 9.8) sigma = 0.0;',
      '    else sigma = smoothstep(9.8, 12.0, cyc);',
      '  } else if (uMode == 3) {',
      '    float front = mod(uTime * 0.10, 1.55) - 0.25;',
      '    float d = vUv.x - front;',
      '    sigma = clamp(exp(-pow((d - 0.12) * 3.8, 2.0)) * 0.90, 0.0, 1.0);',
      '  } else if (uMode == 4) {',
      '    float intro = 1.0 - smoothstep(0.0, 3.8, uTime);',
      '    vec2 id = floor(px / 68.0);',
      '    float h = hash21(id);',
      '    float breath = smoothstep(0.78, 0.99, sin(uTime * 0.34 + h * 12.0)) * 0.40;',
      '    sigma = clamp(intro + breath * (1.0 - intro), 0.0, 1.0);',
      '  } else {',
      '    sigma = 0.0;',
      '  }',
      '',
      '  float warp = sigma * sigma * 0.0040;',
      '  vec2 warpOff = vec2(',
      '    vnoise(px * 0.03 + uTime * 0.4) - 0.5,',
      '    vnoise(px * 0.03 + vec2(9.2, 4.7) - uTime * 0.35) - 0.5',
      '  ) * warp;',
      '  vec2 suv = clamp(vUv + warpOff, 0.0, 1.0);',
      '',
      '  vec4 cSharp  = texture2D(uSharp, suv);',
      '  vec4 cMid    = texture2D(uMid, suv);',
      '  vec4 cCoarse = texture2D(uCoarse, suv);',
      '',
      '  vec4 topo = mix(cSharp, cMid, smoothstep(0.05, 0.48, sigma));',
      '  topo = mix(topo, cCoarse, smoothstep(0.38, 0.88, sigma));',
      '',
      '  float signalWeight = clamp(cos(sigma * 1.48), 0.12, 1.0);',
      '  float nVal = diffusionNoise(px, uTime);',
      '  float noiseEnergy = sin(sigma * 1.5708);',
      '  float localCarrier = 0.24 + 0.76 * clamp(cCoarse.a * 2.2, 0.0, 1.0);',
      '  vec3 noiseTint = mix(vec3(0.06, 0.56, 0.40), vec3(0.40, 0.88, 0.70), clamp(nVal * 0.5 + 0.5, 0.0, 1.0));',
      '  vec3 noiseContribution = noiseTint * max(0.0, nVal + 0.22) * noiseEnergy * 0.22 * localCarrier;',
      '',
      '  vec3 cleanLayer = topo.rgb * topo.a * signalWeight;',
      '  vec3 combined = bg + (cleanLayer + noiseContribution) * visMask;',
      '  gl_FragColor = vec4(combined, 1.0);',
      '}'
    ].join('\n');

    function compile(type, src) {
      var sh = gl.createShader(type);
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      return sh;
    }

    var program = gl.createProgram();
    gl.attachShader(program, compile(gl.VERTEX_SHADER, vsSrc));
    gl.attachShader(program, compile(gl.FRAGMENT_SHADER, fsSrc));
    gl.linkProgram(program);
    gl.useProgram(program);

    var buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    var posLoc = gl.getAttribLocation(program, 'aPos');
    gl.enableVertexAttribArray(posLoc);
    gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

    var uTimeLoc = gl.getUniformLocation(program, 'uTime');
    var uResLoc = gl.getUniformLocation(program, 'uRes');
    var uModeLoc = gl.getUniformLocation(program, 'uMode');
    var uNarrowLoc = gl.getUniformLocation(program, 'uNarrow');

    function makeTex(unit, name) {
      var tex = gl.createTexture();
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.uniform1i(gl.getUniformLocation(program, name), unit);
      return tex;
    }

    var texSharp = makeTex(0, 'uSharp');
    var texMid = makeTex(1, 'uMid');
    var texCoarse = makeTex(2, 'uCoarse');

    var isNarrow = 0.0;

    function rebuildTextures() {
      var rect = hero.getBoundingClientRect();
      var w = Math.max(320, Math.round(rect.width));
      var h = Math.max(260, Math.round(rect.height));
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      isNarrow = w < 780 ? 1.0 : 0.0;

      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      gl.viewport(0, 0, canvas.width, canvas.height);

      function upload(unit, tex, blurPx) {
        var src = renderTopoCanvas(w, h, dpr, blurPx);
        gl.activeTexture(gl.TEXTURE0 + unit);
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
      }
      upload(0, texSharp, 0);
      upload(1, texMid, 3.2);
      upload(2, texCoarse, 10.5);
    }

    var startTime = performance.now();
    var modeNum = MODE_INDEX[mode];
    var rafRunning = false;

    function drawFrame(now) {
      var sec = (now - startTime) / 1000;
      gl.uniform1f(uTimeLoc, sec);
      gl.uniform2f(uResLoc, canvas.width, canvas.height);
      gl.uniform1i(uModeLoc, modeNum);
      gl.uniform1f(uNarrowLoc, isNarrow);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      if (mode !== 'static') {
        rafRunning = true;
        requestAnimationFrame(drawFrame);
      } else {
        rafRunning = false;
      }
    }

    rebuildTextures();
    window.addEventListener('resize', function () {
      rebuildTextures();
      if (mode === 'static') drawFrame(performance.now());
    });

    if (mode === 'static') {
      drawFrame(performance.now());
    } else {
      requestAnimationFrame(drawFrame);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initHeroShader);
  } else {
    initHeroShader();
  }
})();
