/* ─────────────────────────────────────────────────────────────────
   chat.js  –  Chat UI logic (send, receive, markdown render)
───────────────────────────────────────────────────────────────── */

// ── Minimal markdown renderer ─────────────────────────────────────
function renderMarkdown(text) {
  return text
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    // Code blocks
    .replace(/```([\s\S]*?)```/g, '<pre><code>$1</code></pre>')
    // Inline code
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    // Bold
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    // Italic
    .replace(/\*(.+?)\*/g, '<em>$1</em>')
    // Numbered list
    .replace(/^\d+\.\s+(.+)$/gm, '<li>$1</li>')
    .replace(/(<li>[\s\S]*?<\/li>)/g, '<ol>$1</ol>')
    // Bullet list
    .replace(/^[-*]\s+(.+)$/gm, '<li>$1</li>')
    // Paragraphs (double newline)
    .replace(/\n\n/g, '</p><p>')
    // Single newline
    .replace(/\n/g, '<br>')
    .replace(/^/, '<p>').replace(/$/, '</p>');
}

// ── DOM refs ──────────────────────────────────────────────────────
const chatMessages    = document.getElementById('chatMessages');
const chatForm        = document.getElementById('chatForm');
const userInput       = document.getElementById('userInput');
const sendBtn         = document.getElementById('sendBtn');
const typingIndicator = document.getElementById('typingIndicator');
const clearChatBtn    = document.getElementById('clearChatBtn');
const charCount       = document.getElementById('charCount');

// ── Helpers ───────────────────────────────────────────────────────
function scrollToBottom() {
  chatMessages.scrollTop = chatMessages.scrollHeight;
}

function nowTime() {
  return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function appendMessage(role, text) {
  const wrap = document.createElement('div');
  wrap.className = `message ${role === 'user' ? 'user-message' : 'bot-message'} fade-in-up`;

  const avatar  = role === 'user' ? '👤' : '⚗️';
  const content = role === 'user'
    ? `<p class="mb-0">${text.replace(/</g,'&lt;').replace(/>/g,'&gt;')}</p>`
    : renderMarkdown(text);

  wrap.innerHTML = `
    <div class="message-avatar">${avatar}</div>
    <div class="message-bubble">
      ${content}
      <div class="message-time">${nowTime()}</div>
    </div>`;

  chatMessages.appendChild(wrap);
  scrollToBottom();
}

function setLoading(state) {
  sendBtn.disabled     = state;
  userInput.disabled   = state;
  typingIndicator.classList.toggle('d-none', !state);
  if (state) scrollToBottom();
}

// ── Auto-resize textarea ──────────────────────────────────────────
userInput.addEventListener('input', () => {
  userInput.style.height = 'auto';
  userInput.style.height = Math.min(userInput.scrollHeight, 140) + 'px';
  charCount.textContent  = `${userInput.value.length} / 2000`;
});

// ── Send message ──────────────────────────────────────────────────
async function sendMessage() {
  const message = userInput.value.trim();
  if (!message) return;

  appendMessage('user', message);
  userInput.value = '';
  userInput.style.height = 'auto';
  charCount.textContent  = '0 / 2000';
  setLoading(true);

  // Track message count
  const cnt = parseInt(localStorage.getItem('chembot_msg_count') || '0') + 1;
  localStorage.setItem('chembot_msg_count', cnt);

  try {
    const resp = await fetch('/api/chat', {
      method:  'POST',
      headers: { 'Content-Type': 'application/json' },
      body:    JSON.stringify({ message }),
    });
    const data = await resp.json();
    setLoading(false);

    if (data.reply) {
      appendMessage('bot', data.reply);
    } else {
      appendMessage('bot', '❌ Error: ' + (data.error || 'Unknown error'));
    }
  } catch (err) {
    setLoading(false);
    appendMessage('bot', '❌ Network error. Please check the server is running.');
  }
}

chatForm.addEventListener('submit', e => {
  e.preventDefault();
  sendMessage();
});

// Enter = send, Shift+Enter = new line
userInput.addEventListener('keydown', e => {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault();
    sendMessage();
  }
});

// ── Clear chat ────────────────────────────────────────────────────
clearChatBtn.addEventListener('click', async () => {
  await fetch('/api/chat/clear', { method: 'POST' });
  chatMessages.innerHTML = '';
  appendMessage('bot', '🧹 Conversation cleared! How can I help you with chemistry?');
});

// ── Suggestion chips ──────────────────────────────────────────────
document.querySelectorAll('.suggestion-chip').forEach(chip => {
  chip.addEventListener('click', () => {
    const msg = chip.dataset.msg;
    userInput.value = msg;
    userInput.dispatchEvent(new Event('input'));
    bootstrap.Modal.getInstance(document.getElementById('suggestionsModal'))?.hide();
    sendMessage();
  });
});

// ── Pre-fill from experiments page ───────────────────────────────
const prefill = localStorage.getItem('chembot_prefill');
if (prefill) {
  localStorage.removeItem('chembot_prefill');
  userInput.value = prefill;
  userInput.dispatchEvent(new Event('input'));
  // Small delay so the page renders first
  setTimeout(sendMessage, 400);
}

// ── Initial focus ─────────────────────────────────────────────────
userInput.focus();
