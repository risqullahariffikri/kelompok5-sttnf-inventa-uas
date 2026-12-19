/* admin.js  -  Layout, autentikasi, dan mesin CRUD (AdminLTE) */

/* ---------- Helper ---------- */
const U = {
  esc(s) {
    return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  },
  rp(n) { return 'Rp ' + Number(n || 0).toLocaleString('id-ID'); },
  num(n) { return Number(n || 0).toLocaleString('id-ID'); },
  tgl(s) {
    if (!s) return '-';
    const d = new Date(s + 'T00:00:00');
    return d.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' });
  },
  today() {
    const d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  },
  barangNama(id) { const b = DB.find('barang', id); return b ? b.nama : '(dihapus)'; },
  supplierNama(id) { const s = DB.find('supplier', id); return s ? s.nama : '(dihapus)'; }
};

/* ---------- Autentikasi (prototype) ---------- */
/* Hak akses per role (kunci = key menu/halaman).
   Admin   : semua halaman, termasuk Master Data, Laporan, dan Kelola User.
   Petugas : hanya Dashboard dan menu Transaksi. */
const ACCESS = {
  Admin: ['dashboard', 'barang', 'supplier', 'masuk', 'keluar', 'distribusi', 'riwayat', 'user'],
  Petugas: ['dashboard', 'masuk', 'keluar', 'distribusi']
};

const Auth = {
  user() { try { return JSON.parse(sessionStorage.getItem('wms_user')); } catch (e) { return null; } },
  /* Sesi dicocokkan dengan daftar user terbaru: user yang sudah dihapus
     otomatis keluar, dan perubahan role langsung berlaku. */
  require() {
    const s = this.user();
    const fresh = s && DB.all('users').find(u => u.username === s.username);
    if (!fresh) {
      sessionStorage.removeItem('wms_user');
      window.location.replace('../login.html');
      return false;
    }
    sessionStorage.setItem('wms_user', JSON.stringify({ username: fresh.username, nama: fresh.nama, role: fresh.role }));
    return true;
  },
  can(key) {
    const u = this.user();
    return !!u && (ACCESS[u.role] || []).includes(key);
  },
  isAdmin() { const u = this.user(); return !!u && u.role === 'Admin'; },
  logout() {
    sessionStorage.removeItem('wms_user');
    window.location.href = '../login.html';
  }
};

/* ---------- Layout AdminLTE ---------- */
const MENU = [
  { key: 'dashboard', label: 'Dashboard', icon: 'fa-tachometer-alt', href: 'dashboard.html' },
  { header: 'Master Data' },
  { key: 'barang', label: 'Data Barang', icon: 'fa-boxes', href: 'barang.html' },
  { key: 'supplier', label: 'Data Supplier', icon: 'fa-industry', href: 'supplier.html' },
  { header: 'Transaksi' },
  { key: 'masuk', label: 'Barang Masuk', icon: 'fa-dolly', href: 'barang-masuk.html' },
  { key: 'keluar', label: 'Barang Keluar', icon: 'fa-dolly-flatbed', href: 'barang-keluar.html' },
  { key: 'distribusi', label: 'Distribusi Barang', icon: 'fa-truck', href: 'distribusi.html' },
  { header: 'Laporan' },
  { key: 'riwayat', label: 'Riwayat Distribusi', icon: 'fa-history', href: 'riwayat.html' },
  { header: 'Pengguna' },
  { key: 'user', label: 'Kelola User', icon: 'fa-users-cog', href: 'user.html' }
];

const Layout = {
  denied: false,   // true jika halaman ditolak (belum login / tanpa hak akses)

  render(active, title) {
    if (!Auth.require()) { this.denied = true; return; }
    const user = Auth.user();

    /* penjagaan akses: role tanpa izin dialihkan ke dashboard */
    if (!Auth.can(active)) {
      this.denied = true;
      sessionStorage.setItem('wms_flash', 'Akses ditolak: role Anda tidak memiliki izin untuk membuka halaman tersebut.');
      document.body.style.display = 'none';
      window.location.replace('dashboard.html');
      return;
    }
    document.title = title + ' | inventa';

    document.getElementById('topnav').innerHTML = `
      <ul class="navbar-nav">
        <li class="nav-item"><a class="nav-link" data-widget="pushmenu" href="#" role="button"><i class="fas fa-bars"></i></a></li>
      </ul>
      <ul class="navbar-nav ml-auto">
        ${DB.remote ? `<li class="nav-item d-none d-sm-block"><span class="nav-link">${DB.online
          ? '<span class="badge badge-success" title="Terhubung ke database bersama"><i class="fas fa-cloud mr-1"></i>Tersinkron</span>'
          : '<span class="badge badge-warning" title="Server tidak dapat dihubungi; memakai data di browser ini"><i class="fas fa-exclamation-triangle mr-1"></i>Offline (data lokal)</span>'}</span></li>` : ''}
        <li class="nav-item d-none d-md-block"><span class="nav-link text-muted"><i class="far fa-user-circle mr-1"></i>${U.esc(user.nama)} (${U.esc(user.role)})</span></li>
        <li class="nav-item"><a class="nav-link" href="#" id="btnLogout"><i class="fas fa-sign-out-alt mr-1"></i>Keluar</a></li>
      </ul>`;
    document.getElementById('btnLogout').addEventListener('click', e => { e.preventDefault(); Auth.logout(); });

    /* menu hanya yang diizinkan; judul grup disembunyikan bila grupnya kosong */
    let items = '', pendingHeader = '';
    MENU.forEach(m => {
      if (m.header) { pendingHeader = `<li class="nav-header">${m.header.toUpperCase()}</li>`; return; }
      if (!Auth.can(m.key)) return;
      items += pendingHeader; pendingHeader = '';
      items += `<li class="nav-item"><a href="${m.href}" class="nav-link ${m.key === active ? 'active' : ''}">
        <i class="nav-icon fas ${m.icon}"></i><p>${m.label}</p></a></li>`;
    });

    document.getElementById('sidebar').innerHTML = `
      <a href="dashboard.html" class="brand-link">
        <img
          src="../assets/img/Logo.jpeg"
          alt="Logo Inventa"
          class="brand-image img-circle elevation-3"
          style="width:33px;height:33px;margin-left:.8rem;object-fit:contain;background:#fff"
        />
        <span class="brand-text font-weight-bold">inventa</span>
      </a>
      <div class="sidebar">
        <nav class="mt-2"><ul class="nav nav-pills nav-sidebar flex-column" data-widget="treeview" role="menu">${items}</ul></nav>
      </div>`;

    const h = document.getElementById('pageHeader');
    if (h) h.innerHTML = `
      <div class="container-fluid"><div class="row mb-2">
        <div class="col-sm-6"><h1 class="m-0">${U.esc(title)}</h1></div>
        <div class="col-sm-6"><ol class="breadcrumb float-sm-right">
          <li class="breadcrumb-item"><a href="dashboard.html">Beranda</a></li>
          <li class="breadcrumb-item active">${U.esc(title)}</li></ol></div>
      </div></div>`;

    /* pesan hasil pengalihan akses ditolak */
    const flash = sessionStorage.getItem('wms_flash');
    if (flash) {
      sessionStorage.removeItem('wms_flash');
      this.toast('<i class="fas fa-ban mr-1"></i>' + U.esc(flash), 'danger');
    }

    DB.startAutoRefresh();   // data dari perangkat lain muncul otomatis (jika sinkronisasi aktif)
  },

  toast(msg, type = 'success') {
    let box = document.getElementById('toastBox');
    if (!box) {
      box = document.createElement('div');
      box.id = 'toastBox';
      box.style.cssText = 'position:fixed;top:70px;right:20px;z-index:2000;min-width:260px';
      document.body.appendChild(box);
    }
    const el = document.createElement('div');
    el.className = `alert alert-${type} shadow-sm mb-2`;
    el.innerHTML = msg;
    box.appendChild(el);
    setTimeout(() => el.remove(), 3200);
  }
};

/* ---------- Mesin CRUD generik ---------- */
const Crud = {
  init(cfg) {
    if (Layout.denied) return;   // halaman ditolak: jangan render data
    const root = document.getElementById('crud-root');
    const st = { q: '', page: 1, filter: '', editId: null };
    const per = cfg.perPage || 8;

    /* opsi select */
    const optsOf = f => {
      if (Array.isArray(f.options)) return f.options.map(o => ({ value: o, label: o }));
      if (f.options && f.options.ref) {
        return DB.all(f.options.ref).map(r => ({ value: r.id, label: r[f.options.label] }));
      }
      return [];
    };
    const refLabel = (f, v) => {
      const o = optsOf(f).find(o => String(o.value) === String(v));
      return o ? o.label : '(dihapus)';
    };
    const cellText = (f, row) => {
      if (f.render) return f.render(row);
      const v = row[f.name];
      if (f.type === 'select' && f.options && f.options.ref) return U.esc(refLabel(f, v));
      if (f.type === 'date') return U.tgl(v);
      if (f.money) return U.rp(v);
      if (f.type === 'number') return U.num(v);
      if (f.badge) return `<span class="badge badge-${f.badge[v] || 'secondary'}">${U.esc(v)}</span>`;
      return U.esc(v);
    };
    const plainText = (f, row) => {
      const v = row[f.name];
      if (f.type === 'select' && f.options && f.options.ref) return refLabel(f, v);
      return String(v ?? '');
    };

    const listFields = cfg.fields.filter(f => f.list !== false);

    /* kerangka halaman */
    root.innerHTML = `
      <div class="card card-outline card-primary">
        <div class="card-header">
          <h3 class="card-title mt-1">Daftar ${U.esc(cfg.title)}</h3>
          <div class="card-tools d-flex align-items-center">
            ${cfg.filter ? `<select id="crudFilter" class="form-control form-control-sm mr-2" style="width:auto">
              <option value="">${U.esc(cfg.filter.label)}: Semua</option>
              ${cfg.filter.options.map(o => `<option>${U.esc(o)}</option>`).join('')}</select>` : ''}
            <div class="input-group input-group-sm" style="width:230px">
              <input type="search" id="crudSearch" class="form-control" placeholder="Cari ${U.esc(cfg.title.toLowerCase())}...">
              <div class="input-group-append"><span class="input-group-text"><i class="fas fa-search"></i></span></div>
            </div>
            ${cfg.readOnly ? '' : `<button id="crudAdd" class="btn btn-primary btn-sm ml-2"><i class="fas fa-plus mr-1"></i>Tambah</button>`}
          </div>
        </div>
        <div class="card-body table-responsive p-0">
          <table class="table table-hover table-striped text-nowrap mb-0">
            <thead><tr><th style="width:50px">No</th>
              ${listFields.map(f => `<th>${U.esc(f.label)}</th>`).join('')}
              ${cfg.readOnly ? '' : '<th style="width:110px" class="text-center">Aksi</th>'}
            </tr></thead>
            <tbody id="crudBody"></tbody>
          </table>
        </div>
        <div class="card-footer clearfix">
          <span id="crudInfo" class="text-muted text-sm float-left mt-2"></span>
          <ul id="crudPager" class="pagination pagination-sm m-0 float-right"></ul>
        </div>
      </div>

      <div class="modal fade" id="crudModal" tabindex="-1" role="dialog" aria-hidden="true">
        <div class="modal-dialog modal-lg modal-dialog-scrollable" role="document">
          <form class="modal-content" id="crudForm" novalidate>
            <div class="modal-header bg-primary">
              <h5 class="modal-title" id="crudModalTitle"></h5>
              <button type="button" class="close text-white" data-dismiss="modal"><span>&times;</span></button>
            </div>
            <div class="modal-body"><div class="row" id="crudFields"></div></div>
            <div class="modal-footer justify-content-between">
              <button type="button" class="btn btn-default" data-dismiss="modal">Batal</button>
              <button type="submit" class="btn btn-primary"><i class="fas fa-save mr-1"></i>Simpan</button>
            </div>
          </form>
        </div>
      </div>`;

    /* data terfilter */
    const getRows = () => {
      const q = st.q.trim().toLowerCase();
      const keys = cfg.searchKeys || cfg.fields.map(f => f.name);
      let rows = DB.all(cfg.collection);
      if (cfg.filter && st.filter) rows = rows.filter(r => r[cfg.filter.field] === st.filter);
      if (q) {
        rows = rows.filter(r => keys.some(k => {
          const f = cfg.fields.find(x => x.name === k);
          return (f ? plainText(f, r) : String(r[k] ?? '')).toLowerCase().includes(q);
        }));
      }
      return cfg.sort ? rows.sort(cfg.sort) : rows.sort((a, b) => b.id - a.id);
    };

    const draw = () => {
      const rows = getRows();
      const pages = Math.max(1, Math.ceil(rows.length / per));
      if (st.page > pages) st.page = pages;
      const start = (st.page - 1) * per;
      const slice = rows.slice(start, start + per);
      const body = document.getElementById('crudBody');
      const cols = listFields.length + (cfg.readOnly ? 1 : 2);

      body.innerHTML = slice.length ? slice.map((r, i) => `
        <tr>
          <td>${start + i + 1}</td>
          ${listFields.map(f => `<td>${cellText(f, r)}</td>`).join('')}
          ${cfg.readOnly ? '' : `<td class="text-center">
            <button class="btn btn-xs btn-warning btn-edit" data-id="${r.id}" title="Ubah"><i class="fas fa-edit"></i></button>
            <button class="btn btn-xs btn-danger btn-del" data-id="${r.id}" title="Hapus"><i class="fas fa-trash"></i></button>
          </td>`}
        </tr>`).join('')
        : `<tr><td colspan="${cols}" class="text-center text-muted py-4">Tidak ada data yang cocok.</td></tr>`;

      document.getElementById('crudInfo').textContent = rows.length
        ? `Menampilkan ${start + 1}-${start + slice.length} dari ${rows.length} data` : 'Menampilkan 0 data';

      let pg = `<li class="page-item ${st.page === 1 ? 'disabled' : ''}"><a class="page-link" href="#" data-p="${st.page - 1}">&laquo;</a></li>`;
      for (let p = 1; p <= pages; p++) pg += `<li class="page-item ${p === st.page ? 'active' : ''}"><a class="page-link" href="#" data-p="${p}">${p}</a></li>`;
      pg += `<li class="page-item ${st.page === pages ? 'disabled' : ''}"><a class="page-link" href="#" data-p="${st.page + 1}">&raquo;</a></li>`;
      document.getElementById('crudPager').innerHTML = pg;
    };

    /* form modal */
    const buildForm = rec => {
      const html = cfg.fields.filter(f => f.form !== false).map(f => {
        const val = rec ? rec[f.name] : (f.default ?? '');
        const req = f.required ? 'required' : '';
        const col = f.type === 'textarea' ? 'col-12' : 'col-md-6';
        let input;
        if (f.type === 'select') {
          input = `<select class="form-control" name="${f.name}" ${req}><option value="">-- Pilih --</option>` +
            optsOf(f).map(o => `<option value="${U.esc(o.value)}" ${String(o.value) === String(val) ? 'selected' : ''}>${U.esc(o.label)}</option>`).join('') + '</select>';
        } else if (f.type === 'textarea') {
          input = `<textarea class="form-control" name="${f.name}" rows="2" ${req}>${U.esc(val)}</textarea>`;
        } else {
          input = `<input class="form-control" type="${f.type || 'text'}" name="${f.name}" value="${U.esc(val)}" ${req}
            ${f.type === 'number' ? `min="${f.min ?? 0}"` : ''} ${f.readonly ? 'readonly' : ''}
            ${f.minlength ? `minlength="${f.minlength}"` : ''} ${f.autocomplete ? `autocomplete="${f.autocomplete}"` : ''}
            ${f.placeholder ? `placeholder="${U.esc(f.placeholder)}"` : ''}>`;
        }
        return `<div class="form-group ${col}"><label>${U.esc(f.label)}${f.required ? ' <span class="text-danger">*</span>' : ''}</label>${input}
          <div class="invalid-feedback">Wajib diisi dengan benar.</div></div>`;
      }).join('');
      document.getElementById('crudFields').innerHTML = html;
    };

    const openForm = id => {
      st.editId = id || null;
      const old = id ? DB.find(cfg.collection, id) : null;
      let rec = old;
      if (!old) {
        rec = {};
        cfg.fields.forEach(f => {
          if (f.auto) {
            const n = DB.nextId(cfg.collection);
            rec[f.name] = f.auto.prefix + String(n).padStart(f.auto.pad || 3, '0');
          }
          if (f.type === 'date') rec[f.name] = U.today();
        });
      }
      document.getElementById('crudModalTitle').textContent = (old ? 'Ubah ' : 'Tambah ') + (cfg.singular || cfg.title);
      buildForm(rec);
      $('#crudModal').modal('show');
    };

    const save = e => {
      e.preventDefault();
      const form = e.target;
      form.classList.add('was-validated');
      if (!form.checkValidity()) { form.reportValidity(); return; }
      const old = st.editId ? DB.find(cfg.collection, st.editId) : null;
      const rec = Object.assign({}, old || {});
      cfg.fields.filter(f => f.form !== false).forEach(f => {
        let v = form.elements[f.name].value;
        if (f.type === 'number') v = Number(v);
        if (f.type === 'select' && f.options && f.options.ref) v = Number(v);
        rec[f.name] = v;
      });
      if (cfg.validate) {
        const err = cfg.validate(rec, old);
        if (err) { Layout.toast(err, 'danger'); return; }
      }
      const list = DB.all(cfg.collection);
      if (old) {
        list[list.findIndex(r => r.id === old.id)] = rec;
      } else {
        rec.id = DB.nextId(cfg.collection);
        list.push(rec);
      }
      DB.save(cfg.collection, list);
      if (cfg.afterSave) cfg.afterSave(rec, old);
      $('#crudModal').modal('hide');
      Layout.toast(`<i class="fas fa-check mr-1"></i>Data berhasil ${old ? 'diperbarui' : 'ditambahkan'}.`);
      draw();
    };

    const remove = id => {
      const rec = DB.find(cfg.collection, id);
      if (!rec) return;
      if (cfg.canDelete) {
        const err = cfg.canDelete(rec);
        if (err) { Layout.toast(err, 'danger'); return; }
      }
      if (!window.confirm('Hapus data ini? Tindakan tidak dapat dibatalkan.')) return;
      DB.save(cfg.collection, DB.all(cfg.collection).filter(r => r.id !== rec.id));
      if (cfg.afterDelete) cfg.afterDelete(rec);
      Layout.toast('<i class="fas fa-trash mr-1"></i>Data berhasil dihapus.', 'warning');
      draw();
    };

    /* event */
    document.getElementById('crudSearch').addEventListener('input', e => { st.q = e.target.value; st.page = 1; draw(); });
    const fl = document.getElementById('crudFilter');
    if (fl) fl.addEventListener('change', e => { st.filter = e.target.value; st.page = 1; draw(); });
    const add = document.getElementById('crudAdd');
    if (add) add.addEventListener('click', () => openForm());
    document.getElementById('crudForm').addEventListener('submit', save);
    document.getElementById('crudBody').addEventListener('click', e => {
      const be = e.target.closest('.btn-edit'); if (be) openForm(Number(be.dataset.id));
      const bd = e.target.closest('.btn-del'); if (bd) remove(Number(bd.dataset.id));
    });
    document.getElementById('crudPager').addEventListener('click', e => {
      e.preventDefault();
      const a = e.target.closest('a[data-p]');
      if (!a || a.parentElement.classList.contains('disabled')) return;
      st.page = Number(a.dataset.p); draw();
    });

    draw();
  }
};
