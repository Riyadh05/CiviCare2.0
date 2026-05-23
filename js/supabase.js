/**
 * CiviCare — Supabase Client & Auth
 * Ganti SUPABASE_URL dan SUPABASE_ANON_KEY dengan kredensial project kamu.
 * Buat project gratis di https://supabase.com
 */

// ── Konfigurasi (ganti dengan milik kamu) ──────────────────────────────────
const SUPABASE_URL  = 'https://mvnrcfaiutfjyufwdobv.supabase.co/rest/v1/';
const SUPABASE_KEY  = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im12bnJjZmFpdXRmanl1Zndkb2J2Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzk1Mzg0MDksImV4cCI6MjA5NTExNDQwOX0.nNPDXQn2Ecy3ziqivWLEVfniZsLWzSWpFm-OlM3JppM';

// ── Init Client ────────────────────────────────────────────────────────────
const { createClient } = supabase;
const sb = createClient(SUPABASE_URL, SUPABASE_KEY);

// ── Auth Helpers ───────────────────────────────────────────────────────────

/** Daftar akun baru */
async function signUp(email, password, fullName) {
  const { data, error } = await sb.auth.signUp({
    email,
    password,
    options: { data: { full_name: fullName } }
  });
  if (error) throw error;

  // Tambah ke tabel `profiles`
  if (data.user) {
    await sb.from('profiles').upsert({
      id:        data.user.id,
      full_name: fullName,
      email,
      role:      'user'
    });
  }
  return data;
}

/** Login */
async function signIn(email, password) {
  const { data, error } = await sb.auth.signInWithPassword({ email, password });
  if (error) throw error;
  return data;
}

/** Logout */
async function signOut() {
  await sb.auth.signOut();
  localStorage.removeItem('isLoggedIn');
  localStorage.removeItem('role');
  localStorage.removeItem('nama');
  localStorage.removeItem('userId');
  window.location.href = determineRoot() + 'login.html';
}

/** Dapatkan sesi aktif */
async function getSession() {
  const { data } = await sb.auth.getSession();
  return data.session;
}

/** Dapatkan user aktif */
async function getCurrentUser() {
  const { data } = await sb.auth.getUser();
  return data.user;
}

/**
 * Sinkronisasi auth state ke localStorage (backward-compat dengan kode lama)
 */
sb.auth.onAuthStateChange(async (event, session) => {
  if (session) {
    const user = session.user;
    const meta = user.user_metadata || {};

    // Ambil role dari tabel profiles
    const { data: profile } = await sb.from('profiles')
      .select('role, full_name')
      .eq('id', user.id)
      .single();

    const role = profile?.role || 'user';
    const nama = profile?.full_name || meta.full_name || user.email;

    localStorage.setItem('isLoggedIn', 'true');
    localStorage.setItem('role',       role);
    localStorage.setItem('nama',       nama);
    localStorage.setItem('userId',     user.id);
    localStorage.setItem('email',      user.email);
  } else {
    localStorage.removeItem('isLoggedIn');
    localStorage.removeItem('role');
    localStorage.removeItem('nama');
    localStorage.removeItem('userId');
    localStorage.removeItem('email');
  }
});

/** Helper: tentukan root path (/ atau ../) */
function determineRoot() {
  const path = window.location.pathname;
  if (path.includes('/user/') || path.includes('/admin/')) return '../';
  return '';
}

// ── Export global ──────────────────────────────────────────────────────────
window.CC = window.CC || {};
window.CC.sb      = sb;
window.CC.signUp  = signUp;
window.CC.signIn  = signIn;
window.CC.signOut = signOut;
window.CC.getSession     = getSession;
window.CC.getCurrentUser = getCurrentUser;
