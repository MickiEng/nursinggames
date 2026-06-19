window.GAMES.push({
  id:    'vaccine-grid',
  title: 'Vaccine Grid',
  desc:  'Age → select all vaccines due at that visit',

  init: function(container, onDone) {

    // ── Content ───────────────────────────────────────────────
    var CONFIG = {
      title:        'Vaccine Grid',
      cardLabel:    'Which vaccines at:',
      correctMsg:   'Correct! ✓',
      wrongMsgRed:  'Red = wrong selection',
      wrongMsgKeep: 'Not quite — keep going',
      submitLabel:  'Submit',
      noteText:     'For training simplicity, this app focuses strictly on core childhood series; Influenza, COVID-19, and Rotavirus are not featured. Correct answers default to the earliest routine well-child visit.',
      remarks: [
        [100, 'Perfect — every age, every vaccine!'],
        [80,  'Really strong - keep it up!'],
        [50,  'Getting there - keep drilling the tricky ones!'],
        [0,   'Keep at it - another round will help!']
      ]
    };

    var VACCINES = ['DTaP', 'Tdap', 'IPV', 'Hib', 'PCV', 'Rotavirus', 'MMR', 'Varicella', 'Hep A', 'Hep B', 'HPV', 'Meningococcal'];

    var SCHEDULE = {
      'Birth':     ['Hep B'],
      '2 months':  ['Hep B', 'DTaP', 'IPV', 'Hib', 'PCV', 'Rotavirus'],
      '4 months':  ['DTaP', 'IPV', 'Hib', 'PCV', 'Rotavirus'],
      '6 months':  ['Hep B', 'DTaP', 'IPV', 'Hib', 'PCV', 'Rotavirus'],
      '12 months': ['MMR', 'Varicella', 'Hep A', 'Hib', 'PCV'],
      '15 months': ['DTaP'],
      '18 months': ['Hep A'],
      '4 years':   ['DTaP', 'IPV', 'MMR', 'Varicella'],
      '11 years':  ['Tdap', 'HPV', 'Meningococcal'],
      '16 years':  ['Meningococcal']
    };

    // ── HTML + game-specific styles ───────────────────────────
    container.innerHTML = [
      '<style>',
      '  .vg-vax-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; width: 100%; }',
      '  .vg-vax-grid .abtn { padding: 10px 6px; font-size: 12.5px; }',
      '  .vg-score-row { display: flex; align-items: center; width: 100%; }',
      '  .vg-score-row .score { flex: 1; text-align: center; }',
      '</style>',
      '<div class="wrap">',
      '  <div class="tinytask-badge">',
      '    <div class="tinytask-pill"><span>NAME</span><span>NAME</span></div>',
      '    <span class="tinytask-name">Vaccine Grid</span>',
      '  </div>',
      '  <div class="progress-wrap">',
      '    <div class="prog-bar"><div class="prog-fill" id="vg-progFill" style="width:0%"></div></div>',
      '    <div class="prog-lbl" id="vg-progLbl">0 / 10</div>',
      '  </div>',
      '  <div class="q-card" id="vg-card">',
      '    <canvas id="vg-cv"></canvas>',
      '    <div class="card-label">' + CONFIG.cardLabel + '</div>',
      '    <div class="card-name" id="vg-ageDisplay">—</div>',
      '    <div class="feedback-msg" id="vg-feedback"></div>',
      '  </div>',
      '  <div class="vg-vax-grid" id="vg-vaxGrid"></div>',
      '  <div class="action-row">',
      '    <button class="ghost-btn" id="vg-clearBtn">Clear</button>',
      '    <button class="submit-btn" id="vg-submitBtn">' + CONFIG.submitLabel + '</button>',
      '  </div>',
      '  <div class="vg-score-row">',
      '    <div class="score">Correct: <b id="vg-sc">0</b> &nbsp;/&nbsp; Attempts: <b id="vg-at">0</b></div>',
      '    <button class="note-toggle" id="vg-noteBtn">Note ▾</button>',
      '  </div>',
      '  <div class="note-panel" id="vg-notePanel">' + CONFIG.noteText + '</div>',
      '</div>'
    ].join('\n');

    // ── Element refs ──────────────────────────────────────────
    var progFill  = document.getElementById('vg-progFill');
    var progLbl   = document.getElementById('vg-progLbl');
    var cv        = document.getElementById('vg-cv');
    var ageDisp   = document.getElementById('vg-ageDisplay');
    var feedback  = document.getElementById('vg-feedback');
    var vaxGrid   = document.getElementById('vg-vaxGrid');
    var clearBtn  = document.getElementById('vg-clearBtn');
    var submitBtn = document.getElementById('vg-submitBtn');
    var scEl      = document.getElementById('vg-sc');
    var atEl      = document.getElementById('vg-at');
    var noteBtn   = document.getElementById('vg-noteBtn');
    var notePanel = document.getElementById('vg-notePanel');

    // ── State ─────────────────────────────────────────────────
    var deck, idx, sc = 0, at = 0, firstTryCorrect = 0;
    var currentWasWrong = false, missedItems = [];
    var advancing = false;

    // ── Build grid (once) ─────────────────────────────────────
    VACCINES.forEach(function(v) {
      var btn = document.createElement('button');
      btn.className   = 'abtn';
      btn.id          = 'vg-vbtn-' + v.replace(/\s/g, '');
      btn.textContent = v;
      btn.addEventListener('click', function() { toggleVax(v, btn); });
      vaxGrid.appendChild(btn);
    });

    function getBtnId(v) { return 'vg-vbtn-' + v.replace(/\s/g, ''); }

    // ── Helpers ───────────────────────────────────────────────
    function updateProgress() {
      progFill.style.width = Math.round((idx / deck.length) * 100) + '%';
      progLbl.textContent  = idx + ' / ' + deck.length;
    }

    function updateScore() {
      scEl.textContent = sc;
      atEl.textContent = at;
    }

    function setFeedback(msg, type) {
      feedback.textContent = msg;
      feedback.className   = 'feedback-msg' + (type ? ' ' + type : '');
    }

    function getByState(state) {
      return VACCINES.filter(function(v) {
        return document.getElementById(getBtnId(v)).classList.contains(state);
      });
    }

    function toggleVax(v, btn) {
      if (advancing) return;
      btn.classList.toggle('selected');
    }

    function clearSelection() {
      VACCINES.forEach(function(v) {
        document.getElementById(getBtnId(v)).className = 'abtn';
      });
      setFeedback('', '');
    }

    function loadQuestion() {
      currentWasWrong = false;
      clearSelection();
      ageDisp.textContent = deck[idx];
      updateProgress();
    }

    function handleSubmit() {
      if (advancing) return;
      var correct  = SCHEDULE[deck[idx]];
      var selected = getByState('selected');

      if (selected.length === 0) return;

      var selSet = selected.slice().sort().join(',');
      var corSet = correct.slice().sort().join(',');

      at++;

      if (selSet === corSet) {
        if (!currentWasWrong) { firstTryCorrect++; sc++; }
        updateScore();

        VACCINES.forEach(function(v) {
          document.getElementById(getBtnId(v)).className =
            correct.indexOf(v) > -1 ? 'abtn confirmed' : 'abtn';
        });
        setFeedback(CONFIG.correctMsg, 'ok');
        confetti(cv);
        advancing = true;
        setTimeout(function() {
          advancing = false;
          stopConfetti(cv);
          idx++;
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
        currentWasWrong = true;
        if (missedItems.indexOf(deck[idx]) === -1) missedItems.push(deck[idx]);
        updateScore();

        var wrong = selected.filter(function(v) { return correct.indexOf(v) < 0; });
        var right  = selected.filter(function(v) { return correct.indexOf(v) > -1; });

        wrong.forEach(function(v) {
          document.getElementById(getBtnId(v)).className = 'abtn wrong-hl';
        });
        right.forEach(function(v) {
          document.getElementById(getBtnId(v)).className = 'abtn confirmed';
        });

        advancing = true;
        setTimeout(function() {
          advancing = false;
          clearSelection();
        }, 700);
      }
    }

    // ── Event listeners ───────────────────────────────────────
    clearBtn.addEventListener('click', clearSelection);
    submitBtn.addEventListener('click', handleSubmit);
    noteBtn.addEventListener('click', function() {
      var open = notePanel.classList.toggle('open');
      noteBtn.textContent = open ? 'Note ▴' : 'Note ▾';
    });

    // ── Start ─────────────────────────────────────────────────
    deck = shuffle(Object.keys(SCHEDULE));
    idx = 0; sc = 0; at = 0; firstTryCorrect = 0;
    currentWasWrong = false; missedItems = []; advancing = false;
    updateScore();
    loadQuestion();
  }
});
