/* Penyimpanan data prototype Sistem Informasi Manajemen Gudang dan Distribusi Barang*/

/* ----------------------------------------------------------
   SINKRONISASI ANTAR PERANGKAT (opsional)
   Isi dengan URL Firebase Realtime Database agar data admin
   dan petugas tersinkron di semua browser/perangkat, contoh:
     'https://nama-project-default-rtdb.asia-southeast1.firebasedatabase.app'
   Kosongkan ('') untuk mode lokal: data hanya ada di browser ini.
   Langkah lengkap ada di README.md (bagian "Sinkronisasi Data").
   ---------------------------------------------------------- */
const WMS_REMOTE_URL = '';

const COLLECTIONS = ['supplier', 'barang', 'masuk', 'keluar', 'distribusi', 'users'];

const DB = {
  prefix: 'wms_',
  remote: String(WMS_REMOTE_URL || '').trim().replace(/\/+$/, ''),
  online: false,  
  _inflight: 0, 
  _lastSave: 0, 
  _timer: null,

  seedData() {
    return {
      supplier: [
        { id: 1, kode: 'SUP-001', nama: 'PT Sumber Makmur', kontak: 'Budi Santoso', telepon: '081234567801', alamat: 'Jl. Raya Bekasi KM 21, Bekasi' },
        { id: 2, kode: 'SUP-002', nama: 'CV Karya Mandiri', kontak: 'Siti Rahayu', telepon: '081234567802', alamat: 'Jl. Industri No. 8, Cikarang' },
        { id: 3, kode: 'SUP-003', nama: 'PT Nusantara Pack', kontak: 'Andi Wijaya', telepon: '081234567803', alamat: 'Kawasan MM2100, Cibitung' },
        { id: 4, kode: 'SUP-004', nama: 'UD Berkah Jaya', kontak: 'Dewi Lestari', telepon: '081234567804', alamat: 'Jl. Pahlawan No. 15, Depok' },
        { id: 5, kode: 'SUP-005', nama: 'PT Global Logistik', kontak: 'Rudi Hartono', telepon: '081234567805', alamat: 'Jl. Gatot Subroto, Jakarta Selatan' }
      ],
      barang: [
        { id: 1, kode: 'BRG-001', nama: 'Beras Premium 5 kg', kategori: 'Sembako', satuan: 'Karung', stok: 240, stokMin: 50, harga: 68000, supplierId: 1 },
        { id: 2, kode: 'BRG-002', nama: 'Minyak Goreng 2 L', kategori: 'Sembako', satuan: 'Botol', stok: 36, stokMin: 60, harga: 38000, supplierId: 1 },
        { id: 3, kode: 'BRG-003', nama: 'Gula Pasir 1 kg', kategori: 'Sembako', satuan: 'Pak', stok: 180, stokMin: 40, harga: 17500, supplierId: 2 }
      ],
      masuk: [
        { id: 1, tanggal: '2026-07-08', barangId: 1, supplierId: 1, jumlah: 120, catatan: 'Pengadaan rutin Juli' },
        { id: 4, tanggal: '2026-09-22', barangId: 3, supplierId: 2, jumlah: 100, catatan: 'Pengadaan gula' },
        { id: 7, tanggal: '2026-11-14', barangId: 1, supplierId: 1, jumlah: 140, catatan: 'Pengadaan rutin November' }
      ],
      keluar: [
        { id: 1, tanggal: '2026-07-20', barangId: 1, jumlah: 80, tujuan: 'Toko Sejahtera', catatan: '' },
        { id: 4, tanggal: '2026-10-05', barangId: 3, jumlah: 60, tujuan: 'Toko Maju Jaya', catatan: '' },
        { id: 6, tanggal: '2026-11-18', barangId: 2, jumlah: 90, tujuan: 'Toko Sejahtera', catatan: '' },
        { id: 7, tanggal: '2026-11-27', barangId: 1, jumlah: 100, tujuan: 'Koperasi Warga', catatan: '' }
      ],
      distribusi: [
        { id: 1, no: 'DST-2026-001', tanggal: '2026-10-05', tujuan: 'Toko Maju Jaya', alamat: 'Jl. Merdeka No. 12, Bekasi', barangId: 3, jumlah: 60, kurir: 'Agus Salim', status: 'Diterima' },
        { id: 3, no: 'DST-2026-003', tanggal: '2026-11-18', tujuan: 'Toko Sejahtera', alamat: 'Jl. Ahmad Yani No. 45, Bekasi', barangId: 2, jumlah: 90, kurir: 'Agus Salim', status: 'Diterima' },
        { id: 4, no: 'DST-2026-004', tanggal: '2026-11-27', tujuan: 'Koperasi Warga', alamat: 'Perumahan Griya Asri Blok C, Cibitung', barangId: 1, jumlah: 100, kurir: 'Rizky Fadillah', status: 'Dikirim' }
      ]
    };
  },

  /* Akun awal. Disimpan terpisah dari seedData() agar tombol
     "Reset Data" tidak menghapus user yang dibuat Admin. */
  defaultUsers() {
    return [
      { id: 1, username: 'admin', password: 'admin123', nama: 'Administrator', role: 'Admin' },
      { id: 2, username: 'gudang', password: 'gudang123', nama: 'Petugas Gudang', role: 'Petugas' }
    ];
  },

  init() {
    const state = this.remote ? this.pull() : 'local';   // 'ok' | 'empty' | 'error' | 'local'
    if (state === 'ok') return;                          // data lokal sudah diganti data bersama
    this.initUsers();
    if (!localStorage.getItem(this.prefix + 'seeded')) this.reset();
    if (state === 'empty') this.pushAll();               // server masih kosong: isi dengan data awal
  },

  initUsers() {
    if (localStorage.getItem(this.prefix + 'users') === null) this.save('users', this.defaultUsers());
  },

  reset() {
    const seed = this.seedData();
    Object.keys(seed).forEach(k => this.save(k, seed[k]));
    localStorage.setItem(this.prefix + 'seeded', '1');
  },

  all(name) {
    try { return JSON.parse(localStorage.getItem(this.prefix + name) || '[]'); }
    catch (e) { return []; }
  },

  save(name, list) {
    localStorage.setItem(this.prefix + name, JSON.stringify(list));
    if (this.remote && COLLECTIONS.includes(name)) this._send('/wms/' + name, list);
  },

  /* ---------- Sinkronisasi (Firebase Realtime Database lewat REST) ---------- */
  _raw(name) {         // baca localStorage langsung (tidak lewat DB.all yang bisa di-override halaman)
    try { return JSON.parse(localStorage.getItem(this.prefix + name) || '[]'); }
    catch (e) { return []; }
  },

  _toList(v) {         // server menyimpan array sebagai objek; koleksi kosong = null
    if (!v) return [];
    return (Array.isArray(v) ? v : Object.values(v)).filter(Boolean);
  },

  _canon(v) {          // samakan urutan key (server mengurutkan key secara alfabet)
    if (Array.isArray(v)) return v.map(x => this._canon(x));
    if (v && typeof v === 'object') return Object.keys(v).sort().reduce((o, k) => (o[k] = this._canon(v[k]), o), {});
    return v;
  },

  _changed(data) {     // apakah data di server berbeda dengan data lokal?
    return COLLECTIONS.some(k => JSON.stringify(this._canon(this._toList(data[k]))) !== JSON.stringify(this._canon(this._raw(k))));
  },

  /* Ambil data dari server saat halaman dibuka (sengaja sinkron agar halaman
     langsung membaca data terbaru). Jika gagal, aplikasi memakai data lokal. */
  pull() {
    try {
      const x = new XMLHttpRequest();
      x.open('GET', this.remote + '/wms.json', false);
      x.send();
      if (x.status !== 200) throw new Error('HTTP ' + x.status);
      const data = JSON.parse(x.responseText);
      this.online = true;
      if (!data || !data.seeded) return 'empty';
      COLLECTIONS.forEach(k => localStorage.setItem(this.prefix + k, JSON.stringify(this._toList(data[k]))));
      localStorage.setItem(this.prefix + 'seeded', '1');
      if (!this._raw('users').length) this.save('users', this.defaultUsers());
      return 'ok';
    } catch (e) {
      this.online = false;
      console.warn('Sinkronisasi gagal, memakai data lokal:', e);
      return 'error';
    }
  },

  pushAll() {
    const body = { seeded: true };
    COLLECTIONS.forEach(k => { body[k] = this._raw(k); });
    this._send('/wms', body);
  },

  _send(path, body) {
    const json = JSON.stringify(body);
    this._lastSave = Date.now();
    this._inflight++;
    const done = () => { this._inflight--; };
    try {
      fetch(this.remote + path + '.json', { method: 'PUT', body: json, keepalive: json.length < 60000 })
        .then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); this.online = true; })
        .catch(e => { this.online = false; console.warn('Gagal mengirim ke server:', e); })
        .then(done);
    } catch (e) { done(); }
  },

  /* Cek server berkala; jika ada perubahan dari perangkat lain, muat ulang halaman
     (kecuali ada perubahan lokal yang belum terkirim atau form sedang terbuka). */
  startAutoRefresh(ms) {
    if (!this.remote || this._timer) return;
    this._timer = setInterval(() => {
      if (document.hidden || this._inflight > 0) return;
      const t0 = Date.now();
      fetch(this.remote + '/wms.json', { cache: 'no-store' })
        .then(r => r.json())
        .then(data => {
          this.online = true;
          if (!data || !data.seeded) return;
          if (this._inflight > 0 || this._lastSave >= t0) return;
          if (!this._changed(data)) return;
          if (document.querySelector('.modal.show')) return;
          location.reload();
        })
        .catch(() => { this.online = false; });
    }, ms || 10000);
  },

  find(name, id) {
    return this.all(name).find(r => r.id === Number(id));
  },

  nextId(name) {
    return this.all(name).reduce((m, r) => Math.max(m, r.id), 0) + 1;
  },

  /* Ubah stok barang (delta bisa negatif) */
  adjustStock(barangId, delta) {
    const list = this.all('barang');
    const b = list.find(r => r.id === Number(barangId));
    if (!b) return;
    b.stok = Math.max(0, Number(b.stok) + Number(delta));
    this.save('barang', list);
  }
};

DB.init();
