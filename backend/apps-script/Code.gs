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

var SHEET_CONFIG = 'Config';
var SHEET_CATEGORIES = 'Categories';
var SHEET_LINKS = 'Links';
var SHEET_LOGS = 'Logs';
var SHEET_USERS = 'Users';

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
      var publicState = readPublicState_(ss);
      return jsonResponse_({
        ok: true,
        publicOnly: true,
        spreadsheetUrl: ss.getUrl(),
        spreadsheetName: ss.getName(),
        hasData: publicState.links.length > 0 || publicState.hasRegisteredAdmin,
        data: publicState,
      });
    }

    var state = readFullState_(ss);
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
        data: readFullState_(ss),
      });
    }

    if (action === 'fetchPublic') {
      return jsonResponse_({
        ok: true,
        publicOnly: true,
        spreadsheetUrl: ss.getUrl(),
        data: readPublicState_(ss),
      });
    }

    if (action === 'syncAll' || action === 'resetData') {
      var targetState = payload.state || payload;
      writeFullState_(ss, targetState);
      return jsonResponse_({
        ok: true,
        message: action === 'resetData' ? 'Data Spreadsheet direset.' : 'Semua data tersinkronisasi.',
        spreadsheetUrl: ss.getUrl(),
        syncedAt: new Date().toISOString(),
      });
    }

    if (action === 'saveLink') {
      upsertLinkRow_(ss, payload.link);
      return jsonResponse_({ ok: true, syncedAt: new Date().toISOString() });
    }

    if (action === 'deleteLink') {
      deleteLinkRow_(ss, payload.id);
      return jsonResponse_({ ok: true, syncedAt: new Date().toISOString() });
    }

    if (action === 'reorderLinks') {
      if (Array.isArray(payload.links)) {
        writeLinksSheet_(ss, payload.links);
      }
      return jsonResponse_({ ok: true, syncedAt: new Date().toISOString() });
    }

    if (action === 'updateProfile') {
      upsertConfigKey_(ss, 'profile', payload.profile);
      return jsonResponse_({ ok: true, syncedAt: new Date().toISOString() });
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

function upsertLinkRow_(ss, link) {
  if (!link || !link.id) return;
  var sheet = ss.getSheetByName(SHEET_LINKS);
  var lastRow = sheet.getLastRow();

  if (lastRow >= 2) {
    var ids = sheet.getRange(2, 2, lastRow - 1, 1).getValues();
    for (var i = 0; i < ids.length; i++) {
      if (String(ids[i][0]) === String(link.id)) {
        var existingOrder = sheet.getRange(i + 2, 1).getValue() || i + 1;
        sheet.getRange(i + 2, 1, 1, 18).setValues([linkToRow_(link, existingOrder)]);
        return;
      }
    }
  }
  sheet.appendRow(linkToRow_(link, lastRow));
}

function deleteLinkRow_(ss, linkId) {
  if (!linkId) return;
  var sheet = ss.getSheetByName(SHEET_LINKS);
  var lastRow = sheet.getLastRow();
  if (lastRow < 2) return;
  var ids = sheet.getRange(2, 2, lastRow - 1, 1).getValues();
  for (var i = ids.length - 1; i >= 0; i--) {
    if (String(ids[i][0]) === String(linkId)) {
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

function readFullState_(ss) {
  var cfg = readConfigMap_(ss);
  var analyticsMeta = cfg.analytics_meta || {};
  return {
    version: '3.0.0',
    hasRegisteredAdmin: countUsers_(ss) > 0,
    profile: cfg.profile || null,
    categories: readCategoriesSheet_(ss),
    links: readLinksSheet_(ss),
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

function readPublicState_(ss) {
  var cfg = readConfigMap_(ss);
  var rawProfile = cfg.profile || null;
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
      ownerName: l.ownerName || '',
    });
  }

  var rawAppearance = cfg.appearance || {};
  return {
    version: '3.0.0',
    hasRegisteredAdmin: countUsers_(ss) > 0,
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
  ]);

  var cfg = readConfigMap_(ss);
  var currentProfile = cfg.profile || {};
  var shouldSetProfile =
    !currentProfile.registeredEmail || payload.updateProfile === true;

  if (shouldSetProfile) {
    var slug = institution
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    var updatedProfile = {
      name: fullName,
      verified: true,
      role: role,
      institution: institution,
      location: location || 'Indonesia',
      tagline: currentProfile.tagline || 'Portal Tautan & Direktori Google Drive Sekolah',
      avatarUrl: currentProfile.avatarUrl || '/images/avatar-operator.jpg',
      bannerUrl: currentProfile.bannerUrl || '/images/school-banner.jpg',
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

  return {
    ok: true,
    message: 'Pendaftaran Akun Google tersimpan di Google Sheets.',
    spreadsheetUrl: ss.getUrl(),
    user: {
      id: userId,
      googleEmail: email,
      fullName: fullName,
      role: role,
      institution: institution,
      location: location,
      verified: true,
      registeredAt: now,
    },
    data: readFullState_(ss),
  };
}

function loginUser_(ss, payload) {
  var email = String(payload.googleEmail || '').trim().toLowerCase();
  var passwordHash = String(payload.passwordHash || '').trim();
  if (!email || !passwordHash) {
    return { ok: false, error: 'Email Akun Google dan password wajib diisi.' };
  }

  var sheet = ss.getSheetByName(SHEET_USERS);
  var lastRow = sheet.getLastRow();
  if (lastRow < 2) {
    return { ok: false, error: 'Belum ada akun terdaftar di Google Sheets. Silakan daftar terlebih dahulu.' };
  }

  var rows = sheet.getRange(2, 1, lastRow - 1, 11).getValues();
  for (var i = 0; i < rows.length; i++) {
    var row = rows[i];
    if (String(row[1] || '').trim().toLowerCase() === email) {
      if (String(row[10] || 'active') !== 'active') {
        return { ok: false, error: 'Akun ini sedang dinonaktifkan.' };
      }
      if (String(row[6] || '') !== passwordHash) {
        return { ok: false, error: 'Password salah untuk Akun Google ' + email + '.' };
      }
      var now = new Date().toISOString();
      sheet.getRange(i + 2, 10).setValue(now);
      return {
        ok: true,
        message: 'Login berhasil.',
        spreadsheetUrl: ss.getUrl(),
        user: {
          id: String(row[0]),
          googleEmail: email,
          fullName: String(row[2] || ''),
          role: String(row[3] || ''),
          institution: String(row[4] || ''),
          location: String(row[5] || ''),
          verified: row[7] === true || String(row[7]).toLowerCase() === 'true',
          registeredAt: String(row[8] || ''),
        },
        data: readFullState_(ss),
      };
    }
  }

  return { ok: false, error: 'Akun Google belum terdaftar. Silakan daftar di tab Daftar Akun.' };
}

function writeFullState_(ss, state) {
  if (!state) return;
  if (state.profile) upsertConfigKey_(ss, 'profile', state.profile);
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
  if (Array.isArray(state.links)) writeLinksSheet_(ss, state.links);
}
