window.GAMES.push({
  id:    'cranial-nerves',
  title: 'Cranial Nerves',
  desc:  'Nerve name or number → Sensory / Motor / Both',

  init: function(container, onDone) {

    // ── Content ───────────────────────────────────────────────
    var CONFIG = {
      title: 'Cranial Nerves',
      remarks: [
        [100, 'Perfect — first try on every nerve!'],
        [80,  'Really strong - keep it up!'],
        [50,  'Getting there - keep drilling the tricky ones!'],
        [0,   'Keep at it - another round will help!']
      ]
    };

    var ALL = [
      {r:'I',    name:'Olfactory',         type:'Sensory'},
      {r:'II',   name:'Optic',             type:'Sensory'},
      {r:'III',  name:'Oculomotor',        type:'Motor'},
      {r:'IV',   name:'Trochlear',         type:'Motor'},
      {r:'V',    name:'Trigeminal',        type:'Both'},
      {r:'VI',   name:'Abducens',          type:'Motor'},
      {r:'VII',  name:'Facial',            type:'Both'},
      {r:'VIII', name:'Vestibulocochlear', type:'Sensory'},
      {r:'IX',   name:'Glossopharyngeal',  type:'Both'},
      {r:'X',    name:'Vagus',             type:'Both'},
      {r:'XI',   name:'Accessory',         type:'Motor'},
      {r:'XII',  name:'Hypoglossal',       type:'Motor'}
    ];

    // ── HTML + game-specific styles ───────────────────────────
    // Style tag inside container is auto-removed when container.innerHTML is cleared
    container.innerHTML = [
      '<style>',
      '  .cn-card  { min-height: 190px !important; }',
      '  .cn-big   { font-size: clamp(1.6rem, 5vw, 2.2rem); font-weight: 800; color: #111; text-align: center; line-height: 1.15; }',
      '  .flip-hint { position: absolute; top: 11px; right: 14px; font-size: 10px; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase; color: #378add; cursor: pointer; opacity: 0.75; transition: opacity 0.15s; user-select: none; }',
      '  .flip-hint:hover { opacity: 1; }',
      '</style>',

      '<div class="wrap">',
      '  <div class="tinytask-badge">',
      '    <div class="tinytask-pill"><span>NAME</span><span>NAME</span></div>',
      '    <span class="tinytask-name">Cranial Nerves</span>',
      '  </div>',
      '  <div class="progress-wrap">',
      '    <div class="prog-bar"><div class="prog-fill" id="cn-progFill" style="width:0%"></div></div>',
      '    <div class="prog-lbl" id="cn-progLbl">0 / 12</div>',
      '  </div>',
      '  <div class="q-card cn-card" id="cn-card">',
      '    <canvas id="cn-cv"></canvas>',
      '    <div class="flip-hint" id="cn-flipHint">Flip for Number</div>',
      '    <div class="cn-big" id="cn-disp">—</div>',
      '  </div>',
      '  <div class="streak" id="cn-stk">🔥 <span id="cn-stkN">0</span> in a row</div>',
      '  <div class="btn-row">',
      '    <button class="abtn" id="cn-bS">Sensory</button>',
      '    <button class="abtn" id="cn-bM">Motor</button>',
      '    <button class="abtn" id="cn-bB">Both</button>',
      '  </div>',
      '  <div class="score">Correct: <b id="cn-sc">0</b> &nbsp;/&nbsp; Attempts: <b id="cn-at">0</b></div>',
      '</div>'
    ].join('\n');

    // ── Element refs ──────────────────────────────────────────
    var progFill = document.getElementById('cn-progFill');
    var progLbl  = document.getElementById('cn-progLbl');
    var cv       = document.getElementById('cn-cv');
    var flipHint = document.getElementById('cn-flipHint');
    var disp     = document.getElementById('cn-disp');
    var stkEl    = document.getElementById('cn-stk');
    var stkN     = document.getElementById('cn-stkN');
    var bS       = document.getElementById('cn-bS');
    var bM       = document.getElementById('cn-bM');
    var bB       = document.getElementById('cn-bB');
    var scEl     = document.getElementById('cn-sc');
    var atEl     = document.getElementById('cn-at');

    // ── State ─────────────────────────────────────────────────
    var mode = 'name', deck = [], idx = 0, cur = null;
    var locked = false, sc = 0, at = 0, streak = 0, firstTryCorrect = 0;
    var currentWasWrong = false, missedItems = [];

    // ── Mechanics ─────────────────────────────────────────────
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

    function render() {
      if (!cur) return;
      disp.textContent = mode === 'name' ? cur.name : 'CN ' + cur.r;
    }

    function setMode(m) {
      mode = m;
      flipHint.textContent = m === 'name' ? 'Flip for Number' : 'Flip for Name';
      render();
    }

    function resetBtns() {
      [bS, bM, bB].forEach(function(b) { b.className = 'abtn'; b.disabled = false; });
    }

    function guess(choice) {
      if (locked) return;
      locked = true;
      at++;
      var btn = choice === 'Sensory' ? bS : choice === 'Motor' ? bM : bB;
      [bS, bM, bB].forEach(function(b) { b.disabled = true; });

      if (choice === cur.type) {
        if (!currentWasWrong) { sc++; streak++; firstTryCorrect++; }
        else streak = 0;
        btn.className = 'abtn confirmed';
        updateScore(); updateStreak(); confetti(cv);
        setTimeout(function() {
          stopConfetti(cv);
          idx++;
          updateProgress();
          if (idx >= ALL.length) {
            onDone({
              correct:     firstTryCorrect,
              retries:     ALL.length - firstTryCorrect,
              attempts:    at,
              total:       ALL.length,
              missedItems: missedItems.slice(),
              remarks:     CONFIG.remarks
            });
          } else {
            cur = deck[idx];
            currentWasWrong = false;
            resetBtns();
            render();
            locked = false;
          }
        }, 1500);

      } else {
        streak = 0;
        currentWasWrong = true;
        if (missedItems.indexOf(cur.name) === -1) missedItems.push(cur.name);
        btn.className = 'abtn wrong-hl';
        updateScore(); updateStreak();
        setTimeout(function() {
          btn.className = 'abtn';
          [bS, bM, bB].forEach(function(b) { b.disabled = false; });
          locked = false;
        }, 700);
      }
    }

    // ── Event listeners ───────────────────────────────────────
    bS.addEventListener('click', function() { guess('Sensory'); });
    bM.addEventListener('click', function() { guess('Motor'); });
    bB.addEventListener('click', function() { guess('Both'); });
    flipHint.addEventListener('click', function() { setMode(mode === 'name' ? 'number' : 'name'); });

    // ── Start ─────────────────────────────────────────────────
    deck = shuffle(ALL);
    idx = 0; sc = 0; at = 0; streak = 0; firstTryCorrect = 0;
    currentWasWrong = false; locked = false; missedItems = [];
    cur = deck[0];
    setMode('name');
    updateProgress();
    updateScore();
    updateStreak();
  }
});
