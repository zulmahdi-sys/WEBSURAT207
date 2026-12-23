/**
 * DataKu — Backend CRUD, Surat Masuk/Keluar, Arsip & Laporan Google Apps Script
 *
 * Cara pakai:
 * 1. Buka Google Spreadsheet.
 * 2. Extensions > Apps Script.
 * 3. Hapus isi editor, tempel seluruh file ini.
 * 4. Deploy > New deployment > Web app.
 * 5. Execute as: Me. Who has access: Anyone.
 * 6. Salin URL yang berakhiran /exec ke APPS_SCRIPT_URL di index.html.
 *
 * Token opsional:
 * - Kosongkan API_TOKEN bila tidak memakai token.
 * - Bila diisi, API_TOKEN di index.html harus sama persis.
 * Catatan: token di frontend statis dapat dilihat pengunjung, jadi token ini
 * hanya penghalang ringan, bukan pengganti login/otorisasi sungguhan.
 */
const SHEET_NAME = 'Data';
const API_TOKEN = '';
const HEADERS = ['ID', 'Waktu Dibuat', 'Waktu Diubah', 'Nama', 'Kategori', 'Status', 'Jumlah', 'Keterangan'];
const ALLOWED_STATUS = ['Aktif', 'Proses', 'Selesai', 'Arsip'];
const MAX_IMPORT_PER_REQUEST = 100;
const MAX_LETTER_FILE_BYTES = 2 * 1024 * 1024;
const MAX_PORTAL_IMAGE_BYTES = 2 * 1024 * 1024;
const DRIVE_FOLDER_ID = '1Gtr5bdmm9iILq6aek7SeWs217F9Lxgrr';
const INFO_HEADERS = ['ID', 'Waktu Dibuat', 'Waktu Diubah', 'Judul', 'Isi', 'Gambar', 'Tautan', 'Status'];
const LETTER_HEADERS = ['ID', 'Waktu Dibuat', 'Waktu Diubah', 'Nomor Surat', 'Tanggal Surat', 'Tanggal Terima/Kirim', 'Pengirim/Penerima', 'Perihal', 'Kategori', 'Status', 'Disposisi', 'Keterangan', 'Link File'];
const LETTER_SHEETS = {
  masuk: { name: 'SuratMasuk', statuses: ['Baru', 'Diproses', 'Selesai', 'Arsip'] },
  keluar: { name: 'SuratKeluar', statuses: ['Draft', 'Terkirim', 'Selesai', 'Arsip'] }
};

function doGet(e) {
  return handleRequest_(e);
}

function doPost(e) {
  return handleRequest_(e);
}

/**
 * Jalankan fungsi ini sekali dari editor Apps Script bila ingin membuat
 * sheet dan header sebelum website pertama kali dibuka.
 */
function setupSpreadsheet() {
  const sheet = getSheet_();
  const masuk = getLetterSheet_('masuk');
  const keluar = getLetterSheet_('keluar');
  const informasi = getInformationSheet_();
  const driveName = getUploadFolder_().getName();
  return 'Sheet "' + sheet.getName() + '", "' + masuk.getName() + '", "' + keluar.getName() +
    '", dan "' + informasi.getName() + '" siap digunakan. Akses Google Drive "' + driveName +
    '" juga sudah diotorisasi.';
}

function handleRequest_(e) {
  const params = (e && e.parameter) || {};
  const callback = sanitizeCallback_(params.callback);
  const action = String(params.action || 'list').toLowerCase();
  const uploadedFiles = getUploadedFiles_(e);

  try {
    assertToken_(params, e);
    const payload = parsePayload_(params, e);
    let result;

    switch (action) {
      case 'list':
        result = { ok: true, data: listRecords_() };
        break;
      case 'create':
        result = { ok: true, data: createRecord_(payload), message: 'Data berhasil ditambahkan.' };
        break;
      case 'update':
        result = { ok: true, data: updateRecord_(payload), message: 'Data berhasil diperbarui.' };
        break;
      case 'delete':
        result = { ok: true, data: deleteRecord_(payload), message: 'Data berhasil dihapus.' };
        break;
      case 'import':
        result = { ok: true, data: importRecords_(payload), message: 'Import data berhasil.' };
        break;
      case 'listletters':
        result = { ok: true, data: listLetters_(payload.type) };
        break;
      case 'listpublicletters':
        result = { ok: true, data: listPublicLetters_(payload.type) };
        break;
      case 'createletter':
        result = { ok: true, data: createLetter_(payload), message: 'Surat berhasil ditambahkan.' };
        break;
      case 'updateletter':
        result = { ok: true, data: updateLetter_(payload), message: 'Surat berhasil diperbarui.' };
        break;
      case 'deleteletter':
        result = { ok: true, data: deleteLetter_(payload), message: 'Surat berhasil dihapus.' };
        break;
      case 'listinformation':
        result = { ok: true, data: listInformation_(payload.publicOnly) };
        break;
      case 'createinformation':
        result = { ok: true, data: createInformation_(payload), message: 'Informasi berhasil ditambahkan.' };
        break;
      case 'updateinformation':
        result = { ok: true, data: updateInformation_(payload), message: 'Informasi berhasil diperbarui.' };
        break;
      case 'deleteinformation':
        result = { ok: true, data: deleteInformation_(payload), message: 'Informasi berhasil dihapus.' };
        break;
      case 'saveletterwithupload':
        result = saveLetterWithUpload_(payload, uploadedFiles[0]);
        break;
      case 'getportalimage':
        result = { ok: true, data: getPortalImage_() };
        break;
      case 'updateportalimage':
        result = updatePortalImage_(payload, uploadedFiles);
        break;
      case 'ping':
        result = { ok: true, data: { status: 'online', sheets: [SHEET_NAME, LETTER_SHEETS.masuk.name, LETTER_SHEETS.keluar.name] } };
        break;
      default:
        throw new Error('Action tidak dikenal: ' + action);
    }

    return isPostMessageAction_(action)
      ? uploadResponse_(result, params.requestId)
      : output_(result, callback);
  } catch (err) {
    const failure = { ok: false, message: err && err.message ? err.message : String(err) };
    return isPostMessageAction_(action)
      ? uploadResponse_(failure, params.requestId)
      : output_(failure, callback);
  }
}

function isPostMessageAction_(action) {
  return action === 'saveletterwithupload' || action === 'updateportalimage';
}

function getUploadedFiles_(e) {
  if (!e) return [];
  let files = e.files && e.files.file;
  if (!files && e.parameter) files = e.parameter.file;
  if (!files && e.parameters) files = e.parameters.file;
  if (!files) return [];
  return Array.isArray(files) ? files : [files];
}

function getUploadedFile_(e) {
  const files = getUploadedFiles_(e);
  return files.length ? files[0] : null;
}

function getPortalImage_() {
  const properties = PropertiesService.getScriptProperties();
  const savedUrls = properties.getProperty('PORTAL_IMAGE_URLS') || '';
  let urls = [];
  if (savedUrls) {
    try {
      urls = JSON.parse(savedUrls);
    } catch (err) {
      urls = [];
    }
    if (!Array.isArray(urls)) urls = [];
  }
  if (!urls.length) {
    const legacyUrl = properties.getProperty('PORTAL_IMAGE_URL') || '';
    if (legacyUrl) urls = [legacyUrl];
  }
  return { url: urls[0] || '', urls: urls };
}

function getUploadFolder_() {
  try {
    return DriveApp.getFolderById(DRIVE_FOLDER_ID);
  } catch (err) {
    throw new Error('Folder Drive untuk unggahan tidak dapat diakses. Pastikan akun Apps Script memiliki akses ke folder yang dibagikan.');
  }
}

function createUploadFile_(blob) {
  return getUploadFolder_().createFile(blob);
}

function updatePortalImage_(payload, uploadedFiles) {
  const files = Array.isArray(uploadedFiles) ? uploadedFiles : (uploadedFiles ? [uploadedFiles] : []);
  if (!files.length) throw new Error('Pilih satu atau beberapa gambar untuk diunggah.');
  const createdFiles = [];
  const urls = [];
  try {
    files.forEach(function(uploadedFile) {
      const mimeType = String(uploadedFile.getContentType() || '').toLowerCase();
      const supportedTypes = ['image/png', 'image/jpeg', 'image/webp'];
      if (supportedTypes.indexOf(mimeType) === -1) {
        throw new Error('Format gambar harus PNG, JPG, atau WebP.');
      }
      const bytes = uploadedFile.getBytes();
      if (bytes.length > MAX_PORTAL_IMAGE_BYTES) throw new Error('Ukuran gambar maksimal 2 MB.');
      if (!bytes.length || !matchesImageType_(bytes, mimeType)) throw new Error('Format atau isi gambar tidak valid.');
      const fileName = cleanText_(uploadedFile.getName(), 180).replace(/[\\/:*?"<>|#%]/g, '_') || 'gambar-beranda';
      const file = createUploadFile_(uploadedFile.setName(fileName).setContentType(mimeType));
      createdFiles.push(file);
      file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
      urls.push('https://drive.google.com/uc?export=view&id=' + encodeURIComponent(file.getId()));
    });
    PropertiesService.getScriptProperties().setProperties({
      PORTAL_IMAGE_URLS: JSON.stringify(urls),
      PORTAL_IMAGE_URL: urls[0]
    });
    return { ok: true, data: { url: urls[0], urls: urls }, message: 'Banner halaman login berhasil diperbarui.' };
  } catch (err) {
    createdFiles.forEach(function(file) {
      try { file.setTrashed(true); } catch (cleanupError) {}
    });
    throw err;
  }
}

function matchesImageType_(bytes, mimeType) {
  if (mimeType === 'image/png') {
    return bytes.length >= 8 && bytes[0] === 137 && bytes[1] === 80 && bytes[2] === 78 &&
      bytes[3] === 71 && bytes[4] === 13 && bytes[5] === 10 && bytes[6] === 26 && bytes[7] === 10;
  }
  if (mimeType === 'image/jpeg') {
    return bytes.length >= 3 && bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255;
  }
  if (mimeType === 'image/webp') {
    return bytes.length >= 12 && bytes[0] === 82 && bytes[1] === 73 && bytes[2] === 70 &&
      bytes[3] === 70 && bytes[8] === 87 && bytes[9] === 69 && bytes[10] === 66 && bytes[11] === 80;
  }
  return false;
}

function saveLetterWithUpload_(payload, uploadedFile) {
  const type = String(payload.type || '').toLowerCase();
  validateLetter_(type, payload);
  if (!uploadedFile) throw new Error('Pilih file surat untuk diunggah.');
  const bytes = uploadedFile.getBytes();
  if (!bytes.length || bytes.length > MAX_LETTER_FILE_BYTES) {
    throw new Error('Ukuran file maksimal 2 MB.');
  }

  const fileName = cleanText_(uploadedFile.getName(), 180).replace(/[\\/:*?"<>|#%]/g, '_') || 'file-surat';
  const suppliedMimeType = String(uploadedFile.getContentType() || '');
  const mimeType = /^[\w.+-]+\/[\w.+-]+$/.test(suppliedMimeType) ? suppliedMimeType : 'application/octet-stream';
  const file = createUploadFile_(uploadedFile.setName(fileName).setContentType(mimeType));

  try {
    file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
    const letterPayload = Object.assign({}, payload, { fileLink: file.getUrl() });
    delete letterPayload.file;
    const record = payload.id ? updateLetter_(letterPayload) : createLetter_(letterPayload);
    return { ok: true, data: record, message: 'Surat dan file berhasil disimpan.' };
  } catch (err) {
    try {
      file.setTrashed(true);
    } catch (cleanupError) {
      throw new Error((err && err.message ? err.message : String(err)) +
        ' File sementara juga gagal dibersihkan dari Google Drive: ' +
        (cleanupError && cleanupError.message ? cleanupError.message : String(cleanupError)));
    }
    throw err;
  }
}

function uploadResponse_(response, requestId) {
  const safeId = JSON.stringify(String(requestId || ''));
  const safeResponse = JSON.stringify(response).replace(/</g, '\\u003c');
  const html = '<!doctype html><meta charset="utf-8"><script>' +
    'window.parent.postMessage({type:"dataku-app-action",requestId:' + safeId +
    ',response:' + safeResponse + '},"*");</script>';
  return HtmlService.createHtmlOutput(html)
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

function parsePayload_(params, e) {
  if (params.payload) {
    try {
      return JSON.parse(params.payload);
    } catch (err) {
      throw new Error('Payload JSON tidak valid.');
    }
  }

  if (e && e.postData && e.postData.contents) {
    try {
      const body = JSON.parse(e.postData.contents);
      return body.payload || body.data || body;
    } catch (err) {
      throw new Error('Body JSON tidak valid.');
    }
  }

  return {};
}

function assertToken_(params, e) {
  if (!API_TOKEN) return;

  let supplied = params.token || '';
  if (!supplied && e && e.postData && e.postData.contents) {
    try {
      supplied = JSON.parse(e.postData.contents).token || '';
    } catch (err) {
      supplied = '';
    }
  }

  if (String(supplied) !== String(API_TOKEN)) {
    throw new Error('Token API tidak valid.');
  }
}

function getSheet_() {
  const spreadsheet = SpreadsheetApp.getActiveSpreadsheet();
  if (!spreadsheet) {
    throw new Error('Apps Script harus dibuat dari Extensions > Apps Script di dalam Google Spreadsheet.');
  }

  let sheet = spreadsheet.getSheetByName(SHEET_NAME);
  if (!sheet) sheet = spreadsheet.insertSheet(SHEET_NAME);

  const firstRow = sheet.getRange(1, 1, 1, HEADERS.length).getValues()[0];
  const needsHeader = HEADERS.some(function(header, index) {
    return String(firstRow[index] || '').trim() !== header;
  });

  if (needsHeader) {
    sheet.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS]);
    sheet.getRange(1, 1, 1, HEADERS.length)
      .setFontWeight('bold')
      .setBackground('#0f766e')
      .setFontColor('#ffffff');
    sheet.setFrozenRows(1);
    sheet.autoResizeColumns(1, HEADERS.length);
  }

  return sheet;
}


function getOrCreateSheet_(sheetName, headers) {
  const spreadsheet = SpreadsheetApp.getActiveSpreadsheet();
  if (!spreadsheet) {
    throw new Error('Apps Script harus dibuat dari Extensions > Apps Script di dalam Google Spreadsheet.');
  }
  let sheet = spreadsheet.getSheetByName(sheetName);
  if (!sheet) sheet = spreadsheet.insertSheet(sheetName);
  const firstRow = sheet.getRange(1, 1, 1, headers.length).getValues()[0];
  const needsHeader = headers.some(function(header, index) {
    return String(firstRow[index] || '').trim() !== header;
  });
  if (needsHeader) {
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
    sheet.getRange(1, 1, 1, headers.length)
      .setFontWeight('bold')
      .setBackground('#0f766e')
      .setFontColor('#ffffff');
    sheet.setFrozenRows(1);
    sheet.autoResizeColumns(1, headers.length);
  }
  return sheet;
}

function letterConfig_(type) {
  const key = String(type || '').toLowerCase();
  if (!LETTER_SHEETS[key]) throw new Error('Jenis surat harus masuk atau keluar.');
  return LETTER_SHEETS[key];
}

function getLetterSheet_(type) {
  return getOrCreateSheet_(letterConfig_(type).name, LETTER_HEADERS);
}

function getInformationSheet_() {
  return getOrCreateSheet_('Informasi', INFO_HEADERS);
}

function listInformation_(publicOnly) {
  const sheet = getInformationSheet_();
  const lastRow = sheet.getLastRow();
  if (lastRow < 2) return [];
  const records = sheet.getRange(2, 1, lastRow - 1, INFO_HEADERS.length).getValues()
    .filter(function(row) { return String(row[0] || '').trim() !== ''; })
    .map(informationRowToRecord_);
  return publicOnly ? records.filter(function(record) { return record.status === 'Tampil'; }) : records;
}

function createInformation_(payload) {
  const clean = validateInformation_(payload);
  const now = new Date().toISOString();
  const record = Object.assign({ id: Utilities.getUuid(), createdAt: now, updatedAt: now }, clean);
  return withLock_(function() {
    getInformationSheet_().appendRow(informationRecordToRow_(record));
    return record;
  });
}

function updateInformation_(payload) {
  const id = String(payload.id || '').trim();
  if (!id) throw new Error('ID informasi wajib diisi untuk update.');
  const clean = validateInformation_(payload);
  return withLock_(function() {
    const sheet = getInformationSheet_();
    const rowNumber = findRowById_(sheet, id);
    if (!rowNumber) throw new Error('Informasi dengan ID tersebut tidak ditemukan.');
    const oldRecord = informationRowToRecord_(sheet.getRange(rowNumber, 1, 1, INFO_HEADERS.length).getValues()[0]);
    const record = Object.assign({}, clean, {
      id: id,
      createdAt: oldRecord.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString()
    });
    sheet.getRange(rowNumber, 1, 1, INFO_HEADERS.length).setValues([informationRecordToRow_(record)]);
    return record;
  });
}

function deleteInformation_(payload) {
  const id = String(payload.id || '').trim();
  if (!id) throw new Error('ID informasi wajib diisi untuk delete.');
  return withLock_(function() {
    const sheet = getInformationSheet_();
    const rowNumber = findRowById_(sheet, id);
    if (!rowNumber) throw new Error('Informasi dengan ID tersebut tidak ditemukan.');
    sheet.deleteRow(rowNumber);
    return { id: id, deleted: true };
  });
}

function validateInformation_(payload) {
  const record = {
    judul: cleanText_(payload.judul, 160),
    isi: cleanText_(payload.isi, 1000),
    gambar: cleanText_(payload.gambar, 1000),
    tautan: cleanText_(payload.tautan, 1000),
    status: cleanText_(payload.status || 'Tampil', 30)
  };
  if (record.judul.length < 2) throw new Error('Judul informasi wajib diisi.');
  if (record.isi.length < 2) throw new Error('Isi informasi wajib diisi.');
  if (record.gambar && !/^https?:\/\//i.test(record.gambar)) throw new Error('Link gambar harus diawali http:// atau https://.');
  if (record.tautan && !/^https?:\/\//i.test(record.tautan)) throw new Error('Tautan informasi harus diawali http:// atau https://.');
  if (['Tampil', 'Sembunyikan'].indexOf(record.status) === -1) {
    throw new Error('Status informasi harus Tampil atau Sembunyikan.');
  }
  return record;
}

function informationRowToRecord_(row) {
  return {
    id: String(row[0] || ''),
    createdAt: dateToIso_(row[1]),
    updatedAt: dateToIso_(row[2]),
    judul: String(row[3] || ''),
    isi: String(row[4] || ''),
    gambar: String(row[5] || ''),
    tautan: String(row[6] || ''),
    status: String(row[7] || 'Tampil')
  };
}

function informationRecordToRow_(record) {
  return [record.id, record.createdAt, record.updatedAt, record.judul, record.isi, record.gambar, record.tautan, record.status];
}

function listLetters_(type) {
  const sheet = getLetterSheet_(type);
  const lastRow = sheet.getLastRow();
  if (lastRow < 2) return [];
  return sheet.getRange(2, 1, lastRow - 1, LETTER_HEADERS.length).getValues()
    .filter(function(row) { return String(row[0] || '').trim() !== ''; })
    .map(letterRowToRecord_);
}

function listPublicLetters_(type) {
  return listLetters_(type).map(function(record) {
    return {
      nomorSurat: record.nomorSurat,
      tanggalSurat: record.tanggalSurat,
      kategori: record.kategori,
      status: record.status
    };
  });
}

function createLetter_(payload) {
  const type = String(payload.type || '').toLowerCase();
  letterConfig_(type);
  const clean = validateLetter_(type, payload);
  const now = new Date().toISOString();
  const record = Object.assign({ id: Utilities.getUuid(), createdAt: now, updatedAt: now }, clean);
  return withLock_(function() {
    getLetterSheet_(type).appendRow(letterRecordToRow_(record));
    return record;
  });
}

function updateLetter_(payload) {
  const type = String(payload.type || '').toLowerCase();
  letterConfig_(type);
  const id = String(payload.id || '').trim();
  if (!id) throw new Error('ID surat wajib diisi untuk update.');
  const clean = validateLetter_(type, payload);
  return withLock_(function() {
    const sheet = getLetterSheet_(type);
    const rowNumber = findRowById_(sheet, id);
    if (!rowNumber) throw new Error('Surat dengan ID tersebut tidak ditemukan.');
    const oldRecord = letterRowToRecord_(sheet.getRange(rowNumber, 1, 1, LETTER_HEADERS.length).getValues()[0]);
    const record = Object.assign({}, clean, {
      id: id,
      createdAt: oldRecord.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString()
    });
    sheet.getRange(rowNumber, 1, 1, LETTER_HEADERS.length).setValues([letterRecordToRow_(record)]);
    return record;
  });
}

function deleteLetter_(payload) {
  const type = String(payload.type || '').toLowerCase();
  letterConfig_(type);
  const id = String(payload.id || '').trim();
  if (!id) throw new Error('ID surat wajib diisi untuk delete.');
  return withLock_(function() {
    const sheet = getLetterSheet_(type);
    const rowNumber = findRowById_(sheet, id);
    if (!rowNumber) throw new Error('Surat dengan ID tersebut tidak ditemukan.');
    sheet.deleteRow(rowNumber);
    return { id: id, type: type, deleted: true };
  });
}

function validateLetter_(type, payload) {
  const config = letterConfig_(type);
  const record = {
    nomorSurat: cleanText_(payload.nomorSurat, 100),
    tanggalSurat: cleanDate_(payload.tanggalSurat),
    tanggalProses: cleanDate_(payload.tanggalProses),
    pihak: cleanText_(payload.pihak, 160),
    perihal: cleanText_(payload.perihal, 240),
    kategori: cleanText_(payload.kategori || 'Umum', 60),
    status: cleanText_(payload.status || config.statuses[0], 30),
    disposisi: cleanText_(payload.disposisi, 160),
    keterangan: cleanText_(payload.keterangan, 1000),
    fileLink: cleanText_(payload.fileLink, 1000)
  };
  if (!record.nomorSurat) throw new Error('Nomor surat wajib diisi.');
  if (!record.tanggalSurat) throw new Error('Tanggal surat wajib diisi dengan format YYYY-MM-DD.');
  if (payload.tanggalProses && !record.tanggalProses) throw new Error('Tanggal terima/kirim tidak valid.');
  if (record.pihak.length < 2) throw new Error((type === 'masuk' ? 'Pengirim' : 'Penerima') + ' wajib diisi.');
  if (record.perihal.length < 2) throw new Error('Perihal wajib diisi.');
  if (!record.kategori) throw new Error('Kategori wajib diisi.');
  if (config.statuses.indexOf(record.status) === -1) {
    throw new Error('Status surat harus salah satu dari: ' + config.statuses.join(', ') + '.');
  }
  if (record.fileLink && !/^https?:\/\//i.test(record.fileLink)) {
    throw new Error('Link file harus diawali http:// atau https://.');
  }
  return record;
}

function cleanDate_(value) {
  const text = cleanText_(value, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) return '';
  const parsed = new Date(text + 'T00:00:00Z');
  return isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== text ? '' : text;
}

function letterRowToRecord_(row) {
  return {
    id: String(row[0] || ''),
    createdAt: dateToIso_(row[1]),
    updatedAt: dateToIso_(row[2]),
    nomorSurat: String(row[3] || ''),
    tanggalSurat: dateToDateOnly_(row[4]),
    tanggalProses: dateToDateOnly_(row[5]),
    pihak: String(row[6] || ''),
    perihal: String(row[7] || ''),
    kategori: String(row[8] || 'Umum'),
    status: String(row[9] || ''),
    disposisi: String(row[10] || ''),
    keterangan: String(row[11] || ''),
    fileLink: String(row[12] || '')
  };
}

function letterRecordToRow_(record) {
  return [
    record.id, record.createdAt, record.updatedAt, record.nomorSurat,
    record.tanggalSurat, record.tanggalProses, record.pihak, record.perihal,
    record.kategori, record.status, record.disposisi, record.keterangan, record.fileLink
  ];
}

function dateToDateOnly_(value) {
  if (!value) return '';
  if (Object.prototype.toString.call(value) === '[object Date]') return value.toISOString().slice(0, 10);
  const text = String(value);
  if (/^\d{4}-\d{2}-\d{2}/.test(text)) return text.slice(0, 10);
  const parsed = new Date(text);
  return isNaN(parsed.getTime()) ? '' : parsed.toISOString().slice(0, 10);
}

function listRecords_() {
  const sheet = getSheet_();
  const lastRow = sheet.getLastRow();
  if (lastRow < 2) return [];

  const values = sheet.getRange(2, 1, lastRow - 1, HEADERS.length).getValues();
  return values
    .filter(function(row) { return String(row[0] || '').trim() !== ''; })
    .map(rowToRecord_);
}

function createRecord_(payload) {
  const clean = validateRecord_(payload);
  const now = new Date();
  const record = {
    id: Utilities.getUuid(),
    createdAt: now.toISOString(),
    updatedAt: now.toISOString(),
    name: clean.name,
    category: clean.category,
    status: clean.status,
    amount: clean.amount,
    note: clean.note
  };

  return withLock_(function() {
    const sheet = getSheet_();
    sheet.appendRow(recordToRow_(record));
    return record;
  });
}

function updateRecord_(payload) {
  const id = String(payload.id || '').trim();
  if (!id) throw new Error('ID data wajib diisi untuk update.');
  const clean = validateRecord_(payload);

  return withLock_(function() {
    const sheet = getSheet_();
    const rowNumber = findRowById_(sheet, id);
    if (!rowNumber) throw new Error('Data dengan ID tersebut tidak ditemukan.');

    const oldValues = sheet.getRange(rowNumber, 1, 1, HEADERS.length).getValues()[0];
    const oldRecord = rowToRecord_(oldValues);
    const record = {
      id: id,
      createdAt: oldRecord.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      name: clean.name,
      category: clean.category,
      status: clean.status,
      amount: clean.amount,
      note: clean.note
    };

    sheet.getRange(rowNumber, 1, 1, HEADERS.length).setValues([recordToRow_(record)]);
    return record;
  });
}

function deleteRecord_(payload) {
  const id = String(payload.id || '').trim();
  if (!id) throw new Error('ID data wajib diisi untuk delete.');

  return withLock_(function() {
    const sheet = getSheet_();
    const rowNumber = findRowById_(sheet, id);
    if (!rowNumber) throw new Error('Data dengan ID tersebut tidak ditemukan.');
    sheet.deleteRow(rowNumber);
    return { id: id, deleted: true };
  });
}

function importRecords_(payload) {
  const records = Array.isArray(payload.records) ? payload.records : [];
  if (!records.length) throw new Error('Tidak ada data import yang dikirim.');
  if (records.length > MAX_IMPORT_PER_REQUEST) {
    throw new Error('Import maksimal ' + MAX_IMPORT_PER_REQUEST + ' baris per permintaan.');
  }

  const now = new Date().toISOString();
  const rows = records.map(function(item) {
    const clean = validateRecord_(item);
    return recordToRow_({
      id: Utilities.getUuid(),
      createdAt: now,
      updatedAt: now,
      name: clean.name,
      category: clean.category,
      status: clean.status,
      amount: clean.amount,
      note: clean.note
    });
  });

  return withLock_(function() {
    const sheet = getSheet_();
    sheet.getRange(sheet.getLastRow() + 1, 1, rows.length, HEADERS.length).setValues(rows);
    return { imported: rows.length };
  });
}

function validateRecord_(payload) {
  const name = cleanText_(payload.name, 120);
  const category = cleanText_(payload.category || 'Umum', 60);
  const status = cleanText_(payload.status || 'Aktif', 30);
  const note = cleanText_(payload.note, 1000);
  const amount = Number(payload.amount === '' || payload.amount == null ? 0 : payload.amount);

  if (name.length < 2) throw new Error('Nama wajib diisi, minimal 2 karakter.');
  if (!category) throw new Error('Kategori wajib diisi.');
  if (ALLOWED_STATUS.indexOf(status) === -1) {
    throw new Error('Status harus salah satu dari: ' + ALLOWED_STATUS.join(', ') + '.');
  }
  if (!isFinite(amount) || amount < 0) throw new Error('Jumlah harus berupa angka 0 atau lebih.');

  return { name: name, category: category, status: status, amount: amount, note: note };
}

function cleanText_(value, maxLength) {
  return String(value == null ? '' : value).trim().slice(0, maxLength);
}

function findRowById_(sheet, id) {
  const lastRow = sheet.getLastRow();
  if (lastRow < 2) return 0;
  const ids = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
  for (let i = 0; i < ids.length; i++) {
    if (String(ids[i][0]) === String(id)) return i + 2;
  }
  return 0;
}

function rowToRecord_(row) {
  return {
    id: String(row[0] || ''),
    createdAt: dateToIso_(row[1]),
    updatedAt: dateToIso_(row[2]),
    name: String(row[3] || ''),
    category: String(row[4] || 'Umum'),
    status: String(row[5] || 'Aktif'),
    amount: Number(row[6]) || 0,
    note: String(row[7] || '')
  };
}

function recordToRow_(record) {
  return [
    record.id,
    record.createdAt,
    record.updatedAt,
    record.name,
    record.category,
    record.status,
    record.amount,
    record.note
  ];
}

function dateToIso_(value) {
  if (!value) return '';
  if (Object.prototype.toString.call(value) === '[object Date]') return value.toISOString();
  const parsed = new Date(value);
  return isNaN(parsed.getTime()) ? String(value) : parsed.toISOString();
}

function withLock_(callback) {
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    return callback();
  } finally {
    lock.releaseLock();
  }
}

function sanitizeCallback_(callback) {
  const value = String(callback || '');
  return /^[A-Za-z_$][A-Za-z0-9_$]*$/.test(value) ? value : '';
}

function output_(data, callback) {
  const json = JSON.stringify(data);
  if (callback) {
    return ContentService
      .createTextOutput(callback + '(' + json + ');')
      .setMimeType(ContentService.MimeType.JAVASCRIPT);
  }
  return ContentService
    .createTextOutput(json)
    .setMimeType(ContentService.MimeType.JSON);
}
