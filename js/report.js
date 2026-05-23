/**
 * CiviCare — Report Module
 * Handles: submit laporan, upload foto ke Supabase Storage, realtime sub
 */

window.CC = window.CC || {};

// ── Upload foto ke Supabase Storage ─────────────────────────────────────────
async function uploadPhoto(file, userId) {
  const ext      = file.name.split('.').pop();
  const filename = `${userId}/${Date.now()}_${Math.random().toString(36).slice(2)}.${ext}`;

  const { data, error } = await CC.sb.storage
    .from('report-photos')
    .upload(filename, file, { cacheControl: '3600', upsert: false });

  if (error) throw error;

  const { data: { publicUrl } } = CC.sb.storage
    .from('report-photos')
    .getPublicUrl(data.path);

  return publicUrl;
}

// ── Submit Laporan ke Database ───────────────────────────────────────────────
async function submitReport({ judul, deskripsi, kategori, lokasi, files, userId }) {
  // 1. Upload semua foto
  let photoUrls = [];
  if (files && files.length > 0) {
    const uploads = files.map(f => uploadPhoto(f, userId));
    photoUrls = await Promise.all(uploads);
  }

  // 2. Insert ke tabel `reports`
  const { data, error } = await CC.sb.from('reports').insert({
    user_id:     userId,
    judul,
    deskripsi,
    kategori,
    lokasi,
    foto_urls:   photoUrls,
    status:      'pending',
    created_at:  new Date().toISOString()
  }).select().single();

  if (error) throw error;
  return data;
}

// ── Ambil laporan milik user ─────────────────────────────────────────────────
async function getUserReports(userId) {
  const { data, error } = await CC.sb.from('reports')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });

  if (error) throw error;
  return data;
}

// ── Ambil semua laporan (admin) ──────────────────────────────────────────────
async function getAllReports() {
  const { data, error } = await CC.sb.from('reports')
    .select('*, profiles(full_name, email)')
    .order('created_at', { ascending: false });

  if (error) throw error;
  return data;
}

// ── Update status (admin) ────────────────────────────────────────────────────
async function updateStatus(reportId, status) {
  const { data, error } = await CC.sb.from('reports')
    .update({ status, updated_at: new Date().toISOString() })
    .eq('id', reportId)
    .select().single();

  if (error) throw error;
  return data;
}

// ── Realtime subscription ────────────────────────────────────────────────────
function subscribeReports(userId, onChange) {
  const channel = CC.sb.channel('reports-changes')
    .on('postgres_changes', {
      event: '*',
      schema: 'public',
      table: 'reports',
      filter: userId ? `user_id=eq.${userId}` : undefined
    }, (payload) => onChange(payload))
    .subscribe();

  return channel; // caller bisa unsubscribe: CC.sb.removeChannel(channel)
}

// ── Stats user ───────────────────────────────────────────────────────────────
async function getUserStats(userId) {
  const { data, error } = await CC.sb.from('reports')
    .select('status')
    .eq('user_id', userId);

  if (error) return { total: 0, pending: 0, process: 0, done: 0 };

  return {
    total:   data.length,
    pending: data.filter(r => r.status === 'pending').length,
    process: data.filter(r => r.status === 'process').length,
    done:    data.filter(r => r.status === 'done').length
  };
}

// ── Export ───────────────────────────────────────────────────────────────────
Object.assign(window.CC, {
  uploadPhoto,
  submitReport,
  getUserReports,
  getAllReports,
  updateStatus,
  subscribeReports,
  getUserStats
});
