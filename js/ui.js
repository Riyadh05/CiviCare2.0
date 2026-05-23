/**
 * CiviCare — UI Utilities
 * Toast notifications, sidebar, mobile menu, helpers
 */

// ── Toast ─────────────────────────────────────────────────────────────────
(function initToast() {
  let container = document.getElementById('cc-toast-container');
  if (!container) {
    container = document.createElement('div');
    container.id = 'cc-toast-container';
    document.body.appendChild(container);
  }
})();

function showToast(message, type = 'success', duration = 3500) {
  const container = document.getElementById('cc-toast-container');
  const icons = { success: '✅', error: '❌', warning: '⚠️', info: 'ℹ️' };

  const toast = document.createElement('div');
  toast.className = `cc-toast ${type !== 'success' ? type : ''}`;
  toast.innerHTML = `
    <span class="cc-toast-icon">${icons[type] || icons.success}</span>
    <span class="cc-toast-msg">${message}</span>
  `;
  container.appendChild(toast);

  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateX(20px)';
    toast.style.transition = 'all .3s ease';
    setTimeout(() => toast.remove(), 300);
  }, duration);
}

// ── Sidebar (user pages) ──────────────────────────────────────────────────
function initSidebar() {
  const sidebar  = document.querySelector('.cc-sidebar');
  const overlay  = document.querySelector('.cc-overlay');
  const menuBtn  = document.querySelector('[data-menu-toggle]');

  if (!sidebar) return;

  function openSidebar()  {
    sidebar.classList.add('open');
    if (overlay) overlay.classList.add('active');
    document.body.style.overflow = 'hidden';
  }
  function closeSidebar() {
    sidebar.classList.remove('open');
    if (overlay) overlay.classList.remove('active');
    document.body.style.overflow = '';
  }

  if (menuBtn) menuBtn.addEventListener('click', () => {
    sidebar.classList.contains('open') ? closeSidebar() : openSidebar();
  });
  if (overlay) overlay.addEventListener('click', closeSidebar);

  // Active nav link
  const currentPage = window.location.pathname.split('/').pop() || 'index.html';
  document.querySelectorAll('.cc-nav-link').forEach(link => {
    const href = link.getAttribute('href') || '';
    if (href && href.includes(currentPage) && currentPage !== '') {
      link.classList.add('active');
    }
  });
}

// ── Public Sidebar ────────────────────────────────────────────────────────
function togglePublicSidebar() {
  const sidebar = document.getElementById('public-sidebar');
  const overlay = document.getElementById('sidebar-overlay');
  if (!sidebar) return;
  const isOpen = sidebar.classList.toggle('open');
  if (overlay) overlay.classList.toggle('active', isOpen);
  document.body.style.overflow = isOpen ? 'hidden' : '';
}

// ── Auth guard ────────────────────────────────────────────────────────────
function requireLogin(redirectFn) {
  if (!localStorage.getItem('isLoggedIn')) {
    const root = window.location.pathname.includes('/user/') ? '../' : '';
    const doRedirect = typeof redirectFn === 'function'
      ? redirectFn
      : () => window.location.href = root + 'login.html';

    showToast('Silakan login terlebih dahulu.', 'warning');
    setTimeout(doRedirect, 1200);
    return false;
  }
  return true;
}

function checkLoginBeforeReport() {
  if (!localStorage.getItem('isLoggedIn')) {
    const root = window.location.pathname.includes('/user/') ? '../' : '';
    if (confirm('Untuk membuat laporan, Anda harus login terlebih dahulu.\n\nLogin sekarang?')) {
      window.location.href = root + 'login.html';
    }
  } else {
    const root = window.location.pathname.includes('/user/') ? '' : 'user/';
    window.location.href = root + 'buat-laporan.html';
  }
}

function goToDashboard() {
  if (!localStorage.getItem('isLoggedIn')) {
    showToast('Silakan login terlebih dahulu.', 'warning');
    setTimeout(() => window.location.href = 'login.html', 1000);
  } else {
    window.location.href = 'user/index.html';
  }
}

function logout() {
  if (!confirm('Yakin ingin logout?')) return;

  // Coba Supabase logout jika tersedia
  if (window.CC && window.CC.signOut) {
    CC.signOut();
  } else {
    localStorage.clear();
    const root = window.location.pathname.includes('/user/') ? '../' : '';
    window.location.href = root + 'login.html';
  }
}

// ── Set user info from localStorage ──────────────────────────────────────
function loadUserInfo() {
  const nama = localStorage.getItem('nama') || 'User';
  const email = localStorage.getItem('email') || '';
  const initial = nama.charAt(0).toUpperCase();

  document.querySelectorAll('[data-user-name]').forEach(el => el.textContent = nama);
  document.querySelectorAll('[data-user-email]').forEach(el => el.textContent = email);
  document.querySelectorAll('[data-user-initial]').forEach(el => el.textContent = initial);
}

// ── Format date ───────────────────────────────────────────────────────────
function formatDate(isoString) {
  if (!isoString) return '-';
  const d = new Date(isoString);
  return d.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
}

function timeAgo(isoString) {
  if (!isoString) return '';
  const diff = Date.now() - new Date(isoString).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1)   return 'baru saja';
  if (mins < 60)  return `${mins} menit lalu`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24)   return `${hrs} jam lalu`;
  const days = Math.floor(hrs / 24);
  return `${days} hari lalu`;
}

// ── Status badge ──────────────────────────────────────────────────────────
function statusBadge(status) {
  const map = {
    pending: ['cc-badge-pending', '⏳', 'Menunggu'],
    process: ['cc-badge-process', '🔄', 'Diproses'],
    done:    ['cc-badge-done',    '✅', 'Selesai'],
    reject:  ['cc-badge-reject',  '❌', 'Ditolak']
  };
  const [cls, icon, label] = map[status] || map.pending;
  return `<span class="cc-badge ${cls}">${icon} ${label}</span>`;
}

// ── Init on DOM ready ─────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  initSidebar();
  loadUserInfo();

  // Dismiss any public sidebar on overlay click
  const overlay = document.getElementById('sidebar-overlay');
  if (overlay) overlay.addEventListener('click', togglePublicSidebar);
});

// ── Exports ───────────────────────────────────────────────────────────────
window.CC = window.CC || {};
Object.assign(window.CC, {
  showToast,
  initSidebar,
  togglePublicSidebar,
  requireLogin,
  checkLoginBeforeReport,
  goToDashboard,
  logout,
  loadUserInfo,
  formatDate,
  timeAgo,
  statusBadge
});

// backward compat
window.togglePublicSidebar  = togglePublicSidebar;
window.checkLoginBeforeReport = checkLoginBeforeReport;
window.goToDashboard        = goToDashboard;
window.logout               = logout;
window.showToast            = showToast;
