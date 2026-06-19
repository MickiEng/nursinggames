window.GAMES.push({
  id:    'apgar-scores',
  title: 'APGAR Scores',
  desc:  'Score the scenario + interpret the result',

  init: function(container, onDone) {

    // ── Content ───────────────────────────────────────────────
    var CONFIG = {
      title:         'APGAR Scores',
      cardLabel:     'Scenario',
      nextLabel:     'Next Scenario →',
      submitLabel:   'Submit',
      interpOptions: ['Reassuring', 'Moderately Abnormal', 'Low / Critical'],
      remarks: [
        [100, 'Perfect — every Apgar nailed first try!'],
        [80,  'Really strong - keep it up!'],
        [50,  'Getting there - keep drilling the tricky ones!'],
        [0,   'Keep at it - another round will help!']
      ]
    };

    var SIGNS = ['Appearance', 'Pulse', 'Grimace', 'Activity', 'Respiration'];
    var DESCS  = [
      ['Blue and pale',      'Body pink, limbs blue', 'All pink'],
      ['Absent',             'Less than 100',          'More than 100'],
      ['No response',        'Grimace',                'Coughing and crying'],
      ['Limp',               'Some flexion',           'Strong'],
      ['Absent',             'Irregular, slow',        'Good, crying']
    ];

    var SCENARIOS = [
      { scores: [2, 2, 2, 1, 2], total: 9, interp: 'Reassuring' },
      { scores: [1, 1, 2, 1, 0], total: 5, interp: 'Moderately Abnormal' },
      { scores: [0, 1, 0, 1, 2], total: 4, interp: 'Moderately Abnormal' },
      { scores: [2, 1, 1, 2, 2], total: 8, interp: 'Reassuring' },
      { scores: [0, 0, 0, 1, 1], total: 2, interp: 'Low / Critical' },
      { scores: [0, 1, 0, 0, 0], total: 1, interp: 'Low / Critical' }
    ];

    // ── HTML + game-specific styles ───────────────────────────
    container.innerHTML = [
      '<style>',
      '  #ag-card { align-items: stretch; justify-content: flex-start; padding: 1.1rem 1.25rem; }',
      '  .ag-inputs-row { width: 100%; display: flex; gap: 10px; }',
      '  .ag-wheel-ctrl { display: flex; align-items: center; gap: 5px; width: 100%; }',
      '  .ag-wheel-btn { width: 30px; height: 36px; flex-shrink: 0; border: 1.5px solid #ddd; border-radius: 9px; background: #f8fafc; font-size: 14px; cursor: pointer; display: flex; align-items: center; justify-content: center; color: #555; transition: background 0.15s; user-select: none; -webkit-tap-highlight-color: transparent; }',
      '  .ag-wheel-btn:active { background: #e8edf4; }',
      '  .ag-wheel-btn:disabled { opacity: 0.3; cursor: default; }',
      '  .ag-score-window { flex: 1; height: 36px; border-radius: 9px; border: 1.5px solid #ddd; background: #fff; display: flex; align-items: center; justify-content: center; font-size: 1.35rem; font-weight: 800; color: #111; transition: border-color 0.3s; }',
      '  .input-box.ok  .ag-score-window { border-color: #1D9E75; color: #0F6E56; }',
      '  .input-box.no  .ag-score-window { border-color: #e24b4a; color: #a32d2d; }',
      '  .input-box.warn .ag-score-window { border-color: #d4860a; color: #a06000; }',
      '  .input-box.ok  .game-select { border-color: #1D9E75; background: #e1f5ee; color: #0F6E56; pointer-events: none; }',
      '  .input-box.no  .game-select { border-color: #e24b4a; background: #fcebeb; color: #a32d2d; }',
      '  .input-box.warn .game-select { border-color: #d4860a; background: #fef3db; color: #a06000; }',
      '  .input-box.ok  .select-wrap::after { color: #0F6E56; }',
      '  .input-box.no  .select-wrap::after { color: #a32d2d; }',
      '  .input-box.warn .select-wrap::after { color: #a06000; }',
      '</style>',
      '<div class="wrap">',
      '  <div class="tinytask-badge">',
      '    <div class="tinytask-pill"><span>NAME</span><span>NAME</span></div>',
      '    <span class="tinytask-name">APGAR Scores</span>',
      '  </div>',
      '  <div class="progress-wrap">',
      '    <div class="prog-bar"><div class="prog-fill" id="ag-progFill" style="width:0%"></div></div>',
      '    <div class="prog-lbl" id="ag-progLbl">0 / ' + SCENARIOS.length + '</div>',
      '  </div>',
      '  <div class="q-card" id="ag-card">',
      '    <canvas id="ag-cv"></canvas>',
      '    <div class="card-label" id="ag-cardLabel">' + CONFIG.cardLabel + '</div>',
      '    <div id="ag-signTable"></div>',
      '  </div>',
      '  <div class="ag-inputs-row">',
      '    <div class="input-box" id="ag-scoreBox">',
      '      <div class="input-label">Score</div>',
      '      <div class="ag-wheel-ctrl">',
      '        <button class="ag-wheel-btn" id="ag-scoreDn">◀</button>',
      '        <div class="ag-score-window"><span id="ag-scoreVal">0</span></div>',
      '        <button class="ag-wheel-btn" id="ag-scoreUp">▶</button>',
      '      </div>',
      '    </div>',
      '    <div class="input-box" id="ag-interpBox">',
      '      <div class="input-label">Interpretation</div>',
      '      <div class="select-wrap">',
      '        <select class="game-select" id="ag-interpSelect">',
      '          <option value="">Select…</option>',
      '        </select>',
      '      </div>',
      '    </div>',
      '  </div>',
      '  <button class="submit-btn" id="ag-submitBtn">' + CONFIG.submitLabel + '</button>',
      '  <button class="next-btn" id="ag-nextBtn">' + CONFIG.nextLabel + '</button>',
      '  <div class="score">Correct: <b id="ag-sc">0</b> &nbsp;/&nbsp; Attempts: <b id="ag-at">0</b></div>',
      '</div>'
    ].join('\n');

    // ── Element refs ──────────────────────────────────────────
    var progFill    = document.getElementById('ag-progFill');
    var progLbl     = document.getElementById('ag-progLbl');
    var cv          = document.getElementById('ag-cv');
    var card        = document.getElementById('ag-card');
    var signTable   = document.getElementById('ag-signTable');
    var scoreBox    = document.getElementById('ag-scoreBox');
    var scoreValEl  = document.getElementById('ag-scoreVal');
    var scoreDn     = document.getElementById('ag-scoreDn');
    var scoreUp     = document.getElementById('ag-scoreUp');
    var interpBox   = document.getElementById('ag-interpBox');
    var interpSel   = document.getElementById('ag-interpSelect');
    var submitBtn   = document.getElementById('ag-submitBtn');
    var nextBtn     = document.getElementById('ag-nextBtn');
    var scEl        = document.getElementById('ag-sc');
    var atEl        = document.getElementById('ag-at');

    // ── Populate select options ───────────────────────────────
    CONFIG.interpOptions.forEach(function(opt) {
      var o = document.createElement('option');
      o.value = opt; o.textContent = opt;
      interpSel.appendChild(o);
    });

    // ── State ─────────────────────────────────────────────────
    var TOTAL = SCENARIOS.length;
    var deck, scenarioIdx, cur;
    var scoreVal, scoreTouched, firstTryWrong, locked, done;
    var correctCount = 0, missedCount = 0, totalChecks = 0;

    // ── Helpers ───────────────────────────────────────────────
    function updateProgress() {
      progFill.style.width = Math.round((scenarioIdx / TOTAL) * 100) + '%';
      progLbl.textContent  = scenarioIdx + ' / ' + TOTAL;
    }

    function updateScore() {
      scEl.textContent = correctCount;
      atEl.textContent = totalChecks;
    }

    function loadScenario() {
      cur = deck[scenarioIdx];
      scoreVal = 0; scoreTouched = false;
      firstTryWrong = false; locked = false; done = false;

      scoreBox.className  = 'input-box';
      interpBox.className = 'input-box';
      scoreValEl.textContent = '0';
      scoreDn.disabled = false;
      scoreUp.disabled = false;
      interpSel.value    = '';
      interpSel.disabled = false;

      submitBtn.style.display = 'block';
      nextBtn.style.display   = 'none';
      card.classList.remove('correct');
      stopConfetti(cv);

      signTable.innerHTML = '';
      SIGNS.forEach(function(sign, i) {
        var row = document.createElement('div');
        row.className   = 'sign-row';
        row.innerHTML   = '<span class="sign-name">' + sign + '</span>'
                        + '<span class="obs-chip">' + DESCS[i][cur.scores[i]] + '</span>';
        signTable.appendChild(row);
      });

      updateProgress();
    }

    function cycleScore(dir) {
      if (done) return;
      scoreVal = Math.max(0, Math.min(10, scoreVal + dir));
      scoreValEl.textContent = scoreVal;
      scoreTouched = true;
      scoreBox.className = 'input-box';
    }

    function submit() {
      if (locked || done) return;

      var hasScore  = scoreTouched;
      var hasInterp = interpSel.value !== '';

      if (!hasScore && !hasInterp) {
        scoreBox.className  = 'input-box warn';
        interpBox.className = 'input-box warn';
        setTimeout(function() {
          scoreBox.className  = 'input-box';
          interpBox.className = 'input-box';
        }, 600);
        return;
      }

      totalChecks++;
      updateScore();
      locked = true;

      var scoreRight  = hasScore  && (scoreVal === cur.total);
      var interpRight = hasInterp && (interpSel.value === cur.interp);

      if (hasScore  && !scoreRight)  firstTryWrong = true;
      if (hasInterp && !interpRight) firstTryWrong = true;

      if (scoreRight && interpRight) {
        if (!firstTryWrong) correctCount++;
        else missedCount++;
        updateScore();
        done = true;
        locked = false;

        scoreBox.className  = 'input-box ok';
        interpBox.className = 'input-box ok';
        card.classList.add('correct');

        var chips = signTable.querySelectorAll('.obs-chip');
        for (var ci = 0; ci < chips.length; ci++) {
          chips[ci].className = 'obs-chip obs-' + cur.scores[ci];
        }

        scoreDn.disabled    = true;
        scoreUp.disabled    = true;
        interpSel.disabled  = true;
        confetti(cv);

        submitBtn.style.display = 'none';
        nextBtn.style.display   = 'block';
        nextBtn.textContent = (scenarioIdx + 1 >= TOTAL) ? 'See Results →' : CONFIG.nextLabel;

      } else {
        scoreBox.className  = !hasScore  ? 'input-box warn' : scoreRight  ? 'input-box ok' : 'input-box no';
        interpBox.className = !hasInterp ? 'input-box warn' : interpRight ? 'input-box ok' : 'input-box no';
        setTimeout(function() {
          locked = false;
          scoreBox.className  = 'input-box';
          interpBox.className = 'input-box';
        }, 700);
      }
    }

    function nextScenario() {
      stopConfetti(cv);
      scenarioIdx++;
      updateProgress();
      if (scenarioIdx >= TOTAL) {
        onDone({
          correct:     correctCount,
          retries:     missedCount,
          attempts:    totalChecks,
          total:       TOTAL,
          missedItems: [],
          remarks:     CONFIG.remarks
        });
      } else {
        loadScenario();
      }
    }

    // ── Event listeners ───────────────────────────────────────
    scoreDn.addEventListener('click', function() { cycleScore(-1); });
    scoreUp.addEventListener('click', function() { cycleScore(1); });
    submitBtn.addEventListener('click', submit);
    nextBtn.addEventListener('click', nextScenario);

    // ── Start ─────────────────────────────────────────────────
    deck = shuffle(SCENARIOS.slice());
    scenarioIdx = 0;
    correctCount = 0; missedCount = 0; totalChecks = 0;
    updateScore();
    loadScenario();
  }
});
