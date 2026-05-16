// ─── STATE ───────────────────────────────────────────────────────────────────
let state = loadState();
let currentQuiz = null;
let currentQ = 0;
let quizScore = 0;
let quizAnswered = false;
let quizOrder = [];
let streak = 0;

let fcIndex = 0;
let fcFlipped = false;
let fcKnown = 0;
let fcLearning = 0;

// ─── PERSISTENCE ─────────────────────────────────────────────────────────────
function loadState() {
  try {
    const s = localStorage.getItem('ccna_state');
    return s ? JSON.parse(s) : defaultState();
  } catch { return defaultState(); }
}

function defaultState() {
  return {
    xp: 0,
    totalAnswered: 0,
    totalCorrect: 0,
    bestStreak: 0,
    levels: { level1: { best: 0, plays: 0 }, level2: { best: 0, plays: 0 }, level3: { best: 0, plays: 0 }, level4: { best: 0, plays: 0 } }
  };
}

function saveState() {
  localStorage.setItem('ccna_state', JSON.stringify(state));
}

// ─── NAVIGATION ──────────────────────────────────────────────────────────────
function showPage(id) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
  document.getElementById('page-' + id).classList.add('active');
  document.querySelector(`[data-page="${id}"]`)?.classList.add('active');
  if (id === 'home') updateHome();
  if (id === 'progress') updateProgress();
  if (id === 'flashcards') initFlashcards();
}

document.querySelectorAll('.nav-btn').forEach(btn => {
  btn.addEventListener('click', () => showPage(btn.dataset.page));
});

// ─── HOME ─────────────────────────────────────────────────────────────────────
function updateHome() {
  document.getElementById('stat-answered').textContent = state.totalAnswered;
  const acc = state.totalAnswered > 0 ? Math.round(state.totalCorrect / state.totalAnswered * 100) + '%' : '—';
  document.getElementById('stat-accuracy').textContent = acc;
  const lvlKeys = Object.keys(QUIZZES);
  const cleared = lvlKeys.filter(k => state.levels[k]?.best >= 10).length;
  document.getElementById('stat-level').textContent = 'LVL ' + (cleared + 1);
  document.getElementById('stat-streak').textContent = state.bestStreak;
  document.getElementById('header-score').textContent = 'XP: ' + state.xp;
  lvlKeys.forEach(k => {
    const fill = document.getElementById('fill-' + k);
    if (fill && state.levels[k]) {
      const pct = Math.min(100, Math.round(state.levels[k].best / 15 * 100));
      fill.style.width = pct + '%';
    }
  });
}

// ─── QUIZ ─────────────────────────────────────────────────────────────────────
function startQuiz(levelKey) {
  currentQuiz = QUIZZES[levelKey];
  currentQuiz._key = levelKey;
  currentQ = 0;
  quizScore = 0;
  streak = 0;
  quizOrder = shuffle([...Array(currentQuiz.questions.length).keys()]);
  document.getElementById('quiz-level-tag').textContent = currentQuiz.levelTag;
  document.getElementById('quiz-title-text').textContent = currentQuiz.title;
  document.getElementById('quiz-results').style.display = 'none';
  document.getElementById('quiz-card').style.display = 'block';
  document.getElementById('quiz-next').style.display = 'none';
  showPage('quiz');
  renderQuestion();
}

function renderQuestion() {
  if (currentQ >= quizOrder.length) { showResults(); return; }
  const q = currentQuiz.questions[quizOrder[currentQ]];
  quizAnswered = false;
  const total = quizOrder.length;
  document.getElementById('quiz-progress-label').textContent = `Question ${currentQ + 1} of ${total}`;
  document.getElementById('quiz-progress-fill').style.width = Math.round(currentQ / total * 100) + '%';
  document.getElementById('quiz-score-display').textContent = `Score: ${quizScore}`;
  document.getElementById('quiz-streak-display').textContent = streak >= 2 ? `🔥 ${streak}` : '';
  document.getElementById('quiz-q-cat').textContent = '// ' + q.cat;
  document.getElementById('quiz-q-text').textContent = q.q;
  document.getElementById('quiz-feedback').textContent = '';
  document.getElementById('quiz-feedback').className = 'quiz-feedback';
  document.getElementById('quiz-next').style.display = 'none';

  const optsEl = document.getElementById('quiz-opts');
  optsEl.innerHTML = '';
  q.opts.forEach((opt, i) => {
    const btn = document.createElement('button');
    btn.className = 'quiz-opt';
    btn.textContent = opt;
    btn.onclick = () => answerQuestion(i);
    optsEl.appendChild(btn);
  });
}

function answerQuestion(i) {
  if (quizAnswered) return;
  quizAnswered = true;
  const q = currentQuiz.questions[quizOrder[currentQ]];
  const opts = document.querySelectorAll('.quiz-opt');
  opts.forEach(o => o.disabled = true);
  const fb = document.getElementById('quiz-feedback');
  const correct = i === q.ans;

  opts[q.ans].classList.add('correct');
  if (!correct) opts[i].classList.add('wrong');

  if (correct) {
    quizScore++;
    streak++;
    state.totalCorrect++;
    state.xp += 10 + (streak > 2 ? 5 : 0);
    fb.className = 'quiz-feedback fb-correct';
    fb.innerHTML = `<strong>Correct!</strong> ${q.exp}`;
  } else {
    streak = 0;
    fb.className = 'quiz-feedback fb-wrong';
    fb.innerHTML = `<strong>Not quite.</strong> ${q.exp}`;
  }

  state.totalAnswered++;
  if (streak > state.bestStreak) state.bestStreak = streak;
  document.getElementById('quiz-score-display').textContent = `Score: ${quizScore}`;
  document.getElementById('quiz-streak-display').textContent = streak >= 2 ? `🔥 ${streak}` : '';
  document.getElementById('header-score').textContent = 'XP: ' + state.xp;
  document.getElementById('quiz-next').style.display = 'inline-block';
  saveState();
}

function nextQuestion() {
  currentQ++;
  if (currentQ >= quizOrder.length) { showResults(); return; }
  renderQuestion();
}

function showResults() {
  document.getElementById('quiz-card').style.display = 'none';
  document.getElementById('quiz-next').style.display = 'none';
  document.getElementById('quiz-results').style.display = 'flex';
  const total = quizOrder.length;
  const pct = Math.round(quizScore / total * 100);

  if (quizScore > (state.levels[currentQuiz._key]?.best || 0)) {
    state.levels[currentQuiz._key].best = quizScore;
  }
  state.levels[currentQuiz._key].plays = (state.levels[currentQuiz._key].plays || 0) + 1;
  saveState();

  document.getElementById('results-score').textContent = `${quizScore} / ${total}`;
  let grade, msg;
  if (pct === 100) { grade = 'S RANK'; msg = 'Perfect. You know this module cold. Move to the next level.'; }
  else if (pct >= 80) { grade = 'A RANK'; msg = 'Solid performance. Review the ones you missed and you\'re ready to advance.'; }
  else if (pct >= 60) { grade = 'B RANK'; msg = 'Good foundation. Run it again and focus on the weak spots.'; }
  else if (pct >= 40) { grade = 'C RANK'; msg = 'Keep grinding. Review the flashcards for this topic and retry.'; }
  else { grade = 'D RANK'; msg = 'Go hit the flashcards first, then come back. You\'ll get it.'; }
  document.getElementById('results-grade').textContent = grade;
  document.getElementById('results-msg').textContent = msg;
}

function restartQuiz() {
  startQuiz(currentQuiz._key);
}

// ─── FLASHCARDS ───────────────────────────────────────────────────────────────
function initFlashcards() {
  fcIndex = 0;
  fcFlipped = false;
  fcKnown = 0;
  fcLearning = 0;
  renderCard();
}

function renderCard() {
  const card = FLASHCARDS[fcIndex];
  document.getElementById('fc-term').textContent = card.term;
  document.getElementById('fc-def').textContent = card.def;
  document.getElementById('fc-counter').textContent = `${fcIndex + 1} / ${FLASHCARDS.length}`;
  document.getElementById('fc-known').textContent = fcKnown;
  document.getElementById('fc-learning').textContent = fcLearning;
  fcFlipped = false;
  const inner = document.getElementById('fc-inner');
  inner.style.transform = 'rotateY(0deg)';
}

function flipCard() {
  fcFlipped = !fcFlipped;
  document.getElementById('fc-inner').style.transform = fcFlipped ? 'rotateY(180deg)' : 'rotateY(0deg)';
}

function fcNav(dir) {
  fcIndex = (fcIndex + dir + FLASHCARDS.length) % FLASHCARDS.length;
  renderCard();
}

function fcRate(rating) {
  if (rating === 'yes') fcKnown++;
  else fcLearning++;
  fcNav(1);
}

// ─── PROGRESS ─────────────────────────────────────────────────────────────────
function updateProgress() {
  document.getElementById('prog-xp').textContent = state.xp;
  document.getElementById('prog-answered').textContent = state.totalAnswered;
  document.getElementById('prog-correct').textContent = state.totalCorrect;
  document.getElementById('prog-streak').textContent = state.bestStreak;
  const list = document.getElementById('prog-level-list');
  list.innerHTML = '';
  Object.entries(QUIZZES).forEach(([key, quiz]) => {
    const lvl = state.levels[key] || { best: 0, plays: 0 };
    const pct = Math.round(lvl.best / 15 * 100);
    const div = document.createElement('div');
    div.className = 'prog-level-item';
    div.innerHTML = `
      <div class="pli-top">
        <span class="pli-tag">${quiz.levelTag}</span>
        <span class="pli-title">${quiz.title}</span>
        <span class="pli-score">${lvl.best}/15 best · ${lvl.plays} plays</span>
      </div>
      <div class="pli-bar"><div class="pli-fill" style="width:${pct}%"></div></div>
    `;
    list.appendChild(div);
  });
}

function resetProgress() {
  if (confirm('Reset all progress? This cannot be undone.')) {
    state = defaultState();
    saveState();
    updateProgress();
    updateHome();
  }
}

// ─── FOOTER CLOCK ─────────────────────────────────────────────────────────────
function updateClock() {
  const now = new Date();
  document.getElementById('footer-time').textContent =
    now.toLocaleTimeString('en-US', { hour12: false }) + ' CST';
}
setInterval(updateClock, 1000);
updateClock();

// ─── UTILS ────────────────────────────────────────────────────────────────────
function shuffle(arr) { return arr.sort(() => Math.random() - 0.5); }

// ─── INIT ─────────────────────────────────────────────────────────────────────
updateHome();
