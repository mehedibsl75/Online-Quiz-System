const STORAGE = {
  history: "Online Quiz System.history.v1",
  progress: "Online Quiz System.progress.v1",
  prefs: "Online Quiz Systemk.preferences.v1",
  lastQuiz: "Online Quiz System.lastQuiz.v1"
};

const state = {
  data: null,
  route: null,
  selectedCategory: null,
  selectedQuiz: null,
  currentIndex: 0,
  answers: [],
  remaining: 0,
  startedAt: 0,
  timerId: null,
  submitting: false,
  lastResult: null,
  toastTimer: null
};

const main = document.getElementById("main");
const modalRoot = document.getElementById("modalRoot");
const toastRegion = document.getElementById("toastRegion");

const esc = (value) => String(value ?? "").replace(/[&<>"']/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));
const allQuizzes = () => state.data.categories.flatMap(c => c.quizzes.map(q => ({ ...q, categoryId: c.id, categoryName: c.name, categoryCode: c.code })));
const categoryById = id => state.data.categories.find(c => c.id === id);
const quizById = id => allQuizzes().find(q => q.id === id);
const getHash = () => (location.hash.replace(/^#/, "") || "home").split("/");

function safeJSONGet(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    localStorage.removeItem(key);
    return fallback;
  }
}
function safeSet(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); return true; }
  catch { toast("Your browser could not save this data.", "error"); return false; }
}
function historyData() {
  const value = safeJSONGet(STORAGE.history, []);
  return Array.isArray(value) ? value : [];
}
function saveProgress() {
  if (!state.selectedQuiz || state.route !== "quiz") return;
  safeSet(STORAGE.progress, {
    quizId: state.selectedQuiz.id, currentIndex: state.currentIndex, answers: state.answers,
    remaining: state.remaining, startedAt: state.startedAt, savedAt: Date.now()
  });
  safeSet(STORAGE.lastQuiz, state.selectedQuiz.id);
}
function clearProgress() { localStorage.removeItem(STORAGE.progress); }

function toast(message, type = "info") {
  clearTimeout(state.toastTimer);
  const node = document.createElement("div");
  node.className = `toast ${type}`;
  node.textContent = message;
  toastRegion.replaceChildren(node);
  state.toastTimer = setTimeout(() => node.remove(), 3300);
}
function setTitle(title) { document.title = `${title} — Online Quiz System`; }
function navigate(hash) { location.hash = hash; }
function updateNav(active) {
  document.querySelectorAll("[data-nav]").forEach(a => a.classList.toggle("active", a.dataset.nav === active));
}
function renderLoading() {
  main.innerHTML = `<section class="page loading"><div class="skeleton" style="width:220px;margin:0 auto 15px"></div><div class="skeleton" style="width:360px;height:30px;margin:0 auto 15px"></div><p>Loading Online Quiz System…</p></section>`;
}
function formatTime(seconds) {
  const s = Math.max(0, Math.floor(seconds));
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
}
function escapeSelector(id) { return CSS.escape(id); }

async function loadData() {
  renderLoading();
  try {
    const response = await fetch("data/quizzes.json", { cache: "no-store" });
    if (!response.ok) throw new Error("Quiz data could not be loaded.");
    const data = await response.json();
    if (!data.categories?.length || !data.categories.every(c => c.id && c.name && Array.isArray(c.quizzes))) throw new Error("Quiz data is invalid.");
    state.data = data;
  } catch (error) {
    main.innerHTML = `<section class="page"><div class="error-state"><h2>Quiz data unavailable</h2><p>Testbook could not load its question bank. If you opened the file directly, use a local web server such as VS Code Live Server or GitHub Pages.</p><button class="btn btn-primary" id="retryBtn">Try again</button></div></section>`;
    document.getElementById("retryBtn").onclick = loadData;
    return;
  }
  renderRoute();
}

function renderRoute() {
  clearInterval(state.timerId);
  state.timerId = null;
  const [route, param] = getHash();
  state.route = route;
  updateNav(route === "quiz" || route === "instructions" ? "categories" : route);
  if (route === "home") return renderHome();
  if (route === "categories") return renderCategories(param);
  if (route === "instructions") return renderInstructions(param);
  if (route === "quiz") return renderQuiz(param);
  if (route === "results") return renderResults(param);
  if (route === "review") return renderReview(param);
  if (route === "history") return renderHistory();
  navigate("home");
}

function renderHome() {
  setTitle("Online Quiz System");
  const cats = state.data.categories.slice(0, 4);
  const history = historyData();
  main.innerHTML = `<section class="hero">
    <div class="hero-copy">
      <div class="eyebrow">01 · answer &nbsp;·&nbsp; 02 · beat the clock &nbsp;·&nbsp; 03 · get graded</div>
      <h1>Sit the test.<br>Know your score<br>in seconds.</h1>
      <p>Eight subjects, real timers, instant grading. No sign-up, no fluff — your results save right here in this browser.</p>
      <div class="actions"><button class="btn btn-primary" id="startBtn">Start a quiz</button><button class="btn" id="historyBtn">View history</button></div>
    </div>
    <div class="hero-art" aria-hidden="true"><div class="paper">${[0, 1, 2, 3, 4].map((n, i) => `<div class="paper-row"><span>${n + 1}</span><span class="dot ${i % 2 === 0 ? "filled" : ""}"></span><span class="dot"></span><span class="dot"></span><span class="dot"></span></div>`).join("")}</div><div class="score-sticker">92%</div></div>
  </section>
  <section class="section"><div class="section-head"><h2>Pick a subject</h2><a class="link-gold" href="#categories">See all categories →</a></div>
    <div class="card-grid">${cats.map(c => `<a class="card" href="#categories/${esc(c.id)}"><span class="tag">${esc(c.code)}</span><h3>${esc(c.name)}</h3><p>${esc(c.description)}</p><span class="meta">${c.quizzes.length} quiz${c.quizzes.length !== 1 ? "zes" : ""} · ${c.quizzes.reduce((n, q) => n + q.questions.length, 0)} questions</span></a>`).join("")}</div>
  </section>
  <section class="section"><div class="section-head"><h2>How it works</h2><span class="muted small">${history.length ? `${history.length} saved result${history.length !== 1 ? "s" : ""}` : "No results saved yet"}</span></div>
    <div class="instruction-grid"><div class="info-tile"><strong>01</strong><span>Choose a subject and quiz.</span></div><div class="info-tile"><strong>02</strong><span>Answer before the timer ends.</span></div><div class="info-tile"><strong>03</strong><span>Review, learn, and retry.</span></div></div>
  </section>`;
  document.getElementById("startBtn").onclick = () => navigate("categories");
  document.getElementById("historyBtn").onclick = () => navigate("history");
}

function renderCategories(categoryId) {
  setTitle("Choose a Quiz");
  const selected = categoryId ? categoryById(categoryId) : null;
  if (categoryId && !selected) {
    main.innerHTML = `<section class="page"><div class="error-state"><h2>Category not found</h2><p>The requested category does not exist.</p><button class="btn btn-primary" id="backBtn">Browse categories</button></div></section>`;
    document.getElementById("backBtn").onclick = () => navigate("categories");
    return;
  }
  main.innerHTML = `<section class="page">
    <div class="section-head"><div><div class="eyebrow">Choose your subject</div><h1 style="font-size:42px">Categories</h1><p class="muted">Pick a topic, then choose a quiz.</p></div></div>
    <div class="card-grid">${state.data.categories.map(c => `<a class="card" href="#categories/${esc(c.id)}"><span class="tag">${esc(c.code)}</span><h3>${esc(c.name)}</h3><p>${esc(c.description)}</p><span class="meta">${c.quizzes.length} quiz${c.quizzes.length !== 1 ? "zes" : ""}</span></a>`).join("")}</div>
    ${selected ? `<section class="section" style="border-bottom:0"><div class="section-head"><div><h2>${esc(selected.name)} quizzes</h2><span class="muted">${esc(selected.description)}</span></div><a class="link-gold" href="#categories">All categories</a></div><div class="quiz-list">${selected.quizzes.map(q => quizRow(q, selected)).join("")}</div></section>` : ""}
  </section>`;
}
function quizRow(q, c) {
  return `<div class="quiz-row"><div><h3>${esc(q.title)}</h3><p>${esc(q.description)}</p><div class="badges"><span class="badge gold">${q.questions.length} questions</span><span class="badge">${formatTime(q.duration)}</span><span class="badge">${esc(c.name)}</span></div></div><button class="btn btn-primary choose-quiz" data-id="${esc(q.id)}">View quiz →</button></div>`;
}
document.addEventListener("click", e => {
  const btn = e.target.closest(".choose-quiz");
  if (btn) navigate(`instructions/${encodeURIComponent(btn.dataset.id)}`);
});

function renderInstructions(quizId) {
  const q = quizById(decodeURIComponent(quizId || ""));
  if (!q) return renderNotFound("Quiz not found", "That quiz is no longer available.");
  setTitle(q.title);
  const saved = safeJSONGet(STORAGE.progress, null);
  const resumable = saved?.quizId === q.id && Array.isArray(saved.answers) && saved.remaining > 0;
  main.innerHTML = `<section class="page"><div class="instructions">
    <div class="eyebrow">${esc(q.categoryName)} · ${q.questions.length} questions</div>
    <h1>${esc(q.title)}</h1><p class="muted">${esc(q.description)}</p>
    <div class="instruction-grid"><div class="info-tile"><strong>${q.questions.length}</strong><span>Questions</span></div><div class="info-tile"><strong>${formatTime(q.duration)}</strong><span>Time limit</span></div><div class="info-tile"><strong>1 pt</strong><span>Per correct answer</span></div></div>
    <h3>Before you start</h3><ul class="rules"><li>Choose one answer for each multiple-choice question.</li><li>You can move forward and backward and change answers.</li><li>The quiz submits automatically when the timer reaches zero.</li><li>Your score and review are saved to this browser after submission.</li></ul>
    <div class="actions"><button class="btn" id="cancelBtn">Back to quizzes</button><button class="btn btn-primary" id="beginBtn">${resumable ? "Resume quiz" : "Start quiz →"}</button></div>
  </div></section>`;
  document.getElementById("cancelBtn").onclick = () => navigate(`categories/${q.categoryId}`);
  document.getElementById("beginBtn").onclick = () => startQuiz(q, resumable);
}

function startQuiz(q, resume = false) {
  const saved = safeJSONGet(STORAGE.progress, null);
  state.selectedQuiz = q;
  state.currentIndex = resume ? Math.min(saved.currentIndex || 0, q.questions.length - 1) : 0;
  state.answers = resume ? saved.answers.slice(0, q.questions.length).map(x => Number.isInteger(x) ? x : null) : Array(q.questions.length).fill(null);
  state.remaining = resume ? Math.min(saved.remaining, q.duration) : q.duration;
  state.startedAt = resume ? saved.startedAt || Date.now() : Date.now();
  state.submitting = false;
  safeSet(STORAGE.lastQuiz, q.id);
  saveProgress();
  navigate(`quiz/${encodeURIComponent(q.id)}`);
}

function renderQuiz(quizId) {
  const q = quizById(decodeURIComponent(quizId || ""));
  if (!q) return renderNotFound("Quiz not found", "The quiz could not be loaded.");
  if (!state.selectedQuiz || state.selectedQuiz.id !== q.id) {
    const saved = safeJSONGet(STORAGE.progress, null);
    const resume = saved?.quizId === q.id && Array.isArray(saved.answers);
    state.selectedQuiz = q; state.currentIndex = resume ? saved.currentIndex : 0;
    state.answers = resume ? saved.answers : Array(q.questions.length).fill(null);
    state.remaining = resume ? Math.min(saved.remaining, q.duration) : q.duration;
    state.startedAt = resume ? saved.startedAt : Date.now();
  }
  if (state.remaining <= 0) return submitQuiz(true);
  setTitle(q.title);
  const current = q.questions[state.currentIndex];
  const answered = state.answers.filter(a => Number.isInteger(a)).length;
  const percent = ((state.currentIndex + 1) / q.questions.length) * 100;
  main.innerHTML = `<section class="quiz-shell">
    <div class="quiz-top"><div><div class="quiz-title">${esc(q.title)}</div><div class="quiz-count">Question ${state.currentIndex + 1} of ${q.questions.length}</div></div><div id="timer" class="timer" aria-live="polite">◷ ${formatTime(state.remaining)}</div></div>
    <div class="progress" aria-label="Question progress"><span style="width:${percent}%"></span></div>
    <div class="quiz-layout">
      <aside class="question-nav" aria-label="Question navigation">${q.questions.map((_, i) => `<button class="question-jump ${i === state.currentIndex ? "current" : ""} ${Number.isInteger(state.answers[i]) ? "answered" : ""}" data-index="${i}" aria-label="Question ${i + 1}${Number.isInteger(state.answers[i]) ? " answered" : ""}">${i + 1}</button>`).join("")}</aside>
      <article class="question-card">
        <div class="difficulty">${esc(current.difficulty || "Standard")}</div>
        <h2>${esc(current.question)}</h2>
        <div class="options" role="radiogroup" aria-label="Answer options">${current.options.map((opt, i) => `<button class="option ${state.answers[state.currentIndex] === i ? "selected" : ""}" data-option="${i}" role="radio" aria-checked="${state.answers[state.currentIndex] === i}"><span class="option-letter">${String.fromCharCode(65 + i)}</span><span>${esc(opt)}</span></button>`).join("")}</div>
        <div class="question-footer"><button class="btn" id="prevBtn" ${state.currentIndex === 0 ? "disabled" : ""}>← Previous</button><div class="middle">${answered} of ${q.questions.length} answered</div><div class="right"><button class="btn btn-primary" id="nextBtn">${state.currentIndex === q.questions.length - 1 ? "Submit quiz" : "Next →"}</button></div></div>
      </article>
    </div>
  </section>`;
  document.querySelectorAll(".option").forEach(btn => btn.onclick = () => {
    state.answers[state.currentIndex] = Number(btn.dataset.option);
    saveProgress(); renderQuiz(q.id);
  });
  document.querySelectorAll(".question-jump").forEach(btn => btn.onclick = () => {
    state.currentIndex = Number(btn.dataset.index); saveProgress(); renderQuiz(q.id);
  });
  document.getElementById("prevBtn").onclick = () => { if (state.currentIndex > 0) { state.currentIndex--; saveProgress(); renderQuiz(q.id); } };
  document.getElementById("nextBtn").onclick = () => {
    if (state.currentIndex < q.questions.length - 1) { state.currentIndex++; saveProgress(); renderQuiz(q.id); }
    else showSubmitConfirm();
  };
  startTimer(q.id);
  main.focus();
}
function startTimer(quizId) {
  clearInterval(state.timerId);
  const tick = () => {
    state.remaining -= 1;
    const el = document.getElementById("timer");
    if (el) { el.textContent = `◷ ${formatTime(state.remaining)}`; el.classList.toggle("warning", state.remaining <= 30); }
    saveProgress();
    if (state.remaining <= 0) { clearInterval(state.timerId); submitQuiz(true); }
  };
  state.timerId = setInterval(tick, 1000);
}
function showSubmitConfirm() {
  const unanswered = state.answers.filter(a => !Number.isInteger(a)).length;
  openModal("Submit quiz?", unanswered ? `You still have ${unanswered} unanswered question${unanswered === 1 ? "" : "s"}. You can submit now or go back and finish them.` : "All questions are answered. Submit for automatic grading.", [
    { label: "Keep answering", action: closeModal },
    { label: "Submit quiz", primary: true, action: () => { closeModal(); submitQuiz(false); } }
  ]);
}
function submitQuiz(auto = false) {
  if (state.submitting || !state.selectedQuiz) return;
  state.submitting = true;
  clearInterval(state.timerId);
  state.timerId = null;
  const q = state.selectedQuiz;
  const correct = q.questions.reduce((n, item, i) => n + (state.answers[i] === item.answer ? 1 : 0), 0);
  const unanswered = state.answers.filter(a => !Number.isInteger(a)).length;
  const incorrect = q.questions.length - correct - unanswered;
  const percentage = Math.round((correct / q.questions.length) * 100);
  const elapsed = Math.max(1, Math.round((Date.now() - state.startedAt) / 1000));
  const timeTaken = Math.min(q.duration, elapsed);
  const result = {
    id: `r_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    quizId: q.id, quizTitle: q.title, categoryId: q.categoryId, categoryName: q.categoryName,
    answers: [...state.answers], correct, incorrect, unanswered, total: q.questions.length,
    percentage, timeTaken, submittedAt: new Date().toISOString(), autoSubmitted: auto
  };
  const history = historyData();
  history.unshift(result);
  safeSet(STORAGE.history, history.slice(0, 50));
  state.lastResult = result;
  clearProgress();
  navigate(`results/${encodeURIComponent(result.id)}`);
}

function renderResults(resultId) {
  const id = decodeURIComponent(resultId || "");
  const result = state.lastResult?.id === id ? state.lastResult : historyData().find(r => r.id === id);
  if (!result) return renderNotFound("Result not found", "That result is no longer available.");
  setTitle("Your Result");
  const pass = result.percentage >= 60;
  const q = quizById(result.quizId);
  const message = result.percentage >= 90 ? "Outstanding work — you know your stuff." : result.percentage >= 60 ? "Nice work — you cleared the pass mark." : "Not quite a pass — review and try again.";
  const feedback = result.unanswered ? "Try answering every question next time. An educated guess beats leaving a question blank." : result.percentage >= 80 ? "Strong performance. Review the explanations to lock in the details." : "Review the missed explanations, then retake the quiz while the concepts are fresh.";
  main.innerHTML = `<section class="results page">
    <div class="score-ring ${pass ? "pass" : ""}"><div><div class="score">${result.percentage}%</div><span class="grade">${pass ? "PASS" : "REVIEW"}</span></div></div>
    <h1>${message}</h1><div class="result-subtitle">${esc(result.quizTitle)} · ${esc(result.categoryName)}</div>
    <div class="stat-grid"><div class="stat"><strong>${result.correct}</strong><span>Correct</span></div><div class="stat"><strong>${result.incorrect}</strong><span>Incorrect</span></div><div class="stat"><strong>${result.unanswered}</strong><span>Unanswered</span></div><div class="stat"><strong>${formatTime(result.timeTaken)}</strong><span>Time taken</span></div></div>
    <div class="performance"><strong>Performance feedback</strong><p class="muted">${feedback}</p></div>
    <div class="actions" style="justify-content:center"><button class="btn btn-primary" id="reviewBtn">Review answers</button><button class="btn" id="retakeBtn">Retake quiz</button><button class="btn" id="moreBtn">More quizzes</button></div>
  </section>`;
  document.getElementById("reviewBtn").onclick = () => navigate(`review/${encodeURIComponent(result.id)}`);
  document.getElementById("retakeBtn").onclick = () => { if (q) startQuiz(q, false); else navigate("categories"); };
  document.getElementById("moreBtn").onclick = () => navigate("categories");
}

function renderReview(resultId) {
  const id = decodeURIComponent(resultId || "");
  const result = state.lastResult?.id === id ? state.lastResult : historyData().find(r => r.id === id);
  if (!result) return renderNotFound("Review unavailable", "The saved result could not be found.");
  const q = quizById(result.quizId);
  if (!q) return renderNotFound("Quiz unavailable", "The original quiz data is missing.");
  setTitle("Answer Review");
  main.innerHTML = `<section class="page"><div class="center"><div class="eyebrow">Answer review</div><h1 style="font-size:42px">See what you got right.</h1><p class="muted">${esc(result.quizTitle)} · ${result.percentage}% · ${result.correct}/${result.total} correct</p></div>
    <div class="review-list">${q.questions.map((item, i) => {
    const a = result.answers[i]; const status = a === item.answer ? "correct" : Number.isInteger(a) ? "incorrect" : "unanswered";
    const answerText = Number.isInteger(a) ? item.options[a] : "Not answered";
    return `<article class="review-item ${status}"><h3>${i + 1}. ${esc(item.question)}</h3><p class="review-answer"><strong>Your answer:</strong> ${esc(answerText)}</p><p class="review-answer"><strong>Correct answer:</strong> ${esc(item.options[item.answer])}</p><div class="explanation">${esc(item.explanation)}</div></article>`;
  }).join("")}</div>
    <div class="actions" style="justify-content:center;margin-top:28px"><button class="btn" id="resultBack">Back to result</button><button class="btn btn-primary" id="reviewRetake">Retake quiz</button></div>
  </section>`;
  document.getElementById("resultBack").onclick = () => navigate(`results/${encodeURIComponent(result.id)}`);
  document.getElementById("reviewRetake").onclick = () => startQuiz(q, false);
}

function renderHistory() {
  setTitle("Quiz History");
  const history = historyData();
  main.innerHTML = `<section class="page"><div class="history-actions"><div><div class="eyebrow">Saved locally</div><h1 style="font-size:42px">Quiz history</h1><p class="muted">${history.length ? "Your latest results are stored in this browser." : "Complete a quiz and your result will appear here."}</p></div>${history.length ? '<button class="btn btn-danger" id="clearHistory">Clear history</button>' : ""}</div>
    ${history.length ? `<div class="stack">${history.map((r, i) => `<article class="history-card"><div><h3>${esc(r.quizTitle)}</h3><p>${esc(r.categoryName)} · ${new Date(r.submittedAt).toLocaleString()} · ${r.correct}/${r.total} correct</p><div class="badges"><span class="badge gold">${r.percentage}%</span><span class="badge">${formatTime(r.timeTaken)}</span>${r.autoSubmitted ? '<span class="badge">Auto-submitted</span>' : ""}</div></div><div><div class="history-score">${r.percentage}%</div><button class="btn small history-review" data-id="${esc(r.id)}">Review</button></div></article>`).join("")}</div>` : `<div class="empty-state"><h2>No saved quizzes yet</h2><p>Take your first quiz to build a result history.</p><button class="btn btn-primary" id="emptyStart">Choose a quiz</button></div>`}
  </section>`;
  document.getElementById("clearHistory")?.addEventListener("click", () => openModal("Clear quiz history?", "This permanently removes all saved results from this browser. Active quiz progress is not affected.", [
    { label: "Cancel", action: closeModal }, { label: "Clear history", primary: true, action: () => { localStorage.removeItem(STORAGE.history); closeModal(); toast("Quiz history cleared.", "success"); renderHistory(); } }
  ]));
  document.getElementById("emptyStart")?.addEventListener("click", () => navigate("categories"));
  document.querySelectorAll(".history-review").forEach(b => b.onclick = () => navigate(`results/${encodeURIComponent(b.dataset.id)}`));
}

function renderNotFound(title, message) {
  main.innerHTML = `<section class="page"><div class="error-state"><h2>${esc(title)}</h2><p>${esc(message)}</p><button class="btn btn-primary" id="homeBtn">Go home</button></div></section>`;
  document.getElementById("homeBtn").onclick = () => navigate("home");
}

function openModal(title, message, actions) {
  modalRoot.innerHTML = `<div class="modal-backdrop" role="presentation"><div class="modal" role="dialog" aria-modal="true" aria-labelledby="modalTitle"><h2 id="modalTitle">${esc(title)}</h2><p>${esc(message)}</p><div class="modal-actions">${actions.map((a, i) => `<button class="btn ${a.primary ? "btn-primary" : ""}" data-modal-action="${i}">${esc(a.label)}</button>`).join("")}</div></div></div>`;
  const backdrop = modalRoot.querySelector(".modal-backdrop");
  backdrop.addEventListener("click", e => { if (e.target === backdrop) closeModal(); });
  modalRoot.querySelectorAll("[data-modal-action]").forEach((b, i) => b.onclick = actions[i].action);
  modalRoot.querySelector("button")?.focus();
}
function closeModal() { modalRoot.replaceChildren(); }

document.getElementById("notificationBtn").onclick = () => openModal("About Online Quiz System", "A lightweight, framework-free quiz system. Questions are loaded from JSON; results and preferences are kept in LocalStorage.", [{ label: "Close", primary: true, action: closeModal }]);
window.addEventListener("hashchange", () => { closeModal(); if (state.data) renderRoute(); });
window.addEventListener("beforeunload", () => { if (state.route === "quiz" && !state.submitting) saveProgress(); });
document.addEventListener("keydown", e => {
  if (e.key === "Escape" && modalRoot.children.length) closeModal();
});

loadData();
