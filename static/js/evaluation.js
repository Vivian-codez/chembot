/* ─────────────────────────────────────────────────────────────────
   evaluation.js  –  Star ratings, score tracking, history
───────────────────────────────────────────────────────────────── */

const METRICS = ['accuracy', 'relevance', 'safety', 'clarity', 'depth', 'helpfulness'];
const scores  = {};

// ── Star rating widgets ───────────────────────────────────────────
document.querySelectorAll('.star-rating').forEach(widget => {
  const metric  = widget.dataset.metric;
  const stars   = widget.querySelectorAll('.star-btn');
  const display = document.getElementById(`display_${metric}`);

  function setStars(value) {
    stars.forEach((s, i) => {
      s.classList.toggle('lit', i < value);
    });
    scores[metric] = value;
    if (display) {
      display.textContent = `${value}/5`;
    }
    updateOverviewCards();
  }

  // Hover preview
  stars.forEach((star, i) => {
    star.addEventListener('mouseenter', () => {
      stars.forEach((s, j) => s.classList.toggle('active', j <= i));
    });
    star.addEventListener('mouseleave', () => {
      stars.forEach(s => s.classList.remove('active'));
    });
    star.addEventListener('click', () => setStars(i + 1));
  });
});

// ── Overview score cards ──────────────────────────────────────────
function pct(val) { return val ? `${Math.round((val / 5) * 100)}%` : '0%'; }

function updateOverviewCards() {
  const keyMap = {
    scoreAccuracy:  'accuracy',
    scoreRelevance: 'relevance',
    scoreSafety:    'safety',
  };

  Object.entries(keyMap).forEach(([elId, key]) => {
    const el  = document.getElementById(elId);
    const bar = document.getElementById(elId.replace('score', 'bar'));
    const v   = scores[key];
    if (el)  el.textContent = v ? `${v}/5` : '–';
    if (bar) bar.style.width = pct(v);
  });

  // Overall = average of all scored
  const scored = METRICS.map(m => scores[m]).filter(Boolean);
  const avg    = scored.length ? (scored.reduce((a, b) => a + b, 0) / scored.length).toFixed(1) : null;
  const overallEl  = document.getElementById('scoreOverall');
  const overallBar = document.getElementById('barOverall');
  if (overallEl)  overallEl.textContent = avg ? `${avg}/5` : '–';
  if (overallBar) overallBar.style.width = avg ? `${(avg / 5) * 100}%` : '0%';
}

// ── Form submit ───────────────────────────────────────────────────
document.getElementById('evalForm').addEventListener('submit', e => {
  e.preventDefault();

  const unrated = METRICS.filter(m => !scores[m]);
  if (unrated.length > 0) {
    alert(`Please rate all metrics. Missing: ${unrated.join(', ')}`);
    return;
  }

  const notes    = document.getElementById('evalNotes').value.trim();
  const overall  = (METRICS.map(m => scores[m]).reduce((a, b) => a + b, 0) / METRICS.length).toFixed(1);
  const now      = new Date().toLocaleString();

  const entry = { ...scores, notes, overall, timestamp: now };
  saveHistory(entry);
  renderHistory();
  resetForm();
});

document.getElementById('resetEval').addEventListener('click', resetForm);

function resetForm() {
  METRICS.forEach(m => {
    delete scores[m];
    document.querySelectorAll(`[data-metric="${m}"] .star-btn`).forEach(s => s.classList.remove('lit', 'active'));
    const disp = document.getElementById(`display_${m}`);
    if (disp) disp.textContent = '–';
  });
  document.getElementById('evalNotes').value = '';
  updateOverviewCards();
}

// ── History persistence ───────────────────────────────────────────
function loadHistory() {
  try { return JSON.parse(localStorage.getItem('chembot_eval_history') || '[]'); }
  catch { return []; }
}

function saveHistory(entry) {
  const h = loadHistory();
  h.unshift(entry);
  localStorage.setItem('chembot_eval_history', JSON.stringify(h.slice(0, 20)));
}

function renderHistory() {
  const container = document.getElementById('evalHistory');
  const noMsg     = document.getElementById('noHistoryMsg');
  const history   = loadHistory();

  if (history.length === 0) {
    if (noMsg) noMsg.style.display = '';
    return;
  }
  if (noMsg) noMsg.style.display = 'none';

  // Keep just the entries (remove old ones)
  container.querySelectorAll('.eval-history-entry').forEach(e => e.remove());

  history.forEach(entry => {
    const div = document.createElement('div');
    div.className = 'eval-history-entry';
    const overall = parseFloat(entry.overall);
    const color = overall >= 4 ? 'success' : overall >= 3 ? 'warning' : 'danger';
    div.innerHTML = `
      <div class="d-flex justify-content-between align-items-center">
        <strong>Overall: <span class="text-${color}">${entry.overall}/5</span></strong>
        <small class="text-muted">${entry.timestamp}</small>
      </div>
      <div class="d-flex flex-wrap gap-1 mt-1">
        ${METRICS.map(m => `<span class="badge bg-secondary">${m}: ${entry[m] || '–'}</span>`).join('')}
      </div>
      ${entry.notes ? `<div class="eval-history-meta">"${entry.notes}"</div>` : ''}`;
    container.appendChild(div);
  });
}

// ── Clear history ─────────────────────────────────────────────────
document.getElementById('clearHistory').addEventListener('click', () => {
  localStorage.removeItem('chembot_eval_history');
  document.querySelectorAll('.eval-history-entry').forEach(e => e.remove());
  const noMsg = document.getElementById('noHistoryMsg');
  if (noMsg) noMsg.style.display = '';
});

// ── Init ──────────────────────────────────────────────────────────
renderHistory();
