window.GAMES.push({
  id:    'milestone-match',
  title: 'Milestone Match',
  desc:  'Age → correct developmental milestones',

  init: function(container, onDone) {

    // ── Content ───────────────────────────────────────────────
    var CONFIG = {
      title:        'Milestone Match',
      cardLabel:    'Match the milestones at:',
      nextLabel:    'Next Age →',
      submitLabel:  'Submit',
      wheelLabels:  ['Physical /<br>Motor', 'Cognitive /<br>Language', 'Social /<br>Emotional'],
      remarks: [
        [100, 'Perfect — all milestones locked in!'],
        [80,  'Really strong - keep it up!'],
        [50,  'Getting there - keep drilling the tricky ones!'],
        [0,   'Keep at it - another round will help!']
      ]
    };

    var CARDS = [
      { name: '1 year',  w: [0, 0, 0] },
      { name: '2 years', w: [1, 1, 1] },
      { name: '3 years', w: [2, 2, 2] },
      { name: '4 years', w: [3, 3, 3] },
      { name: '5 years', w: [4, 4, 4] }
    ];

    var WHEELS = [
      ['Walks', 'Throws a ball', 'Jumps in place', 'Hops', 'Skips'],
      ['2-3 single words', '2-3 word phrases', 'Sentences', 'Speech all understandable', 'Copies figures'],
      ['Plays peek-a-boo', 'Imitates', 'Sings songs', 'Imaginative play', 'Dresses self']
    ];

    var NWHEELS = WHEELS.length;

    // ── HTML + game-specific styles ───────────────────────────
    container.innerHTML = [
      '<style>',
      '  .mm-wheels-wrap { width: 100%; background: #fff; border-radius: 20px; border: 1.5px solid #e2e8f0; padding: 1rem 1.25rem 1.25rem; }',
      '  .mm-wheels-title { font-size: 12px; font-weight: 500; color: #94a3b8; text-align: center; margin-bottom: 0.9rem; }',
      '</style>',
      '<div class="wrap">',
      '  <div class="tinytask-badge">',
      '    <div class="tinytask-pill"><span>NAME</span><span>NAME</span></div>',
      '    <span class="tinytask-name">Milestone Match</span>',
      '  </div>',
      '  <div class="progress-wrap">',
      '    <div class="prog-bar"><div class="prog-fill" id="mm-progFill" style="width:0%"></div></div>',
      '    <div class="prog-lbl" id="mm-progLbl">0 / ' + CARDS.length + '</div>',
      '  </div>',
      '  <div class="q-card" id="mm-card">',
      '    <canvas id="mm-cv"></canvas>',
      '    <div class="card-label">' + CONFIG.cardLabel + '</div>',
      '    <div class="card-name" id="mm-cardName">—</div>',
      '  </div>',
      '  <div class="mm-wheels-wrap">',
      '    <div class="mm-wheels-title">Pick one milestone per row</div>',
      '    <div class="wheel-row">',
      '      <div class="wheel-lbl" id="mm-wlbl0"></div>',
      '      <div class="wheel-ctrl">',
      '        <button class="wheel-nav" id="mm-u0">◀</button>',
      '        <div class="wheel-window" id="mm-w0"><div class="wheel-text" id="mm-wt0">—</div></div>',
      '        <button class="wheel-nav" id="mm-d0">▶</button>',
      '      </div>',
      '    </div>',
      '    <div class="wheel-row">',
      '      <div class="wheel-lbl" id="mm-wlbl1"></div>',
      '      <div class="wheel-ctrl">',
      '        <button class="wheel-nav" id="mm-u1">◀</button>',
      '        <div class="wheel-window" id="mm-w1"><div class="wheel-text" id="mm-wt1">—</div></div>',
      '        <button class="wheel-nav" id="mm-d1">▶</button>',
      '      </div>',
      '    </div>',
      '    <div class="wheel-row">',
      '      <div class="wheel-lbl" id="mm-wlbl2"></div>',
      '      <div class="wheel-ctrl">',
      '        <button class="wheel-nav" id="mm-u2">◀</button>',
      '        <div class="wheel-window" id="mm-w2"><div class="wheel-text" id="mm-wt2">—</div></div>',
      '        <button class="wheel-nav" id="mm-d2">▶</button>',
      '      </div>',
      '    </div>',
      '  </div>',
      '  <button class="submit-btn" id="mm-submitBtn">' + CONFIG.submitLabel + '</button>',
      '  <button class="next-btn" id="mm-nextBtn">' + CONFIG.nextLabel + '</button>',
      '  <div class="score">Correct: <b id="mm-sc">0</b> &nbsp;/&nbsp; Attempts: <b id="mm-at">0</b></div>',
      '</div>'
    ].join('\n');

    // ── Element refs ──────────────────────────────────────────
    var progFill  = document.getElementById('mm-progFill');
    var progLbl   = document.getElementById('mm-progLbl');
    var cv        = document.getElementById('mm-cv');
    var card      = document.getElementById('mm-card');
    var cardName  = document.getElementById('mm-cardName');
    var submitBtn = document.getElementById('mm-submitBtn');
    var nextBtn   = document.getElementById('mm-nextBtn');
    var scEl      = document.getElementById('mm-sc');
    var atEl      = document.getElementById('mm-at');

    // Populate wheel labels
    for (var li = 0; li < NWHEELS; li++) {
      document.getElementById('mm-wlbl' + li).innerHTML = CONFIG.wheelLabels[li];
    }

    // ── State ─────────────────────────────────────────────────
    var TOTAL = CARDS.length;
    var deck, cardIdx, cur;
    var sel = [], frozen = [], locked = false, done = false, firstTryWrong = false;
    var correctCount = 0, missedCount = 0, totalChecks = 0, missedItems = [];

    // ── Helpers ───────────────────────────────────────────────
    function updateProgress() {
      progFill.style.width = Math.round((cardIdx / TOTAL) * 100) + '%';
      progLbl.textContent  = cardIdx + ' / ' + TOTAL;
    }

    function updateScore() {
      scEl.textContent = correctCount;
      atEl.textContent = totalChecks;
    }

    function renderWheels() {
      for (var i = 0; i < NWHEELS; i++) {
        document.getElementById('mm-wt' + i).textContent = WHEELS[i][sel[i]];
      }
    }

    function clearWheelStates() {
      for (var i = 0; i < NWHEELS; i++) {
        document.getElementById('mm-w' + i).className = 'wheel-window';
        document.getElementById('mm-u' + i).disabled  = false;
        document.getElementById('mm-d' + i).disabled  = false;
        frozen[i] = false;
      }
    }

    function freezeWheel(i) {
      frozen[i] = true;
      document.getElementById('mm-w' + i).className = 'wheel-window ok';
      document.getElementById('mm-u' + i).disabled  = true;
      document.getElementById('mm-d' + i).disabled  = true;
    }

    function cycle(w, dir) {
      if (done || frozen[w]) return;
      sel[w] = (sel[w] + dir + WHEELS[w].length) % WHEELS[w].length;
      document.getElementById('mm-w' + w).className = 'wheel-window';
      renderWheels();
    }

    function submit() {
      if (locked || done) return;
      totalChecks++;
      updateScore();

      var results = [];
      for (var i = 0; i < NWHEELS; i++) results.push(sel[i] === cur.w[i]);
      var allOk = results.every(function(r) { return r; });

      if (allOk) {
        if (!firstTryWrong) correctCount++; else missedCount++;
        updateScore();
        done = true;
        card.classList.add('correct');
        for (var i = 0; i < NWHEELS; i++) freezeWheel(i);
        confetti(cv);
        submitBtn.style.display = 'none';
        nextBtn.style.display   = 'block';
        nextBtn.textContent = (cardIdx + 1 >= TOTAL) ? 'See Results →' : CONFIG.nextLabel;

      } else {
        if (!firstTryWrong) firstTryWrong = true;
        if (missedItems.indexOf(cur.name) === -1) missedItems.push(cur.name);
        locked = true;
        for (var i = 0; i < NWHEELS; i++) {
          if (results[i]) freezeWheel(i);
          else document.getElementById('mm-w' + i).className = 'wheel-window no';
        }
        setTimeout(function() {
          locked = false;
          for (var i = 0; i < NWHEELS; i++) {
            if (!frozen[i]) document.getElementById('mm-w' + i).className = 'wheel-window';
          }
        }, 700);
      }
    }

    function nextCard() {
      stopConfetti(cv);
      cardIdx++;
      updateProgress();
      if (cardIdx >= TOTAL) {
        onDone({
          correct:     correctCount,
          retries:     missedCount,
          attempts:    totalChecks,
          total:       TOTAL,
          missedItems: missedItems.slice(),
          remarks:     CONFIG.remarks
        });
        return;
      }
      cur = deck[cardIdx];
      firstTryWrong = false; done = false;
      for (var i = 0; i < NWHEELS; i++) sel[i] = 0;
      card.classList.remove('correct');
      submitBtn.style.display = 'block';
      nextBtn.style.display   = 'none';
      clearWheelStates();
      cardName.textContent = cur.name;
      renderWheels();
    }

    // ── Event listeners ───────────────────────────────────────
    submitBtn.addEventListener('click', submit);
    nextBtn.addEventListener('click', nextCard);

    for (var i = 0; i < NWHEELS; i++) {
      (function(w) {
        document.getElementById('mm-u' + w).addEventListener('click', function() { cycle(w, -1); });
        document.getElementById('mm-d' + w).addEventListener('click', function() { cycle(w, 1); });
      })(i);
    }

    // ── Start ─────────────────────────────────────────────────
    deck = shuffle(CARDS);
    cardIdx = 0;
    correctCount = 0; missedCount = 0; totalChecks = 0; missedItems = [];
    sel = [0, 0, 0]; frozen = [false, false, false];
    locked = false; done = false; firstTryWrong = false;
    cur = deck[0];
    submitBtn.style.display = 'block';
    nextBtn.style.display   = 'none';
    card.classList.remove('correct');
    cardName.textContent = cur.name;
    clearWheelStates();
    renderWheels();
    updateProgress(); updateScore();
  }
});
