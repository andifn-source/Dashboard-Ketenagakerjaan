/**
 * BACKEND GOOGLE APPS SCRIPT — UUPK 27/2026 & BANK DATA KETENAGAKERJAAN
 * ---------------------------------------------------------------------
 * Cara Pakai:
 * 1. Buka Google Sheets baru (https://sheets.new), beri nama: "Database UUPK 27/2026".
 * 2. Klik menu: Ekstensi (Extensions) -> Apps Script.
 * 3. Hapus semua kode bawaan, lalu tempel seluruh kode ini.
 * 4. (Opsional) Jika membuat script terpisah, isi SPREADSHEET_ID di bawah dengan ID Spreadsheet Anda.
 * 5. Simpan (Ctrl+S), pilih fungsi "setupSheets" di toolbar atas, lalu klik "Jalankan" (Run) & beri izin.
 * 6. Klik "Terapkan" (Deploy) -> "Deployment baru" -> Jenis: "Aplikasi web" (Web app):
 *    - Jalankan sebagai (Execute as): Saya (Me)
 *    - Yang memiliki akses (Who has access): Siapa saja (Anyone)
 * 7. Salin URL Aplikasi Web (berakhiran /exec) ke Panel Admin / data/uupk-data.json.
 */

// Kosongkan jika script dibuka langsung dari menu Ekstensi -> Apps Script di Google Sheets.
// Isi ID Spreadsheet (kode di antara /d/ dan /edit pada URL Sheet) jika script berdiri sendiri.
const SPREADSHEET_ID = '';

// Kredensial Admin sisi server (ubah sesuai keinginan, lalu Deploy versi baru jika diubah)
const DEFAULT_ADMIN_USER = 'admin';
const DEFAULT_ADMIN_PASS = 'admin2026';

const SHEETS = {
  META: 'Meta',
  BANKDATA: 'BankData',
  REGULASI: 'Regulasi',
  TURUNAN: 'Turunan',
  PIDANA: 'Pidana'
};

/**
 * Helper aman agar TIDAK pernah muncul error:
 * "Cannot read properties of null (reading 'getSheetByName')"
 */
function getSpreadsheet() {
  let ss = null;
  if (SPREADSHEET_ID && SPREADSHEET_ID.trim() !== '') {
    ss = SpreadsheetApp.openById(SPREADSHEET_ID.trim());
  } else {
    ss = SpreadsheetApp.getActiveSpreadsheet();
  }
  if (!ss) {
    throw new Error(
      'Spreadsheet tidak ditemukan! Pastikan script ini dibuka lewat Google Sheets (Ekstensi -> Apps Script), ' +
      'ATAU isi konstanta SPREADSHEET_ID di baris atas Code.gs.'
    );
  }
  return ss;
}

/**
 * Jalankan fungsi ini 1x dari editor Apps Script untuk membuat 5 tab database otomatis.
 */
function setupSheets() {
  const ss = getSpreadsheet();
  const schemas = {
    [SHEETS.META]: ['key', 'value'],
    [SHEETS.BANKDATA]: ['id', 'judul', 'nomor', 'tahun', 'jenis', 'kategori', 'status', 'ringkasan', 'pasalKunci', 'link'],
    [SHEETS.REGULASI]: ['id', 'nama', 'status', 'ket'],
    [SHEETS.TURUNAN]: ['id', 'klaster', 'jenis', 'eksisting', 'fokus'],
    [SHEETS.PIDANA]: ['id', 'pasal', 'subjek', 'perbuatan', 'orang', 'korp', 'isKorp', 'kat']
  };

  Object.keys(schemas).forEach(name => {
    let sh = ss.getSheetByName(name);
    if (!sh) {
      sh = ss.insertSheet(name);
    }
    if (sh.getLastRow() === 0) {
      const headers = schemas[name];
      sh.getRange(1, 1, 1, headers.length).setValues([headers]);
      sh.getRange(1, 1, 1, headers.length)
        .setFontWeight('bold')
        .setBackground('#0f172a')
        .setFontColor('#ffffff');
      sh.setFrozenRows(1);
    }
  });

  // Hapus Sheet1 bawaan jika kosong dan ada sheet lain
  const defaultSheet = ss.getSheetByName('Sheet1');
  if (defaultSheet && ss.getSheets().length > 1 && defaultSheet.getLastRow() === 0) {
    ss.deleteSheet(defaultSheet);
  }

  Logger.log('Setup 5 sheet database UUPK 2026 berhasil!');
  return 'OK';
}

function getAdminCredentialsFromSheet(ss) {
  const sh = ss.getSheetByName(SHEETS.META);
  let user = DEFAULT_ADMIN_USER;
  let pass = DEFAULT_ADMIN_PASS;
  if (sh && sh.getLastRow() > 1) {
    const rows = sh.getRange(2, 1, sh.getLastRow() - 1, 2).getValues();
    rows.forEach(r => {
      if (r[0] === 'adminUser' && r[1]) user = String(r[1]);
      if (r[0] === 'adminPass' && r[1]) pass = String(r[1]);
    });
  }
  return { user, pass };
}

function readSheetObjects(ss, sheetName) {
  const sh = ss.getSheetByName(sheetName);
  if (!sh || sh.getLastRow() < 2) return [];
  const data = sh.getDataRange().getValues();
  const headers = data[0];
  const out = [];
  for (let i = 1; i < data.length; i++) {
    const row = data[i];
    if (row.every(c => c === '' || c === null)) continue;
    const obj = {};
    headers.forEach((h, idx) => {
      let val = row[idx];
      if (h === 'tahun' || (sheetName !== SHEETS.BANKDATA && h === 'id')) {
        val = Number(val) || val;
      }
      if (h === 'kat' && typeof val === 'string') {
        val = val.split(',').map(s => s.trim()).filter(Boolean);
      }
      obj[h] = val;
    });
    out.push(obj);
  }
  return out;
}

function writeSheetObjects(ss, sheetName, headers, list) {
  let sh = ss.getSheetByName(sheetName);
  if (!sh) {
    setupSheets();
    sh = ss.getSheetByName(sheetName);
  }
  sh.clearContents();
  sh.getRange(1, 1, 1, headers.length).setValues([headers]);
  sh.getRange(1, 1, 1, headers.length)
    .setFontWeight('bold')
    .setBackground('#0f172a')
    .setFontColor('#ffffff');
  if (list && list.length > 0) {
    const rows = list.map(item =>
      headers.map(h => {
        const v = item[h];
        if (Array.isArray(v)) return v.join(',');
        return v !== undefined && v !== null ? v : '';
      })
    );
    sh.getRange(2, 1, rows.length, headers.length).setValues(rows);
  }
}

function jsonOutput(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

/**
 * GET: Diakses oleh Guest & Admin untuk membaca seluruh database terbaru.
 */
function doGet(e) {
  try {
    const ss = getSpreadsheet();
    if (!ss.getSheetByName(SHEETS.BANKDATA)) {
      setupSheets();
    }

    const metaRows = readSheetObjects(ss, SHEETS.META);
    const meta = {};
    metaRows.forEach(r => {
      // Jangan pernah kirim password admin ke publik (Guest)
      if (r.key && r.key !== 'adminPass' && r.key !== 'adminUser') {
        meta[r.key] = r.value;
      }
    });

    const bankData = readSheetObjects(ss, SHEETS.BANKDATA);
    const regulasi = readSheetObjects(ss, SHEETS.REGULASI);
    const turunan = readSheetObjects(ss, SHEETS.TURUNAN);
    const pidana = readSheetObjects(ss, SHEETS.PIDANA);

    return jsonOutput({
      ok: true,
      isEmpty: bankData.length === 0 && regulasi.length === 0,
      data: { meta, bankData, regulasi, turunan, pidana }
    });
  } catch (err) {
    return jsonOutput({ ok: false, error: err.message });
  }
}

/**
 * POST: Hanya untuk Admin (wajib menyertakan auth.user & auth.pass yang valid).
 * Mendukung action: "login", "saveAll", "updateCreds"
 */
function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(15000);
    const ss = getSpreadsheet();
    if (!ss.getSheetByName(SHEETS.BANKDATA)) {
      setupSheets();
    }

    const body = JSON.parse(e.postData.contents || '{}');
    const action = body.action || '';
    const auth = body.auth || {};
    const validCreds = getAdminCredentialsFromSheet(ss);

    if (auth.user !== validCreds.user || auth.pass !== validCreds.pass) {
      return jsonOutput({ ok: false, error: 'Autentikasi Admin gagal (username/password salah).' });
    }

    if (action === 'login') {
      return jsonOutput({ ok: true, message: 'Login Admin terverifikasi oleh server Google Sheets.' });
    }

    if (action === 'saveAll' && body.data) {
      const d = body.data;
      const metaList = [
        { key: 'appTitle', value: (d.meta && d.meta.appTitle) || 'UUPK 27/2026 & Bank Data Naker' },
        { key: 'appSubtitle', value: (d.meta && d.meta.appSubtitle) || '' },
        { key: 'announcement', value: (d.meta && d.meta.announcement) || '' },
        { key: 'lastUpdated', value: new Date().toISOString().slice(0, 10) },
        { key: 'adminUser', value: validCreds.user },
        { key: 'adminPass', value: validCreds.pass }
      ];

      writeSheetObjects(ss, SHEETS.META, ['key', 'value'], metaList);
      writeSheetObjects(ss, SHEETS.BANKDATA, ['id', 'judul', 'nomor', 'tahun', 'jenis', 'kategori', 'status', 'ringkasan', 'pasalKunci', 'link'], d.bankData || []);
      writeSheetObjects(ss, SHEETS.REGULASI, ['id', 'nama', 'status', 'ket'], d.regulasi || []);
      writeSheetObjects(ss, SHEETS.TURUNAN, ['id', 'klaster', 'jenis', 'eksisting', 'fokus'], d.turunan || []);
      writeSheetObjects(ss, SHEETS.PIDANA, ['id', 'pasal', 'subjek', 'perbuatan', 'orang', 'korp', 'isKorp', 'kat'], d.pidana || []);

      return jsonOutput({ ok: true, message: 'Seluruh data berhasil disinkronkan ke Google Sheets.', lastUpdated: metaList[3].value });
    }

    if (action === 'updateCreds') {
      const newUser = (body.newUser || validCreds.user).trim();
      const newPass = (body.newPass || validCreds.pass);
      const sh = ss.getSheetByName(SHEETS.META);
      const existing = readSheetObjects(ss, SHEETS.META).filter(r => r.key !== 'adminUser' && r.key !== 'adminPass');
      existing.push({ key: 'adminUser', value: newUser }, { key: 'adminPass', value: newPass });
      writeSheetObjects(ss, SHEETS.META, ['key', 'value'], existing);
      return jsonOutput({ ok: true, message: 'Kredensial Admin berhasil diperbarui di Google Sheets.' });
    }

    return jsonOutput({ ok: false, error: 'Action tidak dikenali: ' + action });
  } catch (err) {
    return jsonOutput({ ok: false, error: err.message });
  } finally {
    lock.releaseLock();
  }
}
