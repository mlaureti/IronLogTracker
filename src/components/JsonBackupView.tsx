import React, { useState, useMemo } from 'react';
import {
  Copy,
  Check,
  Download,
  Upload,
  RotateCcw,
  FileJson,
  AlertCircle,
} from 'lucide-react';
import {
  ExerciseTemplate,
  TrainingBackupEnvelope,
  WorkoutLogEntry,
} from '../types/training';
import { APP_NAME, CURRENT_SCHEMA_VERSION } from '../lib/schemas';
import { MAX_IMPORT_BYTES, parseAndMigrateBackup } from '../lib/backup';

interface JsonBackupViewProps {
  exercises: ExerciseTemplate[];
  logs: WorkoutLogEntry[];
  onImportBackup: (
    envelope: TrainingBackupEnvelope,
    mode: 'merge' | 'replace'
  ) => Promise<void>;
  onResetToDefaults: () => Promise<void>;
}

export const JsonBackupView: React.FC<JsonBackupViewProps> = ({
  exercises,
  logs,
  onImportBackup,
  onResetToDefaults,
}) => {
  const [copied, setCopied] = useState(false);
  const [importText, setImportText] = useState('');
  const [importMode, setImportMode] = useState<'merge' | 'replace'>('merge');
  const [pendingImport, setPendingImport] = useState<{
    envelope: TrainingBackupEnvelope;
    mode: 'merge' | 'replace';
    migratedFrom?: string;
  } | null>(null);
  const [importStatus, setImportStatus] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const backupEnvelope: TrainingBackupEnvelope = useMemo(
    () => ({
      appName: APP_NAME,
      schemaVersion: CURRENT_SCHEMA_VERSION,
      exportedAt: new Date().toISOString(),
      data: {
        exercises,
        logs,
      },
    }),
    [exercises, logs]
  );

  const formattedJson = useMemo(
    () => JSON.stringify(backupEnvelope, null, 2),
    [backupEnvelope]
  );

  const handleCopyJson = async () => {
    try {
      await navigator.clipboard.writeText(formattedJson);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = formattedJson;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    }
  };

  const handleDownloadJsonFile = () => {
    const blob = new Blob([formattedJson], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const dateStr = new Date().toISOString().slice(0, 10);
    link.href = url;
    link.download = `ironlog-backup-${dateStr}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const applyEnvelope = async (
    envelope: TrainingBackupEnvelope,
    mode: 'merge' | 'replace',
    migratedFrom?: string
  ) => {
    try {
      await onImportBackup(envelope, mode);
      const migrationNote = migratedFrom ? ` (migrated from ${migratedFrom})` : '';
      setImportStatus({
        type: 'success',
        message: `Successfully ${
          mode === 'merge' ? 'merged' : 'restored'
        } ${envelope.data.exercises.length} exercises and ${envelope.data.logs.length} workout logs${migrationNote}.`,
      });
      setImportText('');
      setPendingImport(null);
    } catch {
      setImportStatus({
        type: 'error',
        message: 'Import failed while writing to IndexedDB. Existing data was preserved.',
      });
    }
  };

  const validateAndPreviewImport = (rawJson: string) => {
    setPendingImport(null);
    try {
      const result = parseAndMigrateBackup(rawJson);

      if (!result.ok) {
        setImportStatus({
          type: 'error',
          message: result.error,
        });
        return;
      }

      setPendingImport({
        envelope: result.envelope,
        mode: importMode,
        migratedFrom: result.migratedFrom,
      });
      setImportStatus(null);
    } catch {
      setImportStatus({
        type: 'error',
        message: 'Unexpected error validating backup JSON.',
      });
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > MAX_IMPORT_BYTES) {
      setImportStatus({
        type: 'error',
        message: 'Backup file exceeds the 2 MB limit.',
      });
      return;
    }
    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result;
      if (typeof content === 'string') {
        setImportText(content);
        validateAndPreviewImport(content);
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left Column (7 cols): JSON Export & One-Tap Copy to Clipboard */}
      <div className="lg:col-span-7 rounded-2xl bg-white dark:bg-[#131B2E] border border-slate-200 dark:border-slate-800 p-4 sm:p-6 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <FileJson className="w-5 h-5 text-emerald-500" />
            <div>
              <h2 className="font-display text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
                Export &amp; Copy JSON Backup
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Schema v{CURRENT_SCHEMA_VERSION} backup containing {exercises.length} exercises and {logs.length} logged workouts
              </p>
            </div>
          </div>
        </div>

        {/* Primary Export Actions */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => {
              void handleCopyJson();
            }}
            className="min-h-[48px] rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-sm active:scale-[0.99] transition cursor-pointer"
          >
            {copied ? (
              <>
                <Check className="w-4 h-4" />
                <span>Copied JSON to Clipboard!</span>
              </>
            ) : (
              <>
                <Copy className="w-4 h-4" />
                <span>Copy JSON Backup</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleDownloadJsonFile}
            className="min-h-[48px] rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/90 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-100 font-semibold text-sm flex items-center justify-center gap-2 active:scale-[0.99] transition cursor-pointer"
          >
            <Download className="w-4 h-4 text-emerald-500" />
            <span>Download .JSON File</span>
          </button>
        </div>

        {/* Live JSON Payload Inspector */}
        <div>
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 mb-1.5">
            <span>Live JSON Payload Preview</span>
            <span className="font-mono tabular-nums">
              {(formattedJson.length / 1024).toFixed(2)} KB
            </span>
          </div>
          <pre className="w-full h-80 overflow-auto rounded-xl bg-slate-950 text-emerald-300 border border-slate-800 p-4 font-mono text-xs leading-relaxed select-all">
            {formattedJson}
          </pre>
        </div>
      </div>

      {/* Right Column (5 cols): Restore / Import JSON Backup */}
      <div className="lg:col-span-5 space-y-4">
        <div className="rounded-2xl bg-white dark:bg-[#131B2E] border border-slate-200 dark:border-slate-800 p-4 sm:p-6 shadow-sm space-y-4">
          <div className="pb-3 border-b border-slate-100 dark:border-slate-800">
            <h3 className="font-display text-lg sm:text-xl font-bold text-slate-900 dark:text-white">
              Restore from JSON Backup
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Paste a JSON backup or upload a .json file to restore or merge your training history.
            </p>
          </div>

          {/* Merge vs Replace Mode Selector */}
          <div className="flex items-center gap-2 p-1 rounded-xl bg-slate-100 dark:bg-slate-900">
            <button
              type="button"
              onClick={() => {
                setImportMode('merge');
                setPendingImport(null);
              }}
              className={`flex-1 min-h-[44px] rounded-lg text-xs font-semibold transition cursor-pointer ${
                importMode === 'merge'
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Merge with Current Data
            </button>
            <button
              type="button"
              onClick={() => {
                setImportMode('replace');
                setPendingImport(null);
              }}
              className={`flex-1 min-h-[44px] rounded-lg text-xs font-semibold transition cursor-pointer ${
                importMode === 'replace'
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Replace All Data
            </button>
          </div>

          {/* Upload .json file */}
          <label className="w-full min-h-[48px] rounded-xl border border-dashed border-slate-300 dark:border-slate-700 hover:border-emerald-500 flex items-center justify-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300 cursor-pointer transition">
            <Upload className="w-4 h-4 text-emerald-500" />
            <span>Upload .JSON Backup File</span>
            <input
              type="file"
              accept=".json,application/json"
              onChange={handleFileUpload}
              className="hidden"
            />
          </label>

          {/* Or Paste JSON directly */}
          <div className="space-y-2">
            <label
              htmlFor="paste-json-textarea"
              className="block text-xs font-medium text-slate-600 dark:text-slate-300"
            >
              Or Paste Copied JSON String
            </label>
            <textarea
              id="paste-json-textarea"
              rows={5}
              value={importText}
              onChange={(e) => setImportText(e.target.value)}
              placeholder={`{"appName": "${APP_NAME}", "schemaVersion": "${CURRENT_SCHEMA_VERSION}", "data": {...}}`}
              className="w-full rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 p-3 font-mono text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
            <button
              type="button"
              disabled={!importText.trim()}
              onClick={() => validateAndPreviewImport(importText)}
              className="w-full min-h-[44px] rounded-xl bg-slate-900 dark:bg-emerald-600 disabled:opacity-40 text-white text-xs font-semibold hover:bg-slate-800 dark:hover:bg-emerald-500 transition cursor-pointer"
            >
              {importMode === 'replace' ? 'Validate & Preview Replace' : 'Validate & Preview Merge'}
            </button>
          </div>

          {pendingImport && (
            <div
              className={`rounded-xl border p-3.5 space-y-3 text-xs ${
                pendingImport.mode === 'replace'
                  ? 'border-amber-500/40 bg-amber-500/10'
                  : 'border-emerald-500/40 bg-emerald-500/10'
              }`}
            >
              <p
                className={`font-semibold ${
                  pendingImport.mode === 'replace'
                    ? 'text-amber-800 dark:text-amber-300'
                    : 'text-emerald-800 dark:text-emerald-300'
                }`}
              >
                {pendingImport.mode === 'replace'
                  ? `Replace all existing data with ${pendingImport.envelope.data.exercises.length} exercises and ${pendingImport.envelope.data.logs.length} logs? This cannot be undone.`
                  : `Merge ${pendingImport.envelope.data.exercises.length} exercises and ${pendingImport.envelope.data.logs.length} logs into your current data?`}
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    void applyEnvelope(
                      pendingImport.envelope,
                      pendingImport.mode,
                      pendingImport.migratedFrom
                    );
                  }}
                  className={`min-h-[44px] px-4 rounded-xl text-white font-semibold cursor-pointer ${
                    pendingImport.mode === 'replace'
                      ? 'bg-rose-600 hover:bg-rose-500'
                      : 'bg-emerald-600 hover:bg-emerald-500'
                  }`}
                >
                  {pendingImport.mode === 'replace'
                    ? 'Confirm Replace All Data'
                    : 'Confirm Merge Backup'}
                </button>
                <button
                  type="button"
                  onClick={() => setPendingImport(null)}
                  className="min-h-[44px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}

          {importStatus && (
            <div
              role="status"
              className={`rounded-xl p-3 text-xs flex items-start gap-2 ${
                importStatus.type === 'success'
                  ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30'
                  : 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border border-rose-500/30'
              }`}
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{importStatus.message}</span>
            </div>
          )}
        </div>

        {/* Reset to Default Routine */}
        <div className="rounded-2xl bg-white dark:bg-[#131B2E] border border-slate-200 dark:border-slate-800 p-4 sm:p-5 shadow-sm flex flex-wrap items-center justify-between gap-3">
          <div>
            <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200">
              Reset to Default Routine
            </h4>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Restore the starter 9 exercises and sample training logs.
            </p>
          </div>
          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="min-h-[44px] px-3.5 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Demo Data</span>
            </button>
          ) : (
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => {
                  void onResetToDefaults();
                  setConfirmReset(false);
                }}
                className="min-h-[44px] px-3.5 rounded-xl bg-rose-600 text-white text-xs font-semibold cursor-pointer"
              >
                Confirm
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="min-h-[44px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 text-xs text-slate-600 dark:text-slate-300 cursor-pointer"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
