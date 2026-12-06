import React, { useRef, useState } from 'react';
import {
  Settings as SettingsIcon,
  Download,
  Upload,
  RotateCcw,
  Trash2,
  Database,
  CheckCircle2,
  AlertCircle,
  Copy,
  Check,
  ExternalLink,
  CloudUpload,
  CloudDownload,
  FileCode2,
  BarChart3,
} from 'lucide-react';
import appsScriptCode from '../../../backend/apps-script/Code.gs?raw';
import { useLinksStore } from '../../store/useLinksStore';
import {
  apiService,
  createBackupDownload,
  getApiConfig,
  isAppsScriptEditorUrl,
  saveApiConfig,
} from '../../services/apiService';

export default function SettingsView({
  onRequestResetAnalytics,
  onRequestResetData,
  onRequestClearDemo,
}) {
  const {
    appState,
    importStateJson,
    addToast,
    pushAllToBackend,
    pullFromBackend,
    syncStatus,
  } = useLinksStore();
  const fileInputRef = useRef(null);

  const [apiCfg, setApiCfg] = useState(() => getApiConfig());
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState(null);
  const [copiedCode, setCopiedCode] = useState(false);

  const handleExportJson = () => {
    createBackupDownload(appState);
    addToast('File backup JSON berhasil diunduh');
  };

  const handleImportFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      importStateJson(text);
    } catch {
      addToast('Gagal membaca file JSON', 'error');
    } finally {
      e.target.value = '';
    }
  };

  const handleCopyAppsScript = async () => {
    try {
      await navigator.clipboard.writeText(appsScriptCode);
      setCopiedCode(true);
      addToast('Kode Google Apps Script (Code.gs) disalin ke clipboard!');
      setTimeout(() => setCopiedCode(false), 2000);
    } catch {
      addToast('Gagal menyalin kode Apps Script', 'error');
    }
  };

  const handleDownloadAppsScript = () => {
    const blob = new Blob([appsScriptCode], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'Code.gs';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    addToast('File Code.gs berhasil diunduh');
  };

  const handleSaveApiConfig = (e) => {
    e.preventDefault();
    const cleaned = {
      ...apiCfg,
      endpointUrl: (apiCfg.endpointUrl || '').trim(),
    };
    setApiCfg(cleaned);
    saveApiConfig(cleaned);
    addToast('Konfigurasi konektor backend disimpan');
  };

  const handleTestConnection = async () => {
    setTesting(true);
    saveApiConfig({
      ...apiCfg,
      endpointUrl: (apiCfg.endpointUrl || '').trim(),
    });
    const res = await apiService.testConnection(
      apiCfg.endpointUrl,
      apiCfg.apiKey,
      apiCfg.provider
    );
    if (res.ok && res.spreadsheetUrl) {
      const nextCfg = { ...apiCfg, spreadsheetUrl: res.spreadsheetUrl };
      setApiCfg(nextCfg);
      saveApiConfig(nextCfg);
    }
    setTestResult(res);
    setTesting(false);
  };

  const handlePushToSheets = async () => {
    saveApiConfig({
      ...apiCfg,
      endpointUrl: (apiCfg.endpointUrl || '').trim(),
    });
    const res = await pushAllToBackend();
    if (res?.spreadsheetUrl) {
      const nextCfg = {
        ...apiCfg,
        spreadsheetUrl: res.spreadsheetUrl,
        lastSyncedAt: new Date().toISOString(),
      };
      setApiCfg(nextCfg);
      saveApiConfig(nextCfg);
    }
  };

  return (
    <div className="space-y-6 mt-2">
      <div className="rounded-3xl glass-card p-5 sm:p-6 flex items-center gap-3.5">
        <div className="w-11 h-11 rounded-2xl bg-gradient-to-b from-slate-600 to-slate-900 text-white flex items-center justify-center shadow-[0_4px_0_#0f172a,0_8px_16px_rgba(15,23,42,0.25),inset_0_1.5px_0_rgba(255,255,255,0.3)]">
          <SettingsIcon className="w-5 h-5" />
        </div>
        <div>
          <h1 className="text-xl font-extrabold text-slate-900 dark:text-white">
            Pengaturan, Reset Demo &amp; Database Apps Script
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            Reset data demo, cadangkan JSON, atau publish database gratis memakai Google Apps Script (Google Sheets).
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        {/* Left: Reset Data Demo & JSON Backup */}
        <div className="space-y-6">
          <div className="rounded-3xl glass-card p-5 sm:p-6 space-y-4">
            <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
              Reset Data Demo &amp; Backup JSON
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              Bersihkan data demo agar portal siap diisi tautan sekolah Anda, atau kembalikan contoh data demo awal kapan saja. Unduh cadangan JSON sebelum melakukan reset.
            </p>

            <div className="flex flex-wrap gap-3 pt-1">
              <button
                type="button"
                onClick={handleExportJson}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full btn-3d-primary text-xs font-bold cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>Ekspor Backup JSON</span>
              </button>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full btn-3d-glass text-xs font-bold text-slate-700 dark:text-slate-100 cursor-pointer"
              >
                <Upload className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                <span>Impor JSON</span>
              </button>

              <input
                ref={fileInputRef}
                type="file"
                accept=".json,application/json"
                onChange={handleImportFile}
                className="hidden"
              />
            </div>

            <div className="pt-4 mt-4 border-t border-slate-200/70 dark:border-white/10 space-y-3">
              <div className="text-xs font-bold text-slate-700 dark:text-slate-200">
                Kontrol Reset Data Portal
              </div>
              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={onRequestResetAnalytics}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full btn-3d-amber text-xs font-extrabold cursor-pointer"
                >
                  <BarChart3 className="w-3.5 h-3.5" />
                  <span>Reset Statistik Analytics ke 0</span>
                </button>

                <button
                  type="button"
                  onClick={onRequestResetData}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full btn-3d-glass text-xs font-bold text-slate-700 dark:text-slate-100 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                  <span>Reset Tautan Standar (Statistik 0)</span>
                </button>

                <button
                  type="button"
                  onClick={onRequestClearDemo}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full btn-3d-danger text-xs font-bold cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Kosongkan Semua Link &amp; Statistik</span>
                </button>
              </div>
            </div>
          </div>

          {/* Apps Script Publish Package Card */}
          <div className="rounded-3xl glass-card p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <FileCode2 className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
                  Paket Publish Google Apps Script (Code.gs)
                </h2>
              </div>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-400/25">
                Auto-Create Google Sheets
              </span>
            </div>

            <ol className="text-xs text-slate-600 dark:text-slate-300 space-y-1.5 list-decimal list-inside leading-relaxed">
              <li>
                Salin atau unduh file <code>Code.gs</code> menggunakan tombol di bawah.
              </li>
              <li>
                Buka <strong>script.google.com</strong>, buat project baru, lalu tempel kode tersebut &amp; simpan.
              </li>
              <li>
                Klik <strong>Deploy &rarr; New deployment &rarr; Web app</strong> (<em>Execute as: Me</em>, <em>Who has access: Anyone</em>).
              </li>
              <li>
                Salin URL Web App (<code>/exec</code>) lalu tempel di formulir konektor di sebelah kanan.
              </li>
            </ol>

            <div className="flex flex-wrap gap-2.5 pt-1">
              <button
                type="button"
                onClick={handleCopyAppsScript}
                className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-full text-xs font-bold cursor-pointer ${
                  copiedCode ? 'btn-3d-emerald' : 'btn-3d-primary'
                }`}
              >
                {copiedCode ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedCode ? 'Code.gs Tersalin' : 'Salin Code.gs'}</span>
              </button>

              <button
                type="button"
                onClick={handleDownloadAppsScript}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full btn-3d-glass text-xs font-bold text-slate-700 dark:text-slate-100 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                <span>Unduh Code.gs</span>
              </button>

              <a
                href="https://script.google.com/home/start"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full btn-3d-amber text-xs font-extrabold cursor-pointer"
              >
                <span>Buka script.google.com</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>
        </div>

        {/* Right: Backend Connector Hook */}
        <form
          onSubmit={handleSaveApiConfig}
          className="rounded-3xl glass-card p-5 sm:p-6 space-y-4"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Database className="w-4 h-4 text-emerald-500" />
              <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
                Konektor Database Backend
              </h2>
            </div>
            {syncStatus === 'synced' && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
                <CheckCircle2 className="w-3 h-3" />
                Tersinkron
              </span>
            )}
          </div>

          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
            Pilih <strong>Google Apps Script</strong> untuk menyimpan seluruh data tautan, profil, kategori, dan statistik klik langsung ke Google Sheets Anda.
          </p>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1.5">
              Mode Penyimpanan
            </label>
            <select
              value={apiCfg.provider}
              onChange={(e) => setApiCfg((p) => ({ ...p, provider: e.target.value }))}
              className="w-full h-10 px-3.5 rounded-xl bg-white/80 dark:bg-slate-900/60 border border-slate-200 dark:border-white/15 text-sm text-slate-900 dark:text-white"
            >
              <option value="local">Local Storage (Default / Offline-Ready)</option>
              <option value="apps_script">Google Apps Script (Database Google Sheets)</option>
              <option value="supabase">Supabase REST API</option>
              <option value="custom_rest">Custom REST Endpoint</option>
            </select>
          </div>

          {apiCfg.provider !== 'local' && (
            <>
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1.5">
                  Web App / Endpoint URL
                </label>
                <input
                  type="url"
                  value={apiCfg.endpointUrl}
                  onChange={(e) => setApiCfg((p) => ({ ...p, endpointUrl: e.target.value }))}
                  placeholder="https://script.google.com/macros/s/AKfycb.../exec"
                  className="w-full h-10 px-3.5 rounded-xl bg-white/80 dark:bg-slate-900/60 border border-slate-200 dark:border-white/15 text-sm text-slate-900 dark:text-white"
                />
                {apiCfg.provider === 'apps_script' && isAppsScriptEditorUrl(apiCfg.endpointUrl) && (
                  <p className="mt-1.5 text-[11px] font-semibold text-amber-600 dark:text-amber-300">
                    Ini masih URL Editor (<code>/edit</code>). Silakan klik <strong>Deploy &rarr; New deployment &rarr; Web app</strong> di Apps Script untuk mendapatkan URL berakhiran <code>/exec</code>.
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1.5">
                  Token Keamanan / API Key (Opsional)
                </label>
                <input
                  type="password"
                  value={apiCfg.apiKey}
                  onChange={(e) => setApiCfg((p) => ({ ...p, apiKey: e.target.value }))}
                  placeholder="Kosongkan jika EXPECTED_TOKEN di Code.gs kosong"
                  className="w-full h-10 px-3.5 rounded-xl bg-white/80 dark:bg-slate-900/60 border border-slate-200 dark:border-white/15 text-sm text-slate-900 dark:text-white"
                />
              </div>

              <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(apiCfg.autoSync)}
                  onChange={(e) => setApiCfg((p) => ({ ...p, autoSync: e.target.checked }))}
                  className="rounded text-blue-600"
                />
                <span>Sinkronisasi otomatis setiap kali menambah/mengubah tautan</span>
              </label>

              {testResult && (
                <div
                  className={`flex items-center gap-2 p-3 rounded-xl text-xs font-semibold ${
                    testResult.ok
                      ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300'
                      : 'bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300'
                  }`}
                >
                  {testResult.ok ? (
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                  ) : (
                    <AlertCircle className="w-4 h-4 shrink-0" />
                  )}
                  <span>{testResult.message}</span>
                </div>
              )}

              {apiCfg.spreadsheetUrl && (
                <a
                  href={apiCfg.spreadsheetUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between p-3 rounded-xl bg-emerald-50/90 dark:bg-emerald-500/15 border border-emerald-200 dark:border-emerald-400/25 text-xs font-bold text-emerald-800 dark:text-emerald-300 hover:underline"
                >
                  <span>Buka File Google Sheets Database</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
            </>
          )}

          <div className="flex flex-wrap items-center gap-2.5 pt-2">
            <button
              type="submit"
              className="px-5 py-2.5 rounded-full btn-3d-primary text-xs font-bold cursor-pointer"
            >
              Simpan Pengaturan
            </button>

            {apiCfg.provider !== 'local' && (
              <>
                <button
                  type="button"
                  disabled={testing}
                  onClick={handleTestConnection}
                  className="px-4 py-2.5 rounded-full btn-3d-glass text-xs font-bold text-slate-700 dark:text-slate-100 cursor-pointer disabled:opacity-50"
                >
                  {testing ? 'Menguji...' : 'Tes Koneksi'}
                </button>

                <button
                  type="button"
                  disabled={syncStatus === 'syncing'}
                  onClick={handlePushToSheets}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full btn-3d-amber text-xs font-extrabold cursor-pointer disabled:opacity-50"
                >
                  <CloudUpload className="w-3.5 h-3.5" />
                  <span>Push ke Sheets</span>
                </button>

                <button
                  type="button"
                  disabled={syncStatus === 'syncing'}
                  onClick={pullFromBackend}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full btn-3d-glass text-xs font-bold text-slate-700 dark:text-slate-100 cursor-pointer disabled:opacity-50"
                >
                  <CloudDownload className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                  <span>Tarik dari Sheets</span>
                </button>
              </>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
