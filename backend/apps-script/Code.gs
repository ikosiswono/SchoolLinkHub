/**
 * School LinkHub & Drive Portal — Google Apps Script Database Backend
 * Menyimpan seluruh data Profile, Categories, Links, Analytics, Logs, dan Appearance
 * ke dalam Google Sheets secara otomatis.
 *
 * Cara Publish (Gratis, Tanpa Server Tambahan):
 * 1. Buka https://script.google.com -> New Project (atau dari Google Sheets: Extensions -> Apps Script)
 * 2. Hapus kode default, tempel seluruh isi file Code.gs ini, lalu Save (Ctrl+S).
 * 3. Klik Deploy -> New deployment -> Type: Web app
 *    - Execute as: Me (akun Anda)
 *    - Who has access: Anyone
 * 4. Klik Deploy, izinkan akses Google Sheets, lalu salin URL Web App (/exec).
 * 5. Tempel URL tersebut di menu Settings -> Konektor Backend pada School LinkHub.
 */

// Opsional: isi token rahasia jika ingin membatasi akses tulis/baca, lalu samakan dengan kolom API Key di Settings.
var EXPECTED_TOKEN = '';
var SPREADSHEET_TITLE = 'Database School LinkHub & Drive Portal';
var MEDIA_ROOT_FOLDER_ID = '1FYkt9mJt9RHt3BlmdRYLxnWX596beUdr';

var SHEET_CONFIG = 'Config';
var SHEET_CATEGORIES = 'Categories';
var SHEET_LINKS = 'Links';
var SHEET_LOGS = 'Logs';
var SHEET_USERS = 'Users';
var SHEET_MEDIA = 'UserMedia';

function doGet(e) {
  try {
    var params = (e && e.parameter) || {};
    if (!isAuthorized_(params.token)) {
      return jsonResponse_({ ok: false, error: 'Unauthorized: token tidak cocok.' });
    }

    var action = params.action || 'fetch';
    var ss = getOrCreateSpreadsheet_();

    if (action === 'ping') {
      return jsonResponse_({
        ok: true,
        message: 'Terhubung ke Google Apps Script DB (' + ss.getName() + ')',
        spreadsheetUrl: ss.getUrl(),
        spreadsheetName: ss.getName(),
        timestamp: new Date().toISOString(),
      });
    }

    if (action === 'fetchPublic') {
      var publicState = readPublicState_(ss, params.portal || '');
      return jsonResponse_({
        ok: true,
        publicOnly: true,
        spreadsheetUrl: ss.getUrl(),
        spreadsheetName: ss.getName(),
        hasData: publicState.links.length > 0 || publicState.hasRegisteredAdmin,
        data: publicState,
      });
    }

    var state = readFullState_(ss, params.userEmail || '');
    return jsonResponse_({
      ok: true,
      spreadsheetUrl: ss.getUrl(),
      spreadsheetName: ss.getName(),
      hasData: state.links.length > 0 || Boolean(state.profile),
      data: state,
    });
  } catch (err) {
    return jsonResponse_({ ok: false, error: err.message || String(err) });
  }
}

function doPost(e) {
  var lock = LockService.getScriptLock();
  var locked = lock.tryLock(10000);
  if (!locked) {
    return jsonResponse_({ ok: false, error: 'Server sibuk, coba ulangi sebentar lagi.' });
  }

  try {
    var rawBody = (e && e.postData && e.postData.contents) || '{}';
    var body = JSON.parse(rawBody);
    var token = body.token || (e && e.parameter && e.parameter.token) || '';

    if (!isAuthorized_(token)) {
      return jsonResponse_({ ok: false, error: 'Unauthorized: token tidak cocok.' });
    }

    var action = body.action || 'fetch';
    var payload = body.payload || {};
    var ss = getOrCreateSpreadsheet_();

    if (action === 'fetch') {
      return jsonResponse_({
        ok: true,
        spreadsheetUrl: ss.getUrl(),
        data: readFullState_(ss, payload.userEmail || ''),
      });
    }

    if (action === 'fetchPublic') {
      return jsonResponse_({
        ok: true,
        publicOnly: true,
        spreadsheetUrl: ss.getUrl(),
        data: readPublicState_(ss, payload.portalSlug || ''),
      });
    }

    if (action === 'syncAll' || action === 'resetData') {
      var targetState = payload.state || payload;
      var syncEmail = payload.userEmail || (targetState.profile && targetState.profile.registeredEmail) || '';
      writeFullState_(ss, targetState, syncEmail);
      return jsonResponse_({
        ok: true,
        message: action === 'resetData' ? 'Data Spreadsheet direset.' : 'Semua data tersinkronisasi.',
        spreadsheetUrl: ss.getUrl(),
        syncedAt: new Date().toISOString(),
      });
    }

    if (action === 'saveLink') {
      var savedLink = upsertLinkRow_(ss, payload.link, payload.userEmail || '');
      return jsonResponse_({ ok: true, link: savedLink, syncedAt: new Date().toISOString() });
    }

    if (action === 'deleteLink') {
      deleteLinkRow_(ss, payload.id, payload.userEmail || '');
      return jsonResponse_({ ok: true, syncedAt: new Date().toISOString() });
    }

    if (action === 'reorderLinks') {
      if (Array.isArray(payload.links)) {
        writeLinksSheetScoped_(ss, payload.links, payload.userEmail || '');
      }
      return jsonResponse_({ ok: true, syncedAt: new Date().toISOString() });
    }

    if (action === 'updateProfile') {
      var savedProf = updateUserProfile_(ss, payload.profile, payload.userEmail || '');
      return jsonResponse_({ ok: true, profile: savedProf, syncedAt: new Date().toISOString() });
    }

    if (action === 'uploadProfileMedia') {
      var mediaRes = uploadProfileMedia_(ss, payload);
      return jsonResponse_(mediaRes);
    }

    if (action === 'updateAppearance') {
      upsertConfigKey_(ss, 'appearance', payload.appearance);
      return jsonResponse_({ ok: true, syncedAt: new Date().toISOString() });
    }

    if (action === 'saveCategories') {
      writeCategoriesSheet_(ss, payload.categories || []);
      return jsonResponse_({ ok: true, syncedAt: new Date().toISOString() });
    }

    if (action === 'register') {
      var regRes = registerUser_(ss, payload);
      return jsonResponse_(regRes);
    }

    if (action === 'login') {
      var loginRes = loginUser_(ss, payload);
      return jsonResponse_(loginRes);
    }

    if (action === 'trackClick') {
      trackClickRow_(
        ss,
        payload.id,
        payload.source || 'Portal',
        Boolean(payload.isNewVisitor),
        Boolean(payload.isUniqueLinkClick)
      );
      return jsonResponse_({ ok: true, syncedAt: new Date().toISOString() });
    }

    return jsonResponse_({ ok: false, error: 'Action tidak dikenal: ' + action });
  } catch (err) {
    return jsonResponse_({ ok: false, error: err.message || String(err) });
  } finally {
    lock.releaseLock();
  }
}

/**
 * Jalankan fungsi ini manual dari editor Apps Script jika ingin menguji pembuatan Spreadsheet.
 */
function setupDatabase() {
  var ss = getOrCreateSpreadsheet_();
  Logger.log('Spreadsheet siap digunakan: ' + ss.getUrl());
  return ss.getUrl();
}

/**
 * Opsional: simpan token keamanan di Script Properties jika tidak ingin menaruhnya langsung di EXPECTED_TOKEN.
 */
function setSecurityToken(newToken) {
  PropertiesService.getScriptProperties().setProperty('API_TOKEN', String(newToken || '').trim());
  Logger.log('API_TOKEN diperbarui.');
}

function isAuthorized_(token) {
  var propToken = '';
  try {
    propToken = PropertiesService.getScriptProperties().getProperty('API_TOKEN') || '';
  } catch (e) {
    propToken = '';
  }
  var required = propToken || EXPECTED_TOKEN;
  if (!required) return true;
  return String(token || '') === String(required);
}

function jsonResponse_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(
    ContentService.MimeType.JSON
  );
}

function getOrCreateSpreadsheet_() {
  var active = SpreadsheetApp.getActiveSpreadsheet();
  if (active) {
    ensureSheets_(active);
    return active;
  }

  var props = PropertiesService.getScriptProperties();
  var savedId = props.getProperty('SPREADSHEET_ID');
  if (savedId) {
    try {
      var existing = SpreadsheetApp.openById(savedId);
      ensureSheets_(existing);
      return existing;
    } catch (e) {
      // Buat ulang jika file lama dihapus
    }
  }

  var created = SpreadsheetApp.create(SPREADSHEET_TITLE);
  props.setProperty('SPREADSHEET_ID', created.getId());
  ensureSheets_(created);
  return created;
}

function ensureSheets_(ss) {
  ensureSheetWithHeaders_(ss, SHEET_CONFIG, ['key', 'value_json', 'updatedAt']);
  ensureSheetWithHeaders_(ss, SHEET_CATEGORIES, ['id', 'name', 'description', 'theme', 'iconName']);
  ensureSheetWithHeaders_(ss, SHEET_LINKS, [
    'sortOrder',
    'id',
    'title',
    'subtitle',
    'url',
    'category',
    'theme',
    'iconName',
    'thumbnailUrl',
    'linkType',
    'customBadge',
    'visible',
    'pinned',
    'clicks',
    'tags_json',
    'createdAt',
    'ownerEmail',
    'ownerName',
  ]);
  ensureSheetWithHeaders_(ss, SHEET_LOGS, [
    'id',
    'linkTitle',
    'action',
    'time',
    'source',
    'timestamp',
  ]);
  ensureSheetWithHeaders_(ss, SHEET_USERS, [
    'id',
    'googleEmail',
    'fullName',
    'role',
    'institution',
    'location',
    'passwordHash',
    'verified',
    'registeredAt',
    'lastLoginAt',
    'status',
    'tagline',
    'publicSlug',
    'avatarUrl',
    'bannerUrl',
    'driveFolderId',
    'driveFolderName',
    'socials_json',
  ]);
  ensureSheetWithHeaders_(ss, SHEET_MEDIA, [
    'id',
    'userId',
    'googleEmail',
    'fullName',
    'mediaType',
    'folderId',
    'folderName',
    'fileId',
    'fileName',
    'driveFileUrl',
    'displayImageUrl',
    'mimeType',
    'sizeBytes',
    'status',
    'uploadedAt',
  ]);

  var defaultSheet = ss.getSheetByName('Sheet1');
  if (defaultSheet && ss.getSheets().length > 1 && defaultSheet.getLastRow() === 0) {
    ss.deleteSheet(defaultSheet);
  }
}

function ensureSheetWithHeaders_(ss, name, headers) {
  var sheet = ss.getSheetByName(name);
  if (!sheet) {
    sheet = ss.insertSheet(name);
  }
  if (sheet.getLastRow() === 0) {
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
    sheet.getRange(1, 1, 1, headers.length).setFontWeight('bold');
    sheet.setFrozenRows(1);
  } else if (sheet.getLastColumn() < headers.length) {
    var existingCols = sheet.getLastColumn();
    var missingHeaders = headers.slice(existingCols);
    if (missingHeaders.length > 0) {
      var missingRange = sheet.getRange(1, existingCols + 1, 1, missingHeaders.length);
      missingRange.setValues([missingHeaders]);
      missingRange.setFontWeight('bold');
    }
  }
  return sheet;
}

function readConfigMap_(ss) {
  var sheet = ss.getSheetByName(SHEET_CONFIG);
  var lastRow = sheet.getLastRow();
  var map = {};
  if (lastRow < 2) return map;

  var rows = sheet.getRange(2, 1, lastRow - 1, 2).getValues();
  for (var i = 0; i < rows.length; i++) {
    var k = String(rows[i][0] || '').trim();
    if (!k) continue;
    try {
      map[k] = JSON.parse(rows[i][1]);
    } catch (e) {
      map[k] = rows[i][1];
    }
  }
  return map;
}

function upsertConfigKey_(ss, key, value) {
  var sheet = ss.getSheetByName(SHEET_CONFIG);
  var lastRow = sheet.getLastRow();
  var serialized = JSON.stringify(value);
  var now = new Date().toISOString();

  if (lastRow >= 2) {
    var keys = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
    for (var i = 0; i < keys.length; i++) {
      if (String(keys[i][0]) === key) {
        sheet.getRange(i + 2, 2, 1, 2).setValues([[serialized, now]]);
        return;
      }
    }
  }
  sheet.appendRow([key, serialized, now]);
}

function readCategoriesSheet_(ss) {
  var sheet = ss.getSheetByName(SHEET_CATEGORIES);
  var lastRow = sheet.getLastRow();
  if (lastRow < 2) return [];
  var rows = sheet.getRange(2, 1, lastRow - 1, 5).getValues();
  var result = [];
  for (var i = 0; i < rows.length; i++) {
    if (!rows[i][0] && !rows[i][1]) continue;
    result.push({
      id: String(rows[i][0]),
      name: String(rows[i][1]),
      description: String(rows[i][2] || ''),
      theme: String(rows[i][3] || 'blue'),
      iconName: String(rows[i][4] || 'FolderOpen'),
    });
  }
  return result;
}

function writeCategoriesSheet_(ss, categories) {
  var sheet = ss.getSheetByName(SHEET_CATEGORIES);
  var lastRow = sheet.getLastRow();
  if (lastRow >= 2) {
    sheet.getRange(2, 1, lastRow - 1, 5).clearContent();
  }
  if (!categories || categories.length === 0) return;

  var rows = [];
  for (var i = 0; i < categories.length; i++) {
    var c = categories[i];
    rows.push([c.id || c.name, c.name, c.description || '', c.theme || 'blue', c.iconName || 'FolderOpen']);
  }
  sheet.getRange(2, 1, rows.length, 5).setValues(rows);
}

function readLinksSheet_(ss) {
  var sheet = ss.getSheetByName(SHEET_LINKS);
  var lastRow = sheet.getLastRow();
  if (lastRow < 2) return [];

  var numCols = Math.max(16, Math.min(18, sheet.getLastColumn() || 16));
  var rows = sheet.getRange(2, 1, lastRow - 1, numCols).getValues();
  rows.sort(function (a, b) {
    return (Number(a[0]) || 0) - (Number(b[0]) || 0);
  });

  var result = [];
  for (var i = 0; i < rows.length; i++) {
    var r = rows[i];
    if (!r[1]) continue;
    var tags = [];
    try {
      tags = JSON.parse(r[14] || '[]');
    } catch (e) {
      tags = [];
    }
    result.push({
      id: String(r[1]),
      title: String(r[2] || ''),
      subtitle: String(r[3] || ''),
      url: String(r[4] || ''),
      category: String(r[5] || 'Website & Layanan'),
      theme: String(r[6] || 'blue'),
      iconName: String(r[7] || 'Globe'),
      thumbnailUrl: String(r[8] || ''),
      linkType: String(r[9] || 'website'),
      customBadge: String(r[10] || ''),
      visible: r[11] === true || String(r[11]).toLowerCase() === 'true',
      pinned: r[12] === true || String(r[12]).toLowerCase() === 'true',
      clicks: Number(r[13]) || 0,
      tags: Array.isArray(tags) ? tags : [],
      createdAt: String(r[15] || ''),
      ownerEmail: numCols >= 17 ? String(r[16] || '') : '',
      ownerName: numCols >= 18 ? String(r[17] || '') : '',
    });
  }
  return result;
}

function linkToRow_(link, sortOrder) {
  return [
    sortOrder,
    link.id,
    link.title || '',
    link.subtitle || '',
    link.url || '',
    link.category || 'Website & Layanan',
    link.theme || 'blue',
    link.iconName || 'Globe',
    link.thumbnailUrl || '',
    link.linkType || 'website',
    link.customBadge || '',
    Boolean(link.visible),
    Boolean(link.pinned),
    Number(link.clicks) || 0,
    JSON.stringify(Array.isArray(link.tags) ? link.tags : []),
    link.createdAt || new Date().toISOString(),
    link.ownerEmail || '',
    link.ownerName || '',
  ];
}

function writeLinksSheet_(ss, links) {
  var sheet = ss.getSheetByName(SHEET_LINKS);
  var lastRow = sheet.getLastRow();
  var clearCols = Math.max(18, sheet.getLastColumn() || 18);
  if (lastRow >= 2) {
    sheet.getRange(2, 1, lastRow - 1, clearCols).clearContent();
  }
  if (!links || links.length === 0) return;

  var rows = [];
  for (var i = 0; i < links.length; i++) {
    rows.push(linkToRow_(links[i], i + 1));
  }
  sheet.getRange(2, 1, rows.length, 18).setValues(rows);
}

function writeLinksSheetScoped_(ss, scopedLinks, userEmail) {
  var email = String(userEmail || '').trim().toLowerCase();
  if (!email) {
    writeLinksSheet_(ss, scopedLinks);
    return;
  }

  var existingAll = readLinksSheet_(ss);
  var primary = findPrimaryUser_(ss);
  var isPrimary = primary && primary.googleEmail === email;
  var keptOther = [];

  for (var i = 0; i < existingAll.length; i++) {
    var item = existingAll[i];
    var owner = String(item.ownerEmail || '').trim().toLowerCase();
    var belongsToCaller = owner === email || (isPrimary && !owner);
    if (!belongsToCaller) {
      keptOther.push(item);
    }
  }

  var merged = [];
  for (var j = 0; j < scopedLinks.length; j++) {
    var sl = scopedLinks[j];
    merged.push(
      Object.assign
        ? Object.assign({}, sl, { ownerEmail: sl.ownerEmail || email })
        : (function (src) {
            var copy = {};
            for (var k in src) copy[k] = src[k];
            copy.ownerEmail = src.ownerEmail || email;
            return copy;
          })(sl)
    );
  }
  for (var m = 0; m < keptOther.length; m++) {
    merged.push(keptOther[m]);
  }
  writeLinksSheet_(ss, merged);
}

function upsertLinkRow_(ss, link, callerEmail) {
  if (!link || !link.id) return null;
  var email = String(callerEmail || link.ownerEmail || '').trim().toLowerCase();
  var prepared = {};
  for (var k in link) prepared[k] = link[k];
  if (email && !prepared.ownerEmail) {
    prepared.ownerEmail = email;
  }
  if (email && !prepared.ownerName) {
    var ownerUser = findUserByEmail_(ss, email);
    if (ownerUser && ownerUser.fullName) {
      prepared.ownerName = ownerUser.fullName;
    }
  }

  var sheet = ss.getSheetByName(SHEET_LINKS);
  var lastRow = sheet.getLastRow();
  var primary = findPrimaryUser_(ss);
  var isPrimary = primary && email && primary.googleEmail === email;

  if (lastRow >= 2) {
    var numCols = Math.max(16, Math.min(18, sheet.getLastColumn() || 16));
    var rows = sheet.getRange(2, 1, lastRow - 1, numCols).getValues();
    for (var i = 0; i < rows.length; i++) {
      if (String(rows[i][1]) === String(prepared.id)) {
        var existingOwner = numCols >= 17 ? String(rows[i][16] || '').trim().toLowerCase() : '';
        if (existingOwner && email && existingOwner !== email && !isPrimary) {
          throw new Error('Tidak memiliki izin mengubah tautan milik pengguna lain.');
        }
        if (existingOwner && !prepared.ownerEmail) {
          prepared.ownerEmail = existingOwner;
        }
        var existingOrder = rows[i][0] || i + 1;
        sheet.getRange(i + 2, 1, 1, 18).setValues([linkToRow_(prepared, existingOrder)]);
        return prepared;
      }
    }
  }
  sheet.appendRow(linkToRow_(prepared, lastRow));
  return prepared;
}

function deleteLinkRow_(ss, linkId, callerEmail) {
  if (!linkId) return;
  var email = String(callerEmail || '').trim().toLowerCase();
  var sheet = ss.getSheetByName(SHEET_LINKS);
  var lastRow = sheet.getLastRow();
  if (lastRow < 2) return;
  var numCols = Math.max(16, Math.min(18, sheet.getLastColumn() || 16));
  var rows = sheet.getRange(2, 1, lastRow - 1, numCols).getValues();
  var primary = findPrimaryUser_(ss);
  var isPrimary = primary && email && primary.googleEmail === email;

  for (var i = rows.length - 1; i >= 0; i--) {
    if (String(rows[i][1]) === String(linkId)) {
      var existingOwner = numCols >= 17 ? String(rows[i][16] || '').trim().toLowerCase() : '';
      if (existingOwner && email && existingOwner !== email && !isPrimary) {
        throw new Error('Tidak memiliki izin menghapus tautan milik pengguna lain.');
      }
      sheet.deleteRow(i + 2);
    }
  }
}

function readLogsSheet_(ss) {
  var sheet = ss.getSheetByName(SHEET_LOGS);
  var lastRow = sheet.getLastRow();
  if (lastRow < 2) return [];
  var count = Math.min(12, lastRow - 1);
  var rows = sheet.getRange(2, 1, count, 6).getValues();
  var logs = [];
  for (var i = 0; i < rows.length; i++) {
    if (!rows[i][0]) continue;
    logs.push({
      id: String(rows[i][0]),
      linkTitle: String(rows[i][1] || ''),
      action: String(rows[i][2] || 'Dibuka'),
      time: String(rows[i][3] || ''),
      source: String(rows[i][4] || 'Portal'),
    });
  }
  return logs;
}

function writeLogsSheet_(ss, logs) {
  var sheet = ss.getSheetByName(SHEET_LOGS);
  var lastRow = sheet.getLastRow();
  if (lastRow >= 2) {
    sheet.getRange(2, 1, lastRow - 1, 6).clearContent();
  }
  if (!logs || logs.length === 0) return;
  var sliced = logs.slice(0, 20);
  var rows = [];
  for (var i = 0; i < sliced.length; i++) {
    var l = sliced[i];
    rows.push([
      l.id || 'log-' + i,
      l.linkTitle || '',
      l.action || 'Dibuka',
      l.time || '',
      l.source || 'Portal',
      new Date().toISOString(),
    ]);
  }
  sheet.getRange(2, 1, rows.length, 6).setValues(rows);
}

function trackClickRow_(ss, linkId, sourceLabel, isNewVisitor, isUniqueLinkClick) {
  var sheet = ss.getSheetByName(SHEET_LINKS);
  var lastRow = sheet.getLastRow();
  var title = 'Tautan Sekolah';
  var totalLinkClicks = 0;

  if (lastRow >= 2) {
    var data = sheet.getRange(2, 2, lastRow - 1, 13).getValues();
    for (var i = 0; i < data.length; i++) {
      var rowClicks = Number(data[i][12]) || 0;
      if (String(data[i][0]) === String(linkId)) {
        title = String(data[i][1] || title);
        rowClicks = rowClicks + 1;
        sheet.getRange(i + 2, 14).setValue(rowClicks);
      }
      totalLinkClicks += rowClicks;
    }
  }

  var cfg = readConfigMap_(ss);
  var meta = cfg.analytics_meta || {
    baseTotalClicks: 0,
    visitors: 0,
    uniqueClicks: 0,
    trends: { clicks: 0, visitors: 0, unique: 0 },
    weeklySeries: [
      { day: 'Sen', clicks: 0, visitors: 0, growth: 0 },
      { day: 'Sel', clicks: 0, visitors: 0, growth: 0 },
      { day: 'Rab', clicks: 0, visitors: 0, growth: 0 },
      { day: 'Kam', clicks: 0, visitors: 0, growth: 0 },
      { day: 'Jum', clicks: 0, visitors: 0, growth: 0 },
      { day: 'Sab', clicks: 0, visitors: 0, growth: 0 },
      { day: 'Min', clicks: 0, visitors: 0, growth: 0 },
    ],
  };
  meta.baseTotalClicks = totalLinkClicks || (Number(meta.baseTotalClicks) || 0) + 1;
  if (isNewVisitor) {
    meta.visitors = (Number(meta.visitors) || 0) + 1;
  }
  if (isUniqueLinkClick) {
    meta.uniqueClicks = (Number(meta.uniqueClicks) || 0) + 1;
  }
  var dayIdx = (new Date().getDay() + 6) % 7;
  if (Array.isArray(meta.weeklySeries) && meta.weeklySeries[dayIdx]) {
    meta.weeklySeries[dayIdx].clicks = (Number(meta.weeklySeries[dayIdx].clicks) || 0) + 1;
    if (isNewVisitor) {
      meta.weeklySeries[dayIdx].visitors = (Number(meta.weeklySeries[dayIdx].visitors) || 0) + 1;
    }
  }
  upsertConfigKey_(ss, 'analytics_meta', meta);

  var nowLabel = Utilities.formatDate(new Date(), 'Asia/Jakarta', 'HH:mm');
  var logsSheet = ss.getSheetByName(SHEET_LOGS);
  logsSheet.insertRowBefore(2);
  var newLogRange = logsSheet.getRange(2, 1, 1, 6);
  newLogRange.setValues([
    [
      'log-' + Date.now(),
      title,
      'Dibuka',
      nowLabel,
      sourceLabel || 'Portal',
      new Date().toISOString(),
    ],
  ]);
  newLogRange.setFontWeight('normal');
}

function buildUserFolderName_(fullName, email) {
  var safeName = String(fullName || 'Pengguna')
    .replace(/[\\/:*?"<>|#%]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  var safeEmail = String(email || '')
    .trim()
    .toLowerCase()
    .replace(/[\\/:*?"<>|#%]+/g, '_');
  if (!safeEmail) return safeName || 'Pengguna';
  return (safeName || 'Pengguna') + ' - ' + safeEmail;
}

function ensureUserDriveFolder_(fullName, email, existingFolderId) {
  if (typeof DriveApp === 'undefined') {
    return null;
  }

  var rootFolder = DriveApp.getFolderById(MEDIA_ROOT_FOLDER_ID);
  if (existingFolderId) {
    try {
      var existing = DriveApp.getFolderById(existingFolderId);
      if (existing && !existing.isTrashed()) {
        return {
          folder: existing,
          folderId: existing.getId(),
          folderName: existing.getName(),
        };
      }
    } catch (e) {
      // Lanjut buat folder baru jika folder lama sudah dihapus
    }
  }

  var targetName = buildUserFolderName_(fullName, email);
  var iter = rootFolder.getFoldersByName(targetName);
  while (iter.hasNext()) {
    var candidate = iter.next();
    if (!candidate.isTrashed()) {
      return {
        folder: candidate,
        folderId: candidate.getId(),
        folderName: candidate.getName(),
      };
    }
  }

  var created = rootFolder.createFolder(targetName);
  return {
    folder: created,
    folderId: created.getId(),
    folderName: created.getName(),
  };
}

function parseJsonSafe_(str, fallback) {
  if (!str) return fallback;
  try {
    return JSON.parse(str);
  } catch (e) {
    return fallback;
  }
}

function readAllUsers_(ss) {
  var sheet = ss.getSheetByName(SHEET_USERS);
  if (!sheet) return [];
  var lastRow = sheet.getLastRow();
  if (lastRow < 2) return [];

  var numCols = Math.max(11, Math.min(18, sheet.getLastColumn() || 11));
  var rows = sheet.getRange(2, 1, lastRow - 1, numCols).getValues();
  var list = [];

  for (var i = 0; i < rows.length; i++) {
    var r = rows[i];
    var email = String(r[1] || '').trim().toLowerCase();
    if (!email) continue;
    list.push({
      rowIndex: i + 2,
      id: String(r[0] || ''),
      googleEmail: email,
      fullName: String(r[2] || ''),
      role: String(r[3] || ''),
      institution: String(r[4] || ''),
      location: String(r[5] || ''),
      passwordHash: String(r[6] || ''),
      verified: r[7] === true || String(r[7]).toLowerCase() === 'true',
      registeredAt: String(r[8] || ''),
      lastLoginAt: String(r[9] || ''),
      status: String(r[10] || 'active'),
      tagline: numCols >= 12 ? String(r[11] || '') : '',
      publicSlug: numCols >= 13 ? String(r[12] || '') : '',
      avatarUrl: numCols >= 14 ? String(r[13] || '') : '',
      bannerUrl: numCols >= 15 ? String(r[14] || '') : '',
      driveFolderId: numCols >= 16 ? String(r[15] || '') : '',
      driveFolderName: numCols >= 17 ? String(r[16] || '') : '',
      socials: numCols >= 18 ? parseJsonSafe_(r[17], []) : [],
    });
  }
  return list;
}

function findUserByEmail_(ss, email) {
  var clean = String(email || '').trim().toLowerCase();
  if (!clean) return null;
  var users = readAllUsers_(ss);
  for (var i = 0; i < users.length; i++) {
    if (users[i].googleEmail === clean) return users[i];
  }
  return null;
}

function findPrimaryUser_(ss) {
  var users = readAllUsers_(ss);
  for (var i = 0; i < users.length; i++) {
    if (users[i].status === 'active') return users[i];
  }
  return users[0] || null;
}

function findUserBySlug_(ss, slug) {
  var clean = String(slug || '').trim().toLowerCase();
  if (!clean) return null;
  var users = readAllUsers_(ss);
  for (var i = 0; i < users.length; i++) {
    if (users[i].status === 'active' && String(users[i].publicSlug || '').toLowerCase() === clean) {
      return users[i];
    }
  }
  return null;
}

function isPrimaryUser_(ss, email) {
  var primary = findPrimaryUser_(ss);
  return Boolean(primary && email && primary.googleEmail === String(email || '').trim().toLowerCase());
}

function generateUniqueSlug_(ss, baseText, excludeEmail) {
  var base = String(baseText || 'portal-sekolah')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'portal-sekolah';
  var users = readAllUsers_(ss);
  var used = {};
  var excl = String(excludeEmail || '').trim().toLowerCase();

  for (var i = 0; i < users.length; i++) {
    if (excl && users[i].googleEmail === excl) continue;
    var s = String(users[i].publicSlug || '').toLowerCase();
    if (s) used[s] = true;
  }

  if (!used[base]) return base;
  var idx = 2;
  while (used[base + '-' + idx]) idx++;
  return base + '-' + idx;
}

function userToSafeClientUser_(u) {
  return {
    id: u.id,
    googleEmail: u.googleEmail,
    fullName: u.fullName,
    role: u.role,
    institution: u.institution,
    location: u.location,
    tagline: u.tagline || '',
    publicSlug: u.publicSlug || '',
    avatarUrl: u.avatarUrl || '/images/avatar-operator.jpg',
    bannerUrl: u.bannerUrl || '/images/school-banner.jpg',
    driveFolderName: u.driveFolderName || '',
    verified: Boolean(u.verified),
    registeredAt: u.registeredAt || '',
    socials: Array.isArray(u.socials) ? u.socials : [],
  };
}

function userToProfile_(u, fallbackCfgProfile) {
  var fb = fallbackCfgProfile || {};
  return {
    name: u.fullName || fb.name || 'Portal Sekolah',
    verified: Boolean(u.verified),
    role: u.role || fb.role || 'Direktori Tautan & Google Drive Sekolah',
    institution: u.institution || fb.institution || 'Portal Resmi Sekolah',
    location: u.location || fb.location || 'Indonesia',
    tagline: u.tagline || fb.tagline || 'Portal Tautan & Direktori Google Drive Sekolah',
    avatarUrl: u.avatarUrl || fb.avatarUrl || '/images/avatar-operator.jpg',
    bannerUrl: u.bannerUrl || fb.bannerUrl || '/images/school-banner.jpg',
    publicSlug: u.publicSlug || fb.publicSlug || 'portal-sekolah',
    registeredEmail: u.googleEmail,
    socials: Array.isArray(u.socials) && u.socials.length > 0 ? u.socials : (Array.isArray(fb.socials) ? fb.socials : []),
  };
}

function filterLinksForUser_(allLinks, userEmail, isPrimary) {
  var email = String(userEmail || '').trim().toLowerCase();
  if (!email) return allLinks;
  var out = [];
  for (var i = 0; i < allLinks.length; i++) {
    var l = allLinks[i];
    var owner = String(l.ownerEmail || '').trim().toLowerCase();
    if (owner === email || (isPrimary && !owner)) {
      out.push(l);
    }
  }
  return out;
}

function readFullState_(ss, userEmail) {
  var cfg = readConfigMap_(ss);
  var analyticsMeta = cfg.analytics_meta || {};
  var allLinks = readLinksSheet_(ss);
  var cleanEmail = String(userEmail || '').trim().toLowerCase();
  var targetUser = cleanEmail ? findUserByEmail_(ss, cleanEmail) : null;
  var primary = findPrimaryUser_(ss);
  var isPrimary = Boolean(targetUser && primary && primary.googleEmail === targetUser.googleEmail);

  var resolvedProfile = targetUser
    ? userToProfile_(targetUser, isPrimary ? cfg.profile : null)
    : (cfg.profile || (primary ? userToProfile_(primary, cfg.profile) : null));
  var scopedLinks = cleanEmail ? filterLinksForUser_(allLinks, cleanEmail, isPrimary) : allLinks;

  return {
    version: '3.0.0',
    hasRegisteredAdmin: countUsers_(ss) > 0,
    profile: resolvedProfile,
    categories: readCategoriesSheet_(ss),
    links: scopedLinks,
    analytics: {
      baseTotalClicks: Number(analyticsMeta.baseTotalClicks) || 0,
      visitors: Number(analyticsMeta.visitors) || 0,
      uniqueClicks: Number(analyticsMeta.uniqueClicks) || 0,
      trends: analyticsMeta.trends || { clicks: 0, visitors: 0, unique: 0 },
      weeklySeries: Array.isArray(analyticsMeta.weeklySeries) ? analyticsMeta.weeklySeries : [],
      recentLogs: readLogsSheet_(ss),
    },
    appearance: cfg.appearance || null,
    notifications: Array.isArray(cfg.notifications) ? cfg.notifications : [],
  };
}

function readPublicState_(ss, portalSlug) {
  var cfg = readConfigMap_(ss);
  var users = readAllUsers_(ss);
  var userByEmail = {};
  for (var uIdx = 0; uIdx < users.length; uIdx++) {
    userByEmail[users[uIdx].googleEmail] = users[uIdx];
  }

  var slugClean = String(portalSlug || '').trim().toLowerCase();
  var targetUser = slugClean ? findUserBySlug_(ss, slugClean) : findPrimaryUser_(ss);
  var primaryUser = findPrimaryUser_(ss);
  var rawProfile = targetUser
    ? userToProfile_(targetUser, isPrimaryUser_(ss, targetUser.googleEmail) ? cfg.profile : null)
    : (cfg.profile || null);

  var safeProfile = rawProfile
    ? {
        name: rawProfile.name || 'Portal Sekolah',
        verified: Boolean(rawProfile.verified),
        role: rawProfile.role || 'Direktori Tautan & Google Drive Sekolah',
        institution: rawProfile.institution || 'Portal Resmi Sekolah',
        location: rawProfile.location || '',
        tagline: rawProfile.tagline || '',
        avatarUrl: rawProfile.avatarUrl || '/images/avatar-operator.jpg',
        bannerUrl: rawProfile.bannerUrl || '/images/school-banner.jpg',
        publicSlug: rawProfile.publicSlug || 'portal-sekolah',
        socials: Array.isArray(rawProfile.socials) ? rawProfile.socials : [],
      }
    : null;

  var allLinks = readLinksSheet_(ss);
  var publicLinks = [];
  for (var i = 0; i < allLinks.length; i++) {
    var l = allLinks[i];
    if (!l.visible) continue;
    var linkOwnerEmail = String(l.ownerEmail || '').trim().toLowerCase();
    if (slugClean && targetUser) {
      var targetIsPrimary = primaryUser && primaryUser.googleEmail === targetUser.googleEmail;
      if (linkOwnerEmail !== targetUser.googleEmail && !(targetIsPrimary && !linkOwnerEmail)) {
        continue;
      }
    }
    var ownerRecord = linkOwnerEmail ? userByEmail[linkOwnerEmail] : null;
    publicLinks.push({
      id: l.id,
      title: l.title,
      subtitle: l.subtitle,
      url: l.url,
      category: l.category,
      theme: l.theme,
      iconName: l.iconName,
      thumbnailUrl: l.thumbnailUrl,
      linkType: l.linkType,
      customBadge: l.customBadge,
      visible: true,
      pinned: Boolean(l.pinned),
      clicks: 0,
      tags: Array.isArray(l.tags) ? l.tags : [],
      createdAt: l.createdAt,
      ownerName: l.ownerName || (ownerRecord ? ownerRecord.fullName : ''),
      ownerAvatarUrl: ownerRecord ? ownerRecord.avatarUrl : '',
      ownerSlug: ownerRecord ? ownerRecord.publicSlug : '',
    });
  }

  var rawAppearance = cfg.appearance || {};
  return {
    version: '3.0.0',
    hasRegisteredAdmin: users.length > 0,
    profile: safeProfile,
    categories: readCategoriesSheet_(ss),
    links: publicLinks,
    analytics: {
      baseTotalClicks: 0,
      visitors: 0,
      uniqueClicks: 0,
      trends: { clicks: 0, visitors: 0, unique: 0 },
      weeklySeries: [],
      recentLogs: [],
    },
    appearance: {
      darkMode: Boolean(rawAppearance.darkMode),
      cardDensity: rawAppearance.cardDensity || 'comfortable',
      glassIntensity: rawAppearance.glassIntensity || 'high',
      showClickCounts: false,
      highlightLinkId: rawAppearance.highlightLinkId || '',
    },
    notifications: [],
  };
}

function validateGoogleEmailServer_(rawEmail) {
  var email = String(rawEmail || '').trim().toLowerCase();
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
    return { ok: false, error: 'Format email tidak valid.' };
  }
  var parts = email.split('@');
  var local = parts[0];
  var domain = parts[1];

  var typoDomains = {
    'gamil.com': true,
    'gmial.com': true,
    'gnail.com': true,
    'gmal.com': true,
    'gmai.com': true,
    'gmail.con': true,
    'gmail.co': true,
    'yaho.com': true,
  };
  if (typoDomains[domain]) {
    return { ok: false, error: 'Terdeteksi salah ketik domain email (@' + domain + '). Gunakan @gmail.com yang benar.' };
  }

  var blockedNonGoogle = {
    'yahoo.com': true,
    'yahoo.co.id': true,
    'ymail.com': true,
    'outlook.com': true,
    'hotmail.com': true,
    'live.com': true,
    'msn.com': true,
    'icloud.com': true,
    'me.com': true,
    'proton.me': true,
    'protonmail.com': true,
    'yandex.com': true,
    'mailinator.com': true,
    'yopmail.com': true,
    'tempmail.com': true,
    'example.com': true,
    'test.com': true,
  };
  if (blockedNonGoogle[domain]) {
    return { ok: false, error: 'Wajib memakai Akun Google asli (@gmail.com, @belajar.id, atau Google Workspace).' };
  }

  if (domain === 'gmail.com' || domain === 'googlemail.com') {
    var baseLocal = local.split('+')[0];
    if (baseLocal.length < 3 || /\.\./.test(baseLocal) || /^\.|\.$/.test(baseLocal) || !/^[a-z0-9.+]+$/.test(local)) {
      return { ok: false, error: 'Username Akun Google Gmail tidak valid.' };
    }
    return { ok: true, email: email };
  }

  if (/\.belajar\.id$/.test(domain)) {
    return { ok: true, email: email };
  }

  // Untuk domain sekolah/custom, verifikasi MX record Google Workspace via DNS-over-HTTPS
  if (typeof UrlFetchApp !== 'undefined') {
    try {
      var dnsRes = UrlFetchApp.fetch(
        'https://dns.google/resolve?name=' + encodeURIComponent(domain) + '&type=MX',
        { muteHttpExceptions: true }
      );
      if (dnsRes.getResponseCode() === 200) {
        var dnsJson = JSON.parse(dnsRes.getContentText() || '{}');
        var answers = dnsJson.Answer || [];
        var hasGoogleMx = false;
        for (var i = 0; i < answers.length; i++) {
          var mx = String(answers[i].data || '').toLowerCase();
          if (mx.indexOf('google.com') !== -1 || mx.indexOf('googlemail.com') !== -1) {
            hasGoogleMx = true;
            break;
          }
        }
        if (!hasGoogleMx) {
          return {
            ok: false,
            error: 'Domain @' + domain + ' tidak terhubung ke server Akun Google (Google Workspace).',
          };
        }
      }
    } catch (e) {
      // Abaikan jika UrlFetchApp tidak tersedia
    }
  }

  return { ok: true, email: email };
}

function countUsers_(ss) {
  var sheet = ss.getSheetByName(SHEET_USERS);
  if (!sheet) return 0;
  var lastRow = sheet.getLastRow();
  if (lastRow < 2) return 0;
  var vals = sheet.getRange(2, 2, lastRow - 1, 1).getValues();
  var cnt = 0;
  for (var i = 0; i < vals.length; i++) {
    if (String(vals[i][0] || '').trim()) cnt++;
  }
  return cnt;
}

function registerUser_(ss, payload) {
  var check = validateGoogleEmailServer_(payload.googleEmail);
  if (!check.ok) return { ok: false, error: check.error };

  var email = check.email;
  var fullName = String(payload.fullName || '').trim();
  var role = String(payload.role || 'Operator Sekolah').trim();
  var institution = String(payload.institution || '').trim();
  var location = String(payload.location || '').trim();
  var passwordHash = String(payload.passwordHash || '').trim();

  if (fullName.length < 2) {
    return { ok: false, error: 'Nama lengkap minimal 2 karakter.' };
  }
  if (institution.length < 2) {
    return { ok: false, error: 'Nama sekolah / instansi wajib diisi.' };
  }
  if (!passwordHash || passwordHash.length < 16) {
    return { ok: false, error: 'Password tidak valid.' };
  }

  var sheet = ss.getSheetByName(SHEET_USERS);
  var lastRow = sheet.getLastRow();
  if (lastRow >= 2) {
    var existingEmails = sheet.getRange(2, 2, lastRow - 1, 1).getValues();
    for (var i = 0; i < existingEmails.length; i++) {
      if (String(existingEmails[i][0] || '').trim().toLowerCase() === email) {
        return { ok: false, error: 'Akun Google ini sudah terdaftar. Silakan masuk melalui tab Login.' };
      }
    }
  }

  var folderInfo = null;
  try {
    folderInfo = ensureUserDriveFolder_(fullName, email, '');
  } catch (driveErr) {
    folderInfo = null;
  }

  var folderName = (folderInfo && folderInfo.folderName) || buildUserFolderName_(fullName, email);
  var folderId = (folderInfo && folderInfo.folderId) || '';
  var slug = generateUniqueSlug_(ss, institution + '-' + fullName, email);
  var defaultAvatar = '/images/avatar-operator.jpg';
  var defaultBanner = '/images/school-banner.jpg';
  var defaultTagline = 'Portal Tautan & Direktori Google Drive Sekolah';

  var now = new Date().toISOString();
  var userId = 'usr-' + Date.now();
  sheet.appendRow([
    userId,
    email,
    fullName,
    role,
    institution,
    location,
    passwordHash,
    true,
    now,
    now,
    'active',
    defaultTagline,
    slug,
    defaultAvatar,
    defaultBanner,
    folderId,
    folderName,
    '[]',
  ]);

  var cfg = readConfigMap_(ss);
  var currentProfile = cfg.profile || {};
  var shouldSetProfile =
    !currentProfile.registeredEmail || payload.updateProfile === true;

  if (shouldSetProfile) {
    var updatedProfile = {
      name: fullName,
      verified: true,
      role: role,
      institution: institution,
      location: location || 'Indonesia',
      tagline: currentProfile.tagline || defaultTagline,
      avatarUrl: currentProfile.avatarUrl || defaultAvatar,
      bannerUrl: currentProfile.bannerUrl || defaultBanner,
      publicSlug: slug || 'portal-sekolah',
      registeredEmail: email,
      socials: Array.isArray(currentProfile.socials) ? currentProfile.socials : [],
    };
    upsertConfigKey_(ss, 'profile', updatedProfile);
  }

  if (Array.isArray(payload.categories) && readCategoriesSheet_(ss).length === 0) {
    writeCategoriesSheet_(ss, payload.categories);
  }

  if (!cfg.analytics_meta) {
    upsertConfigKey_(ss, 'analytics_meta', {
      baseTotalClicks: 0,
      visitors: 0,
      uniqueClicks: 0,
      trends: { clicks: 0, visitors: 0, unique: 0 },
      weeklySeries: [
        { day: 'Sen', clicks: 0, visitors: 0, growth: 0 },
        { day: 'Sel', clicks: 0, visitors: 0, growth: 0 },
        { day: 'Rab', clicks: 0, visitors: 0, growth: 0 },
        { day: 'Kam', clicks: 0, visitors: 0, growth: 0 },
        { day: 'Jum', clicks: 0, visitors: 0, growth: 0 },
        { day: 'Sab', clicks: 0, visitors: 0, growth: 0 },
        { day: 'Min', clicks: 0, visitors: 0, growth: 0 },
      ],
    });
  }

  var createdUser = findUserByEmail_(ss, email);
  return {
    ok: true,
    message: 'Pendaftaran Akun Google tersimpan di Google Sheets.',
    spreadsheetUrl: ss.getUrl(),
    user: userToSafeClientUser_(createdUser),
    data: readFullState_(ss, email),
  };
}

function loginUser_(ss, payload) {
  var email = String(payload.googleEmail || '').trim().toLowerCase();
  var passwordHash = String(payload.passwordHash || '').trim();
  if (!email || !passwordHash) {
    return { ok: false, error: 'Email Akun Google dan password wajib diisi.' };
  }

  var found = findUserByEmail_(ss, email);
  if (!found) {
    var totalUsers = countUsers_(ss);
    return {
      ok: false,
      error: totalUsers === 0
        ? 'Belum ada akun terdaftar di Google Sheets. Silakan daftar terlebih dahulu.'
        : 'Akun Google belum terdaftar. Silakan daftar di tab Daftar Akun.',
    };
  }
  if (found.status !== 'active') {
    return { ok: false, error: 'Akun ini sedang dinonaktifkan.' };
  }
  if (found.passwordHash !== passwordHash) {
    return { ok: false, error: 'Password salah untuk Akun Google ' + email + '.' };
  }

  var sheet = ss.getSheetByName(SHEET_USERS);
  var now = new Date().toISOString();
  sheet.getRange(found.rowIndex, 10).setValue(now);

  return {
    ok: true,
    message: 'Login berhasil.',
    spreadsheetUrl: ss.getUrl(),
    user: userToSafeClientUser_(found),
    data: readFullState_(ss, email),
  };
}

function updateUserProfile_(ss, profilePayload, userEmail) {
  var prof = profilePayload || {};
  var email = String(userEmail || prof.registeredEmail || '').trim().toLowerCase();
  if (!email) {
    upsertConfigKey_(ss, 'profile', prof);
    return prof;
  }

  var existingUser = findUserByEmail_(ss, email);
  if (!existingUser) {
    if (isPrimaryUser_(ss, email) || countUsers_(ss) === 0) {
      upsertConfigKey_(ss, 'profile', prof);
    }
    return prof;
  }

  var sheet = ss.getSheetByName(SHEET_USERS);
  var nextName = String(prof.name || existingUser.fullName || '').trim();
  var nextRole = String(prof.role || existingUser.role || '').trim();
  var nextInst = String(prof.institution || existingUser.institution || '').trim();
  var nextLoc = String(prof.location || existingUser.location || '').trim();
  var nextTagline = prof.tagline !== undefined ? String(prof.tagline) : existingUser.tagline;
  var nextSlug = prof.publicSlug
    ? generateUniqueSlug_(ss, prof.publicSlug, email)
    : (existingUser.publicSlug || generateUniqueSlug_(ss, nextInst, email));
  var nextAvatar = existingUser.avatarUrl || '/images/avatar-operator.jpg';
  var nextBanner = existingUser.bannerUrl || '/images/school-banner.jpg';
  // Pertahankan URL gambar Drive/valid yang sedang aktif atau terunggah
  if (prof.avatarUrl) nextAvatar = String(prof.avatarUrl);
  if (prof.bannerUrl) nextBanner = String(prof.bannerUrl);
  var nextSocialsJson = JSON.stringify(Array.isArray(prof.socials) ? prof.socials : existingUser.socials || []);

  sheet.getRange(existingUser.rowIndex, 3, 1, 4).setValues([[nextName, nextRole, nextInst, nextLoc]]);
  sheet.getRange(existingUser.rowIndex, 12, 1, 7).setValues([[
    nextTagline,
    nextSlug,
    nextAvatar,
    nextBanner,
    existingUser.driveFolderId || '',
    existingUser.driveFolderName || buildUserFolderName_(nextName, email),
    nextSocialsJson,
  ]]);

  var updatedUser = findUserByEmail_(ss, email);
  var syncedProfile = userToProfile_(updatedUser, null);
  if (isPrimaryUser_(ss, email)) {
    upsertConfigKey_(ss, 'profile', syncedProfile);
  }
  return syncedProfile;
}

function uploadProfileMedia_(ss, payload) {
  var email = String(payload.userEmail || '').trim().toLowerCase();
  var mediaType = payload.mediaType === 'banner' ? 'banner' : 'avatar';
  var base64Data = String(payload.base64Data || '');
  var mimeType = String(payload.mimeType || 'image/jpeg').toLowerCase();
  var rawName = String(payload.fileName || (mediaType + '.jpg'));

  if (!email) {
    return { ok: false, error: 'Sesi pengguna wajib ada untuk mengunggah gambar profil.' };
  }
  if (!base64Data) {
    return { ok: false, error: 'Data gambar tidak boleh kosong.' };
  }
  var allowedMimes = { 'image/jpeg': true, 'image/jpg': true, 'image/png': true, 'image/webp': true, 'image/gif': true };
  if (!allowedMimes[mimeType]) {
    return { ok: false, error: 'Format file gambar tidak didukung.' };
  }

  var user = findUserByEmail_(ss, email);
  if (!user) {
    return { ok: false, error: 'Akun Google tidak ditemukan di database Users.' };
  }

  if (typeof DriveApp === 'undefined' || typeof Utilities === 'undefined') {
    return { ok: false, error: 'DriveApp belum tersedia pada runtime Apps Script.' };
  }

  var folderInfo = ensureUserDriveFolder_(user.fullName, email, user.driveFolderId);
  var ext = mimeType === 'image/png' ? 'png' : mimeType === 'image/webp' ? 'webp' : mimeType === 'image/gif' ? 'gif' : 'jpg';
  var cleanBase = rawName.replace(/\.[^.]+$/, '').replace(/[^a-zA-Z0-9-_]+/g, '-').slice(0, 32) || mediaType;
  var safeFileName = mediaType + '_' + cleanBase + '_' + Date.now() + '.' + ext;

  var bytes = Utilities.base64Decode(base64Data);
  var blob = Utilities.newBlob(bytes, mimeType === 'image/jpg' ? 'image/jpeg' : mimeType, safeFileName);
  var driveFile = folderInfo.folder.createFile(blob);
  driveFile.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);

  var fileId = driveFile.getId();
  var driveFileUrl = 'https://drive.google.com/file/d/' + fileId + '/view';
  var displayImageUrl = 'https://lh3.googleusercontent.com/d/' + fileId + '=w1600';
  var now = new Date().toISOString();

  // Catat & arsipkan riwayat media sebelumnya untuk tipe media & user yang sama di sheet UserMedia
  var mediaSheet = ss.getSheetByName(SHEET_MEDIA);
  var mediaLastRow = mediaSheet.getLastRow();
  if (mediaLastRow >= 2) {
    var existingMedia = mediaSheet.getRange(2, 3, mediaLastRow - 1, 12).getValues();
    for (var i = 0; i < existingMedia.length; i++) {
      var mEmail = String(existingMedia[i][0] || '').trim().toLowerCase();
      var mType = String(existingMedia[i][2] || '').trim();
      var mStatus = String(existingMedia[i][11] || '').trim();
      if (mEmail === email && mType === mediaType && mStatus === 'active') {
        mediaSheet.getRange(i + 2, 14).setValue('archived');
      }
    }
  }

  mediaSheet.appendRow([
    'med-' + Date.now(),
    user.id,
    email,
    user.fullName,
    mediaType,
    folderInfo.folderId,
    folderInfo.folderName,
    fileId,
    safeFileName,
    driveFileUrl,
    displayImageUrl,
    mimeType,
    bytes.length,
    'active',
    now,
  ]);

  // Simpan link gambar & folder Drive pengguna langsung di row sheet Users
  var usersSheet = ss.getSheetByName(SHEET_USERS);
  var urlCol = mediaType === 'banner' ? 15 : 14;
  usersSheet.getRange(user.rowIndex, urlCol).setValue(displayImageUrl);
  usersSheet.getRange(user.rowIndex, 16, 1, 2).setValues([[folderInfo.folderId, folderInfo.folderName]]);

  var refreshedUser = findUserByEmail_(ss, email);
  var refreshedProfile = userToProfile_(refreshedUser, isPrimaryUser_(ss, email) ? readConfigMap_(ss).profile : null);
  if (isPrimaryUser_(ss, email)) {
    upsertConfigKey_(ss, 'profile', refreshedProfile);
  }

  return {
    ok: true,
    mediaType: mediaType,
    fileId: fileId,
    driveFileUrl: driveFileUrl,
    displayImageUrl: displayImageUrl,
    folderName: folderInfo.folderName,
    spreadsheetUrl: ss.getUrl(),
    user: userToSafeClientUser_(refreshedUser),
    profile: refreshedProfile,
  };
}

function writeFullState_(ss, state, userEmail) {
  if (!state) return;
  var cleanEmail = String(userEmail || (state.profile && state.profile.registeredEmail) || '').trim().toLowerCase();
  if (state.profile) {
    updateUserProfile_(ss, state.profile, cleanEmail);
  }
  if (state.appearance) upsertConfigKey_(ss, 'appearance', state.appearance);
  if (state.notifications) upsertConfigKey_(ss, 'notifications', state.notifications);
  if (state.analytics) {
    upsertConfigKey_(ss, 'analytics_meta', {
      baseTotalClicks: state.analytics.baseTotalClicks || 0,
      visitors: state.analytics.visitors || 0,
      uniqueClicks: state.analytics.uniqueClicks || 0,
      trends: state.analytics.trends || { clicks: 0, visitors: 0, unique: 0 },
      weeklySeries: state.analytics.weeklySeries || [],
    });
    writeLogsSheet_(ss, state.analytics.recentLogs || []);
  }
  if (Array.isArray(state.categories)) writeCategoriesSheet_(ss, state.categories);
  if (Array.isArray(state.links)) {
    writeLinksSheetScoped_(ss, state.links, cleanEmail);
  }
}
