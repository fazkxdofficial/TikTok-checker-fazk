/* TikTok checker fazk — startup sequence.
   Loading 1-100% (1.5s) -> loading.mp4 plays once -> layers page
   -> [X] unlocks after 4s -> app. */
(function () {
  'use strict';

  var LOAD_MS = 1500;           // 1% -> 100%
  var UNLOCK_S = 4;             // seconds before [X] works
  var VIDEO_FALLBACK_MS = 2500; // if the mp4 can't play/end, go on anyway

  var boot = document.getElementById('boot');
  if (!boot) { document.body.classList.remove('booting'); return; }
  var pct = document.getElementById('bootPct');
  var bar = document.getElementById('bootBar');
  var center = document.getElementById('bootCenter');
  var layers = document.getElementById('layers');
  var xBtn = document.getElementById('layersX');
  var xCount = document.getElementById('xCount');
  var hint = document.getElementById('layersHint');
  var video = document.getElementById('bootVideo');

  function setPct(n) {
    pct.innerHTML = n + '<small>%</small>';
    pct.setAttribute('aria-valuenow', n);
    bar.style.transform = 'scaleX(' + (n / 100) + ')';
  }

  var layersOpened = false;
  function openLayers() {
    if (layersOpened) return;
    layersOpened = true;
    center.classList.add('dim');
    layers.hidden = false;
    var left = UNLOCK_S;
    xCount.textContent = left;
    var t = setInterval(function () {
      left--;
      if (left > 0) {
        xCount.textContent = left;
        hint.textContent = 'Close unlocks in ' + left + 's';
      } else {
        clearInterval(t);
        xBtn.disabled = false;
        xBtn.classList.add('ready');
        xBtn.setAttribute('aria-label', 'Close');
        hint.textContent = 'You can close this now';
      }
    }, 1000);
  }

  // At 100%: play the mp4 ONCE, then show the layers page.
  function playVideoOnce() {
    center.classList.add('dim');
    video.loop = false;
    video.addEventListener('ended', openLayers);
    video.addEventListener('error', openLayers);
    setTimeout(openLayers, VIDEO_FALLBACK_MS);
    video.classList.add('show');
    video.muted = false;
    var p = video.play();
    if (p && p.catch) {
      p.catch(function () {
        video.muted = true; // autoplay with sound blocked: play silently
        var q = video.play();
        if (q && q.catch) q.catch(openLayers);
      });
    }
  }

  // ---- layers transition: layers.mp4 is a green-screen clip. A WebGL shader
  // keys the green out so only the dark panels remain and they sweep over the app.
  var trVideo = document.createElement('video');
  trVideo.src = 'layers.mp4';
  trVideo.playsInline = true;
  trVideo.setAttribute('playsinline', '');
  trVideo.setAttribute('webkit-playsinline', '');
  trVideo.preload = 'auto';
  trVideo.load(); // warm up so it starts instantly when [X] is pressed

  function runLayersTransition(onFirstFrame) {
    var fired = false;
    function first() { if (!fired) { fired = true; onFirstFrame(); } }
    var canvas = document.createElement('canvas');
    var gl = null;
    try {
      gl = canvas.getContext('webgl', { premultipliedAlpha: true, alpha: true, antialias: false }) ||
           canvas.getContext('experimental-webgl');
    } catch (e) {}
    if (!gl) { first(); return; }

    function sh(type, src) {
      var o = gl.createShader(type);
      gl.shaderSource(o, src);
      gl.compileShader(o);
      return o;
    }
    var prog = gl.createProgram();
    gl.attachShader(prog, sh(gl.VERTEX_SHADER,
      'attribute vec2 p;varying vec2 uv;void main(){uv=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}'));
    gl.attachShader(prog, sh(gl.FRAGMENT_SHADER,
      'precision mediump float;uniform sampler2D t;varying vec2 uv;' +
      'void main(){vec3 c=texture2D(t,uv).rgb;' +
      'float d=distance(c,vec3(0.,.686,.247));' +
      'float a=smoothstep(.10,.22,d)*.94;' +
      'float l=dot(c,vec3(.299,.587,.114))*1.1;' +
      'vec3 col=clamp(vec3(l+.015,l+.02,l+.05),0.,1.);' +
      'gl_FragColor=vec4(col*a,a);}'));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { first(); return; }
    gl.useProgram(prog);

    var buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 1,-1, -1,1, 1,1]), gl.STATIC_DRAW);
    var loc = gl.getAttribLocation(prog, 'p');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

    var tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.clearColor(0, 0, 0, 0);

    canvas.setAttribute('aria-hidden', 'true');
    canvas.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;object-fit:cover;' +
      'z-index:1100;pointer-events:none;';
    var v = trVideo;
    var finished = false;

    function finish() {
      if (finished) return;
      finished = true;
      first();
      try { v.pause(); } catch (e) {}
      if (canvas.parentNode) canvas.parentNode.removeChild(canvas);
    }

    function draw() {
      if (finished) return;
      if (v.videoWidth && canvas.width !== v.videoWidth) {
        canvas.width = v.videoWidth;
        canvas.height = v.videoHeight;
        gl.viewport(0, 0, canvas.width, canvas.height);
      }
      try {
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, v);
      } catch (e) { finish(); return; }
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      if (!fired) {
        document.body.appendChild(canvas); // only show once a real frame is drawn
        first();
      }
      next();
    }
    function next() {
      if (finished) return;
      if (v.requestVideoFrameCallback) v.requestVideoFrameCallback(draw);
      else requestAnimationFrame(draw);
    }

    v.addEventListener('ended', finish);
    v.addEventListener('error', finish);
    setTimeout(finish, 3500); // safety net
    try { v.currentTime = 0; } catch (e) {}
    v.muted = false; // [X] was just tapped, so sound is allowed
    var pr = v.play();
    if (pr && pr.catch) {
      pr.catch(function () {
        v.muted = true;
        var q = v.play();
        if (q && q.catch) q.catch(finish);
      });
    }
    next();
  }

  function closeLayers() {
    if (xBtn.disabled || closing) return;
    closing = true;
    xBtn.disabled = true;
    runLayersTransition(function () {
      // first panel frame is on screen: swap the loading/layers page for the app underneath
      boot.style.transition = 'opacity .12s ease';
      boot.classList.add('out');
      document.body.classList.remove('booting');
      setTimeout(function () {
        if (video && video.pause) video.pause();
        if (boot.parentNode) boot.parentNode.removeChild(boot);
      }, 300);
    });
  }
  var closing = false;

  xBtn.addEventListener('click', closeLayers);
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') closeLayers();
  });

  var start = null;
  function tick(ts) {
    if (start === null) start = ts;
    var k = Math.min((ts - start) / LOAD_MS, 1);
    setPct(1 + Math.round(k * 99));
    if (k < 1) requestAnimationFrame(tick);
    else playVideoOnce();
  }
  setPct(1);
  requestAnimationFrame(tick);
})();
