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
  ]);
  ensureSheetWithHeaders_(ss, SHEET_LOGS, [
    'id',
    'linkTitle',
    'action',
    'time',
    'source',
    'timestamp',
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

  var rows = sheet.getRange(2, 1, lastRow - 1, 16).getValues();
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
  ];
}

function writeLinksSheet_(ss, links) {
  var sheet = ss.getSheetByName(SHEET_LINKS);
  var lastRow = sheet.getLastRow();
  if (lastRow >= 2) {
    sheet.getRange(2, 1, lastRow - 1, 16).clearContent();
  }
  if (!links || links.length === 0) return;

  var rows = [];
  for (var i = 0; i < links.length; i++) {
    rows.push(linkToRow_(links[i], i + 1));
  }
  sheet.getRange(2, 1, rows.length, 16).setValues(rows);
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
        sheet.getRange(i + 2, 1, 1, 16).setValues([linkToRow_(link, existingOrder)]);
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
    version: '1.0.0',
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
