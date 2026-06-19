window.GAMES.push({
  id:    'clinical-signs',
  title: 'Clinical Signs',
  desc:  'Sign name → what it indicates',

  init: function(container, onDone) {

    // ── Content ───────────────────────────────────────────────
    var CONFIG = {
      title:      'Clinical Signs',
      cardLabel:  'What does this sign indicate?',
      correctMsg: 'Correct! ✓',
      wrongMsg:   'Not quite — try again!',
      remarks: [
        [100, 'Perfect — every sign, no hesitation!'],
        [80,  'Really strong - keep it up!'],
        [50,  'Getting there - keep drilling the tricky ones!'],
        [0,   'Keep at it - another round will help!']
      ]
    };

    var SIGNS = [
      { name: "Babinski Reflex",   meaning: "Upper motor neuron lesion" },
      { name: "Cushing's Triad",   meaning: "Increased intracranial pressure" },
      { name: "Kernig's Sign",     meaning: "Meningitis" },
      { name: "Brudzinski's Sign", meaning: "Meningitis" },
      { name: "Romberg Test",      meaning: "Cerebellar / proprioception deficit" },
      { name: "Battle's Sign",     meaning: "Basilar skull fracture" },
      { name: "Murphy's Sign",     meaning: "Cholecystitis" },
      { name: "McBurney's Sign",   meaning: "Appendicitis" },
      { name: "Rovsing's Sign",    meaning: "Appendicitis" },
      { name: "Cullen's Sign",     meaning: "Intra-abdominal bleed or pancreatitis" },
      { name: "Beck's Triad",      meaning: "Cardiac tamponade" },
      { name: "Chvostek's Sign",   meaning: "Hypocalcemia" },
      { name: "Trousseau's Sign",  meaning: "Hypocalcemia" },
      { name: "Phalen's Test",     meaning: "Carpal tunnel syndrome" },
      { name: "Tinel's Sign",      meaning: "Carpal tunnel syndrome" },
      { name: "Chadwick's Sign",   meaning: "Early pregnancy" },
      { name: "Goodell's Sign",    meaning: "Early pregnancy" },
      { name: "Hegar's Sign",      meaning: "Early pregnancy" }
    ];

    // ── HTML ──────────────────────────────────────────────────
    container.innerHTML = [
      '<style>',
      '  #cs-card { min-height: 140px !important; }',
      '</style>',
      '<div class="wrap">',
      '  <div class="tinytask-badge">',
      '    <div class="tinytask-pill"><span>NAME</span><span>NAME</span></div>',
      '    <span class="tinytask-name">Clinical Signs</span>',
      '  </div>',
      '  <div class="progress-wrap">',
      '    <div class="prog-bar"><div class="prog-fill" id="cs-progFill" style="width:0%"></div></div>',
      '    <div class="prog-lbl" id="cs-progLbl">0 / ' + SIGNS.length + '</div>',
      '  </div>',
      '  <div class="q-card" id="cs-card">',
      '    <canvas id="cs-cv"></canvas>',
      '    <div class="card-label">' + CONFIG.cardLabel + '</div>',
      '    <div class="card-name" id="cs-display">—</div>',
      '    <div class="feedback-msg" id="cs-feedback"></div>',
      '  </div>',
      '  <div class="streak" id="cs-stk">🔥 <span id="cs-stkN">0</span> in a row</div>',
      '  <div class="ans-grid" id="cs-ansGrid"></div>',
      '  <div class="score">Correct: <b id="cs-sc">0</b> &nbsp;/&nbsp; Attempts: <b id="cs-at">0</b></div>',
      '</div>'
    ].join('\n');

    // ── Element refs ──────────────────────────────────────────
    var progFill = document.getElementById('cs-progFill');
    var progLbl  = document.getElementById('cs-progLbl');
    var cv       = document.getElementById('cs-cv');
    var display  = document.getElementById('cs-display');
    var feedback = document.getElementById('cs-feedback');
    var stkEl    = document.getElementById('cs-stk');
    var stkN     = document.getElementById('cs-stkN');
    var ansGrid  = document.getElementById('cs-ansGrid');
    var scEl     = document.getElementById('cs-sc');
    var atEl     = document.getElementById('cs-at');

    // ── State ─────────────────────────────────────────────────
    var deck, idx, sc, at, firstTryCorrect, streak, currentWasWrong, missedItems;
    var currentBtnMap = {};

    // ── Helpers ───────────────────────────────────────────────
    function getWrongOptions(correct, count) {
      var pool = SIGNS.filter(function(s) { return s.meaning !== correct; })
                      .map(function(s) { return s.meaning; });
      pool = pool.filter(function(v, i, a) { return a.indexOf(v) === i; });
      return shuffle(pool).slice(0, count);
    }

    function updateProgress() {
      progFill.style.width = Math.round((idx / deck.length) * 100) + '%';
      progLbl.textContent  = idx + ' / ' + deck.length;
    }

    function updateScore() {
      scEl.textContent = sc;
      atEl.textContent = at;
    }

    function updateStreak() {
      if (streak >= 2) { stkN.textContent = streak; stkEl.style.display = 'block'; }
      else stkEl.style.display = 'none';
    }

    function setFeedback(msg, type) {
      feedback.textContent = msg;
      feedback.className   = 'feedback-msg' + (type ? ' ' + type : '');
    }

    function loadQuestion() {
      currentWasWrong = false;
      setFeedback('', '');
      updateProgress();

      var q    = deck[idx];
      display.textContent = q.name;

      var opts = shuffle([q.meaning].concat(getWrongOptions(q.meaning, 3)));
      ansGrid.innerHTML = '';
      currentBtnMap = {};
      opts.forEach(function(opt) {
        var btn = document.createElement('button');
        btn.className   = 'abtn';
        btn.textContent = opt;
        currentBtnMap[opt] = btn;
        btn.addEventListener('click', function() { handleTap(opt, btn); });
        ansGrid.appendChild(btn);
      });
    }

    function handleTap(chosen, btn) {
      var q = deck[idx];
      if (btn.classList.contains('confirmed') || btn.classList.contains('wrong-hl')) return;

      at++;
      updateScore();

      if (chosen === q.meaning) {
        if (!currentWasWrong) { firstTryCorrect++; sc++; streak++; }
        else { streak = 0; }

        btn.className = 'abtn confirmed';
        Object.keys(currentBtnMap).forEach(function(o) {
          if (o !== q.meaning) { currentBtnMap[o].className = 'abtn'; currentBtnMap[o].disabled = true; }
        });

        setFeedback(CONFIG.correctMsg, 'ok');
        updateScore(); updateStreak(); confetti(cv);

        setTimeout(function() {
          stopConfetti(cv);
          idx++;
          updateProgress();
          if (idx >= deck.length) {
            onDone({
              correct:     firstTryCorrect,
              retries:     deck.length - firstTryCorrect,
              attempts:    at,
              total:       deck.length,
              missedItems: missedItems.slice(),
              remarks:     CONFIG.remarks
            });
          } else {
            loadQuestion();
          }
        }, 1500);

      } else {
        streak = 0;
        currentWasWrong = true;
        if (missedItems.indexOf(q.name) === -1) missedItems.push(q.name);
        btn.className = 'abtn wrong-hl';
        setFeedback(CONFIG.wrongMsg, 'err');
        updateStreak();
        setTimeout(function() { btn.className = 'abtn'; }, 700);
      }
    }

    // ── Start ─────────────────────────────────────────────────
    deck = shuffle(SIGNS);
    idx = 0; sc = 0; at = 0; firstTryCorrect = 0; streak = 0;
    currentWasWrong = false; missedItems = [];
    updateScore(); updateStreak();
    loadQuestion();
  }
});
