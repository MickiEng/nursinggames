window.GAMES.push({
  id:    'diabetes-dx',
  title: 'Diabetes Dx',
  desc:  'Lab value → Normal / Prediabetes / Diabetes',

  init: function(container, onDone) {

    // ── Content ───────────────────────────────────────────────
    var CONFIG = {
      title: 'Diabetes Dx',
      remarks: [
        [100, 'Perfect — nailed every threshold!'],
        [80,  'Really strong - keep it up!'],
        [50,  'Getting there - keep drilling the tricky ones!'],
        [0,   'Keep at it - another round will help!']
      ]
    };

    var ALL = [
      { name: 'HbA1C',                        val: '5.2%',      ans: 'Normal',      range: '< 5.7%' },
      { name: 'HbA1C',                        val: '6.1%',      ans: 'Prediabetes', range: '5.7%–6.4%' },
      { name: 'HbA1C',                        val: '7.8%',      ans: 'Diabetes',    range: '≥ 6.5%' },
      { name: 'Fasting Plasma Glucose',       val: '88 mg/dL',  ans: 'Normal',      range: '< 100 mg/dL' },
      { name: 'Fasting Plasma Glucose',       val: '112 mg/dL', ans: 'Prediabetes', range: '100–125 mg/dL' },
      { name: 'Fasting Plasma Glucose',       val: '145 mg/dL', ans: 'Diabetes',    range: '≥ 126 mg/dL' },
      { name: '2-Hour OGTT',                  val: '118 mg/dL', ans: 'Normal',      range: '< 140 mg/dL' },
      { name: '2-Hour OGTT',                  val: '165 mg/dL', ans: 'Prediabetes', range: '140–199 mg/dL' },
      { name: '2-Hour OGTT',                  val: '225 mg/dL', ans: 'Diabetes',    range: '≥ 200 mg/dL' },
      { name: 'Random Glucose with Symptoms', val: '310 mg/dL', ans: 'Diabetes',    range: '≥ 200 mg/dL' }
    ];

    // ── HTML + game-specific styles ───────────────────────────
    container.innerHTML = [
      '<style>',
      '  .ddx-test-name { font-size: 12px; font-weight: 600; color: #fff; background: #378ADD; border-radius: 8px; padding: 5px 14px; text-align: center; }',
      '  .ddx-range { font-size: 1.1rem; font-weight: 700; color: #378ADD; text-align: center; display: none; }',
      '  #ddx-card { gap: 0.6rem; }',
      '</style>',
      '<div class="wrap">',
      '  <div class="tinytask-badge">',
      '    <div class="tinytask-pill"><span>NAME</span><span>NAME</span></div>',
      '    <span class="tinytask-name">Diabetes Dx</span>',
      '  </div>',
      '  <div class="progress-wrap">',
      '    <div class="prog-bar"><div class="prog-fill" id="ddx-progFill" style="width:0%"></div></div>',
      '    <div class="prog-lbl" id="ddx-progLbl">0 / ' + ALL.length + '</div>',
      '  </div>',
      '  <div class="q-card" id="ddx-card">',
      '    <canvas id="ddx-cv"></canvas>',
      '    <div class="ddx-test-name" id="ddx-dispName">—</div>',
      '    <div class="card-name" id="ddx-dispVal">—</div>',
      '    <div class="ddx-range" id="ddx-range"></div>',
      '  </div>',
      '  <div class="streak" id="ddx-stk">🔥 <span id="ddx-stkN">0</span> in a row</div>',
      '  <div class="btn-row">',
      '    <button class="abtn" id="ddx-bN">Normal</button>',
      '    <button class="abtn" id="ddx-bP">Prediabetes</button>',
      '    <button class="abtn" id="ddx-bD">Diabetes</button>',
      '  </div>',
      '  <button class="next-btn" id="ddx-nextBtn">Next →</button>',
      '  <div class="score">Correct: <b id="ddx-sc">0</b> &nbsp;/&nbsp; Attempts: <b id="ddx-at">0</b></div>',
      '</div>'
    ].join('\n');

    // ── Element refs ──────────────────────────────────────────
    var progFill = document.getElementById('ddx-progFill');
    var progLbl  = document.getElementById('ddx-progLbl');
    var cv       = document.getElementById('ddx-cv');
    var dispName = document.getElementById('ddx-dispName');
    var dispVal  = document.getElementById('ddx-dispVal');
    var rangeEl  = document.getElementById('ddx-range');
    var stkEl    = document.getElementById('ddx-stk');
    var stkN     = document.getElementById('ddx-stkN');
    var bN       = document.getElementById('ddx-bN');
    var bP       = document.getElementById('ddx-bP');
    var bD       = document.getElementById('ddx-bD');
    var nextBtn  = document.getElementById('ddx-nextBtn');
    var scEl     = document.getElementById('ddx-sc');
    var atEl     = document.getElementById('ddx-at');

    // ── State ─────────────────────────────────────────────────
    var deck, idx, cur;
    var locked = false, sc = 0, at = 0, streak = 0, firstTryCorrect = 0;
    var currentWasWrong = false;

    // ── Helpers ───────────────────────────────────────────────
    function updateProgress() {
      progFill.style.width = Math.round((idx / ALL.length) * 100) + '%';
      progLbl.textContent  = idx + ' / ' + ALL.length;
    }

    function updateScore() {
      scEl.textContent = sc;
      atEl.textContent = at;
    }

    function updateStreak() {
      if (streak >= 2) { stkN.textContent = streak; stkEl.style.display = 'block'; }
      else stkEl.style.display = 'none';
    }

    function resetBtns() {
      [bN, bP, bD].forEach(function(b) { b.className = 'abtn'; b.disabled = false; });
    }

    function render() {
      if (!cur) return;
      dispName.textContent = cur.name;
      dispVal.textContent  = cur.val;
    }

    function guess(choice) {
      if (locked) return;
      locked = true;
      at++;
      var map = { Normal: bN, Prediabetes: bP, Diabetes: bD };
      var btn = map[choice];
      [bN, bP, bD].forEach(function(b) { b.disabled = true; });

      if (choice === cur.ans) {
        if (!currentWasWrong) { sc++; streak++; firstTryCorrect++; }
        else streak = 0;
        btn.className = 'abtn confirmed';
        updateScore(); updateStreak(); confetti(cv);
        setTimeout(function() {
          rangeEl.textContent  = cur.range;
          rangeEl.style.display = 'block';
          nextBtn.textContent  = (idx + 1 >= ALL.length) ? 'See Results →' : 'Next →';
          nextBtn.style.display = 'block';
        }, 700);

      } else {
        streak = 0;
        currentWasWrong = true;
        btn.className = 'abtn wrong-hl';
        updateScore(); updateStreak();
        setTimeout(function() {
          btn.className = 'abtn';
          [bN, bP, bD].forEach(function(b) { b.disabled = false; });
          locked = false;
        }, 700);
      }
    }

    function nextQ() {
      stopConfetti(cv);
      idx++;
      updateProgress();
      if (idx >= ALL.length) {
        onDone({
          correct:     firstTryCorrect,
          retries:     ALL.length - firstTryCorrect,
          attempts:    at,
          total:       ALL.length,
          missedItems: [],
          remarks:     CONFIG.remarks
        });
      } else {
        cur = deck[idx];
        currentWasWrong = false;
        rangeEl.style.display = 'none';
        nextBtn.style.display = 'none';
        resetBtns();
        render();
        locked = false;
      }
    }

    // ── Event listeners ───────────────────────────────────────
    bN.addEventListener('click', function() { guess('Normal'); });
    bP.addEventListener('click', function() { guess('Prediabetes'); });
    bD.addEventListener('click', function() { guess('Diabetes'); });
    nextBtn.addEventListener('click', nextQ);

    // ── Start ─────────────────────────────────────────────────
    deck = shuffle(ALL);
    idx = 0; sc = 0; at = 0; streak = 0; firstTryCorrect = 0;
    currentWasWrong = false; locked = false;
    cur = deck[0];
    rangeEl.style.display = 'none';
    nextBtn.style.display = 'none';
    render();
    updateProgress(); updateScore(); updateStreak();
  }
});
