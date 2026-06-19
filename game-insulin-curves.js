window.GAMES.push({
  id:    'insulin-curves',
  title: 'Insulin Curves',
  desc:  'Match each insulin to its action curve',

  init: function(container, onDone) {

    // ── Content ───────────────────────────────────────────────
    var CONFIG = {
      title:     'Insulin Curves',
      cardLabel: 'Which curve matches:',
      remarks: [
        [100, 'Perfect — every insulin locked in!'],
        [80,  'Really strong - keep it up!'],
        [50,  'Getting there - keep drilling the tricky ones!'],
        [0,   'Keep at it - another round will help!']
      ]
    };

    var CURVES = [
      { id: 'rapid',   color: '#E8523A', peak: 1,  peakH: 1.0,  sig: 0.35 },
      { id: 'regular', color: '#F0A500', peak: 3,  peakH: 0.82, sig: 0.45 },
      { id: 'nph',     color: '#2BBFA4', peak: 8,  peakH: 0.68, sig: 0.55 },
      { id: 'longact', color: '#378ADD', peak: 12, peakH: 0.32, sig: 1.05 }
    ];

    var CARDS = [
      { name: 'Lispro',    curve: 0 },
      { name: 'Aspart',    curve: 0 },
      { name: 'Glulisine', curve: 0 },
      { name: 'Regular',   curve: 1 },
      { name: 'NPH',       curve: 2 },
      { name: 'Glargine',  curve: 3 },
      { name: 'Detemir',   curve: 3 }
    ];

    var THRESHOLD = 0.018;

    // ── HTML + game-specific styles ───────────────────────────
    container.innerHTML = [
      '<style>',
      '  #ic-card { overflow: visible; align-items: stretch; justify-content: flex-start; padding: 1.25rem 1.5rem; gap: 0.75rem; }',
      '  #ic-graphCanvas { position: static; inset: auto; pointer-events: auto; border-radius: 8px; }',
      '  .ic-graph-wrap { width: 100%; position: relative; padding-left: 24px; }',
      '  .ic-graph-canvas { width: 100%; display: block; border-radius: 8px; }',
      '  .ic-axis-y { position: absolute; left: -10px; top: 50%; transform: translateY(-50%) rotate(-90deg); font-size: 11px; font-weight: 500; color: #94a3b8; }',
      '  .ic-axis-x { text-align: center; font-size: 11px; font-weight: 500; color: #94a3b8; margin-top: 4px; }',
      '  .ic-color-btns { display: flex; gap: 12px; justify-content: center; margin-top: 0.25rem; }',
      '  .ic-cbtn { width: 40px; height: 40px; border-radius: 50%; border: 3px solid transparent; cursor: pointer; transition: transform 0.15s, box-shadow 0.15s; outline: none; background: none; display: flex; align-items: center; justify-content: center; }',
      '  .ic-cbtn:active { transform: scale(0.9); }',
      '  .ic-cbtn .dot { width: 28px; height: 28px; border-radius: 50%; display: flex; align-items: center; justify-content: center; color: #fff; font-size: 12px; font-weight: 800; }',
      '  .ic-cbtn.selected { border-color: #111; box-shadow: 0 0 0 2px #11111133; }',
      '  .ic-cbtn:disabled { opacity: 0.4; cursor: default; }',
      '</style>',
      '<div class="wrap">',
      '  <div class="tinytask-badge">',
      '    <div class="tinytask-pill"><span>NAME</span><span>NAME</span></div>',
      '    <span class="tinytask-name">Insulin Curves</span>',
      '  </div>',
      '  <div class="progress-wrap">',
      '    <div class="prog-bar"><div class="prog-fill" id="ic-progFill" style="width:0%"></div></div>',
      '    <div class="prog-lbl" id="ic-progLbl">0 / ' + CARDS.length + '</div>',
      '  </div>',
      '  <div class="q-card" id="ic-card">',
      '    <canvas id="ic-cv"></canvas>',
      '    <div class="card-label">' + CONFIG.cardLabel + '</div>',
      '    <div class="card-name" id="ic-cardName">—</div>',
      '    <div class="ic-graph-wrap">',
      '      <div class="ic-axis-y">Effect</div>',
      '      <canvas class="ic-graph-canvas" id="ic-graphCanvas" height="200"></canvas>',
      '      <div class="ic-axis-x">Hours</div>',
      '    </div>',
      '    <div class="ic-color-btns" id="ic-colorBtns"></div>',
      '  </div>',
      '  <button class="next-btn" id="ic-nextBtn">Next Insulin →</button>',
      '  <div class="score">Correct: <b id="ic-sc">0</b> &nbsp;/&nbsp; Attempts: <b id="ic-at">0</b></div>',
      '</div>'
    ].join('\n');

    // ── Element refs ──────────────────────────────────────────
    var progFill  = document.getElementById('ic-progFill');
    var progLbl   = document.getElementById('ic-progLbl');
    var cv        = document.getElementById('ic-cv');
    var card      = document.getElementById('ic-card');
    var cardName  = document.getElementById('ic-cardName');
    var graphCanvas = document.getElementById('ic-graphCanvas');
    var colorBtns = document.getElementById('ic-colorBtns');
    var nextBtn   = document.getElementById('ic-nextBtn');
    var scEl      = document.getElementById('ic-sc');
    var atEl      = document.getElementById('ic-at');

    // ── State ─────────────────────────────────────────────────
    var deck, cardIdx, cur;
    var firstTryWrong = false, done = false;
    var correctCount = 0, missedCount = 0, totalChecks = 0, sc = 0;
    var missedItems = [];

    // ── Graph math ────────────────────────────────────────────
    function curveY(c, t) {
      if (t <= 0) return 0;
      var mu  = Math.log(c.peak);
      var sig = c.sig || 0.55;
      var val = Math.exp(-Math.pow(Math.log(t) - mu, 2) / (2 * sig * sig));
      return c.peakH * val;
    }

    function findThresholdT(c, tMin, tMax, rising) {
      for (var i = 0; i < 60; i++) {
        var mid = (tMin + tMax) / 2;
        var y   = curveY(c, mid);
        if (rising) { if (y < THRESHOLD) tMin = mid; else tMax = mid; }
        else        { if (y > THRESHOLD) tMin = mid; else tMax = mid; }
      }
      return (tMin + tMax) / 2;
    }

    function drawGraph(highlightIdx) {
      var W = graphCanvas.offsetWidth || 380;
      graphCanvas.width = W;
      var H = graphCanvas.height;
      var ctx = graphCanvas.getContext('2d');
      ctx.clearRect(0, 0, W, H);

      var padL = 8, padR = 8, padT = 10, padB = 44;
      var gW = W - padL - padR;
      var gH = H - padT - padB;

      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth   = 1.5;
      ctx.beginPath();
      ctx.moveTo(padL, padT);
      ctx.lineTo(padL, padT + gH);
      ctx.lineTo(padL + gW, padT + gH);
      ctx.stroke();

      ctx.fillStyle = '#94a3b8';
      ctx.font      = '500 10px system-ui';
      ctx.textAlign = 'center';
      [0, 4, 8, 12, 16, 20, 24].forEach(function(h) {
        var x = padL + (h / 24) * gW;
        ctx.beginPath();
        ctx.moveTo(x, padT + gH);
        ctx.lineTo(x, padT + gH + 5);
        ctx.strokeStyle = '#cbd5e1';
        ctx.lineWidth   = 1;
        ctx.stroke();
        ctx.fillText(h, x, padT + gH + 17);
      });

      CURVES.forEach(function(c, i) {
        var alpha = 1, lw = 2.5;
        if (highlightIdx !== null && highlightIdx !== undefined) {
          if (i === highlightIdx) { lw = 3.5; alpha = 1; }
          else { alpha = 0.15; lw = 2; }
        }

        var tRise = findThresholdT(c, 0.01, c.peak, true);
        var tFall = findThresholdT(c, c.peak, 24, false);

        ctx.globalAlpha = alpha;
        ctx.strokeStyle = c.color;
        ctx.lineWidth   = lw;
        ctx.lineJoin    = 'round';
        ctx.lineCap     = 'round';
        ctx.beginPath();
        var steps = 400, first = true;
        for (var s = 0; s <= steps; s++) {
          var t  = tRise + (s / steps) * (tFall - tRise);
          var y  = curveY(c, t);
          var px = padL + (t / 24) * gW;
          var py = padT + gH - y * gH * 0.88;
          if (first) { ctx.moveTo(px, py); first = false; }
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
        ctx.globalAlpha = 1;
      });
    }

    // ── Mechanics ─────────────────────────────────────────────
    function updateProgress() {
      progFill.style.width = Math.round((cardIdx / CARDS.length) * 100) + '%';
      progLbl.textContent  = cardIdx + ' / ' + CARDS.length;
    }

    function updateScore() {
      scEl.textContent = sc;
      atEl.textContent = totalChecks;
    }

    function disableBtns() {
      for (var i = 0; i < CURVES.length; i++) {
        var b = document.getElementById('ic-cbtn' + i);
        if (b) b.disabled = true;
      }
    }

    function buildColorBtns() {
      colorBtns.innerHTML = '';
      CURVES.forEach(function(c, i) {
        var btn    = document.createElement('button');
        btn.className = 'ic-cbtn';
        btn.id        = 'ic-cbtn' + i;
        var letter    = String.fromCharCode(65 + i);
        btn.innerHTML = '<div class="dot" style="background:' + c.color + '">' + letter + '</div>';
        btn.addEventListener('click', (function(idx) {
          return function() { onColorPick(idx); };
        })(i));
        btn.addEventListener('mouseenter', (function(idx) {
          return function() { if (!done) drawGraph(idx); };
        })(i));
        btn.addEventListener('mouseleave', function() { if (!done) drawGraph(null); });
        colorBtns.appendChild(btn);
      });
    }

    function onColorPick(i) {
      if (done) return;
      totalChecks++;
      updateScore();
      var correct = cur.curve;

      if (i === correct) {
        done = true;
        if (!firstTryWrong) { correctCount++; sc++; }
        else missedCount++;
        updateScore();
        card.classList.add('correct');
        drawGraph(correct);
        document.getElementById('ic-cbtn' + i).classList.add('selected');
        disableBtns();
        confetti(cv);
        nextBtn.textContent  = (cardIdx + 1 >= CARDS.length) ? 'See Results →' : 'Next Insulin →';
        nextBtn.style.display = 'block';

      } else {
        firstTryWrong = true;
        if (missedItems.indexOf(cur.name) === -1) missedItems.push(cur.name);
        card.classList.remove('correct');
        card.style.borderColor = '#e24b4a';
        setTimeout(function() { card.style.borderColor = ''; }, 400);
        drawGraph(i);
        setTimeout(function() { if (!done) drawGraph(null); }, 600);
      }
    }

    function nextCard() {
      stopConfetti(cv);
      cardIdx++;
      updateProgress();
      if (cardIdx >= CARDS.length) {
        onDone({
          correct:     correctCount,
          retries:     missedCount,
          attempts:    totalChecks,
          total:       CARDS.length,
          missedItems: missedItems.slice(),
          remarks:     CONFIG.remarks
        });
        return;
      }
      cur = deck[cardIdx];
      done = false; firstTryWrong = false;
      card.classList.remove('correct');
      card.style.borderColor = '';
      nextBtn.style.display  = 'none';
      cardName.textContent   = cur.name;
      buildColorBtns();
      drawGraph(null);
    }

    // ── Event listeners ───────────────────────────────────────
    nextBtn.addEventListener('click', nextCard);

    // ── Start ─────────────────────────────────────────────────
    deck = shuffle(CARDS);
    cardIdx = 0;
    correctCount = 0; missedCount = 0; totalChecks = 0; sc = 0; missedItems = [];
    done = false; firstTryWrong = false;
    cur = deck[0];
    nextBtn.style.display = 'none';
    card.classList.remove('correct');
    buildColorBtns();
    cardName.textContent = cur.name;
    updateProgress(); updateScore();
    setTimeout(function() { drawGraph(null); }, 50);
  }
});
