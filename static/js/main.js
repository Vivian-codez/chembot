/* ─────────────────────────────────────────────────────────────────
   main.js  –  Sidebar toggle, theme switch, WatsonX status polling
───────────────────────────────────────────────────────────────── */

document.addEventListener('DOMContentLoaded', () => {

  // ── Theme ────────────────────────────────────────────────────────
  const html       = document.documentElement;
  const themeToggle = document.getElementById('themeToggle');
  const themeIcon   = document.getElementById('themeIcon');

  function applyTheme(theme) {
    html.setAttribute('data-bs-theme', theme);
    if (themeIcon) {
      themeIcon.className = theme === 'dark' ? 'bi bi-sun' : 'bi bi-moon-stars';
    }
    localStorage.setItem('chembot_theme', theme);
  }

  const savedTheme = localStorage.getItem('chembot_theme') || 'dark';
  applyTheme(savedTheme);

  if (themeToggle) {
    themeToggle.addEventListener('click', () => {
      const current = html.getAttribute('data-bs-theme');
      applyTheme(current === 'dark' ? 'light' : 'dark');
    });
  }

  // ── Sidebar toggle ───────────────────────────────────────────────
  const sidebar  = document.getElementById('sidebar');
  const overlay  = document.getElementById('sidebarOverlay');
  const toggle   = document.getElementById('sidebarToggle');
  const wrapper  = document.getElementById('mainWrapper');

  function isMobile() { return window.innerWidth <= 768; }

  function openSidebar() {
    if (sidebar)  sidebar.classList.add('open');
    if (overlay)  overlay.classList.add('show');
  }

  function closeSidebar() {
    if (sidebar)  sidebar.classList.remove('open');
    if (overlay)  overlay.classList.remove('show');
  }

  function toggleSidebar() {
    if (isMobile()) {
      sidebar.classList.contains('open') ? closeSidebar() : openSidebar();
    } else {
      // Desktop: collapse/expand
      const collapsed = sidebar.style.transform === 'translateX(-100%)';
      sidebar.style.transform = collapsed ? '' : 'translateX(-100%)';
      if (wrapper) wrapper.style.marginLeft = collapsed ? 'var(--sidebar-w)' : '0';
    }
  }

  if (toggle)  toggle.addEventListener('click', toggleSidebar);
  if (overlay) overlay.addEventListener('click', closeSidebar);

  window.addEventListener('resize', () => {
    if (!isMobile()) closeSidebar();
  });

  // ── WatsonX status (topbar dot) ──────────────────────────────────
  const statusDot   = document.querySelector('.status-dot');
  const statusLabel = document.querySelector('.status-label');

  function updateStatus() {
    fetch('/api/status')
      .then(r => r.json())
      .then(d => {
        if (!statusDot) return;
        if (d.configured) {
          statusDot.className   = 'status-dot connected';
          if (statusLabel) statusLabel.textContent = 'WatsonX Ready';
        } else {
          statusDot.className   = 'status-dot demo';
          if (statusLabel) statusLabel.textContent = 'Demo Mode';
        }
      })
      .catch(() => {
        if (statusDot) statusDot.className = 'status-dot error';
        if (statusLabel) statusLabel.textContent = 'Offline';
      });
  }

  updateStatus();
  setInterval(updateStatus, 30_000);

});
