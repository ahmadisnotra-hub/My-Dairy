import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Check,
  Copy,
  Heart,
  Pencil,
  Plus,
  Trash2,
} from 'lucide-react';
import { useState } from 'react';
import {
  STATUS_OPTIONS,
  getAiPresetStyle,
  getPublishMeta,
  type AppLog,
  type AppStatus,
  type SortDir,
  type SortField,
} from '../types/appLog';

interface AppLogTableProps {
  logs: AppLog[];
  totalCount: number;
  loading: boolean;
  sortField: SortField;
  sortDir: SortDir;
  onSort: (field: SortField) => void;
  onToggleFavorite: (log: AppLog) => Promise<void>;
  onUpdateStatus: (log: AppLog, status: AppStatus) => Promise<void>;
  onEdit: (log: AppLog) => void;
  onDelete: (id: string) => Promise<void>;
  onAddNew: () => void;
  onResetFilters: () => void;
}

const EMPTY_DIARY_IMAGE = '/src/assets/images/empty_diary_bow_1798362412699.jpg';

function SortIcon({
  field,
  activeField,
  dir,
}: {
  field: SortField;
  activeField: SortField;
  dir: SortDir;
}) {
  if (field !== activeField) {
    return <ArrowUpDown className="w-3.5 h-3.5 text-[#c79fb3]" />;
  }
  return dir === 'asc' ? (
    <ArrowUp className="w-3.5 h-3.5 text-[#e75c94]" />
  ) : (
    <ArrowDown className="w-3.5 h-3.5 text-[#e75c94]" />
  );
}

export function AppLogTable({
  logs,
  totalCount,
  loading,
  sortField,
  sortDir,
  onSort,
  onToggleFavorite,
  onUpdateStatus,
  onEdit,
  onDelete,
  onAddNew,
  onResetFilters,
}: AppLogTableProps) {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [emptyImgFailed, setEmptyImgFailed] = useState(false);

  const handleCopy = async (key: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      setTimeout(() => {
        setCopiedKey((prev) => (prev === key ? null : prev));
      }, 1500);
    } catch {
      // Clipboard blocked in restricted browser contexts
    }
  };

  if (loading) {
    return (
      <div className="bg-white border border-[#f6d6e3] rounded-2xl overflow-hidden">
        <div className="p-4 border-b border-[#f9e5ed] flex items-center justify-between">
          <div className="h-4 w-28 rounded bg-[#fdeef4] animate-pulse" />
          <div className="h-4 w-20 rounded bg-[#fdeef4] animate-pulse" />
        </div>
        {[0, 1, 2, 3].map((row) => (
          <div
            key={row}
            className="px-5 py-4 border-b border-[#fdf1f6] last:border-b-0 flex items-center gap-6"
          >
            <div className="w-5 h-5 rounded-full bg-[#fdeef4] animate-pulse shrink-0" />
            <div className="h-4 w-36 rounded bg-[#fdeef4] animate-pulse" />
            <div className="h-4 w-20 rounded bg-[#fdeef4] animate-pulse hidden md:block" />
            <div className="h-4 w-28 rounded bg-[#fdeef4] animate-pulse hidden sm:block" />
            <div className="h-4 w-40 rounded bg-[#fdeef4] animate-pulse ml-auto" />
          </div>
        ))}
      </div>
    );
  }

  if (totalCount === 0) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
        className="bg-white border border-[#f6d6e3] rounded-3xl px-6 py-12 sm:py-16 flex flex-col items-center text-center"
      >
        <div className="w-40 h-40 rounded-3xl overflow-hidden mb-5 bg-[#fff8fa] flex items-center justify-center">
          {emptyImgFailed ? (
            <Heart className="w-12 h-12 text-[#f495bb]" />
          ) : (
            <img
              src={EMPTY_DIARY_IMAGE}
              alt="Cute pastel pink diary journal with a satin ribbon bow and pink pen"
              referrerPolicy="no-referrer"
              onError={() => setEmptyImgFailed(true)}
              className="w-full h-full object-cover animate-gentle-float"
            />
          )}
        </div>
        <h3 className="font-display text-2xl font-semibold text-[#3d1d2e] mb-2">
          Your diary is waiting for its first app
        </h3>
        <p className="text-sm text-[#8c657a] max-w-md mb-6 leading-relaxed">
          Add an app to track both AIs you used, the email details, and whether you published it on GitHub or Vercel.
        </p>
        <motion.button
          whileHover={{ y: -1 }}
          whileTap={{ scale: 0.98 }}
          type="button"
          onClick={onAddNew}
          className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#e75c94] text-white text-sm font-semibold hover:bg-[#cf3d78] transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e75c94]"
        >
          <Plus className="w-4 h-4" />
          Add First App
        </motion.button>
      </motion.div>
    );
  }

  if (logs.length === 0) {
    return (
      <div className="bg-white border border-[#f6d6e3] rounded-2xl px-6 py-14 text-center">
        <h3 className="font-display text-xl font-semibold text-[#3d1d2e] mb-2">
          No matching apps found
        </h3>
        <p className="text-sm text-[#8c657a] mb-5">
          Try clearing your search or switching filters to see all saved entries.
        </p>
        <button
          type="button"
          onClick={onResetFilters}
          className="px-5 py-2.5 rounded-xl bg-[#fff0f5] text-[#cf3d78] text-sm font-semibold hover:bg-[#fde2ec] transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          Reset Filters
        </button>
      </div>
    );
  }

  return (
    <div className="bg-white border border-[#f6d6e3] rounded-2xl overflow-hidden">
      {/* Desktop Table */}
      <div className="hidden md:block overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-[#fff5f8] border-b border-[#f6d6e3] text-xs font-semibold text-[#8c657a]">
              <th className="py-3.5 pl-5 pr-2 w-12" aria-label="Favorite">
                Fav
              </th>
              <th className="py-3.5 px-3">
                <button
                  type="button"
                  onClick={() => onSort('appName')}
                  className="inline-flex items-center gap-1.5 hover:text-[#3d1d2e] transition-colors cursor-pointer whitespace-nowrap"
                >
                  App Name
                  <SortIcon field="appName" activeField={sortField} dir={sortDir} />
                </button>
              </th>
              <th className="py-3.5 px-3">
                <button
                  type="button"
                  onClick={() => onSort('primaryAi')}
                  className="inline-flex items-center gap-1.5 hover:text-[#3d1d2e] transition-colors cursor-pointer whitespace-nowrap"
                >
                  AI #1
                  <SortIcon field="primaryAi" activeField={sortField} dir={sortDir} />
                </button>
              </th>
              <th className="py-3.5 px-3 whitespace-nowrap">AI #2</th>
              <th className="py-3.5 px-3">
                <button
                  type="button"
                  onClick={() => onSort('emailName')}
                  className="inline-flex items-center gap-1.5 hover:text-[#3d1d2e] transition-colors cursor-pointer whitespace-nowrap"
                >
                  Email
                  <SortIcon field="emailName" activeField={sortField} dir={sortDir} />
                </button>
              </th>
              <th className="py-3.5 px-3 whitespace-nowrap">Published</th>
              <th className="py-3.5 px-3 whitespace-nowrap">Status</th>
              <th className="py-3.5 pl-2 pr-5 text-right whitespace-nowrap">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#fbe9f0]">
            <AnimatePresence initial={false}>
              {logs.map((log) => {
                const ai1Style = getAiPresetStyle(log.primaryAi);
                const ai2Style = log.secondaryAi ? getAiPresetStyle(log.secondaryAi) : null;
                const publishMeta = getPublishMeta(log.publishPlatform);
                const statusMeta = STATUS_OPTIONS.find((s) => s.value === log.status);
                const isConfirming = confirmDeleteId === log.id;
                const appEmailKey = `${log.id}-app`;
                const ghEmailKey = `${log.id}-gh`;
                const vcEmailKey = `${log.id}-vc`;

                return (
                  <motion.tr
                    key={log.id}
                    layout
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                    className="group hover:bg-[#fff9fb] transition-colors align-top"
                  >
                    <td className="py-3.5 pl-5 pr-2">
                      <motion.button
                        whileTap={{ scale: 0.8 }}
                        type="button"
                        onClick={() => void onToggleFavorite(log)}
                        aria-label={
                          log.isFavorite
                            ? `Remove ${log.appName} from favorites`
                            : `Add ${log.appName} to favorites`
                        }
                        className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-[#fff0f5] transition-colors cursor-pointer"
                      >
                        <Heart
                          className={`w-4 h-4 transition-colors ${
                            log.isFavorite
                              ? 'text-[#e75c94]'
                              : 'text-[#d8b4c5] group-hover:text-[#e75c94]'
                          }`}
                          fill={log.isFavorite ? '#e75c94' : 'none'}
                        />
                      </motion.button>
                    </td>

                    <td className="py-3.5 px-3 max-w-[200px]">
                      <div className="font-semibold text-sm text-[#3d1d2e] truncate">
                        {log.appName}
                      </div>
                      {log.notes && (
                        <div className="text-xs text-[#8c657a] truncate mt-0.5">
                          {log.notes}
                        </div>
                      )}
                    </td>

                    <td className="py-3.5 px-3 text-sm font-medium whitespace-nowrap">
                      <span className={ai1Style.tintClass}>{log.primaryAi}</span>
                    </td>

                    <td className="py-3.5 px-3 text-sm font-medium whitespace-nowrap">
                      {ai2Style ? (
                        <span className={ai2Style.tintClass}>{log.secondaryAi}</span>
                      ) : (
                        <span className="text-[#c79fb3]">—</span>
                      )}
                    </td>

                    <td className="py-3.5 px-3 max-w-[220px]">
                      <div className="text-sm font-medium text-[#3d1d2e] truncate">
                        {log.emailName}
                      </div>
                      <div className="inline-flex items-center gap-1 max-w-full mt-0.5">
                        <span className="font-mono text-[11px] text-[#8c657a] truncate">
                          {log.emailAddress}
                        </span>
                        <button
                          type="button"
                          onClick={() => void handleCopy(appEmailKey, log.emailAddress)}
                          aria-label={`Copy ${log.emailAddress}`}
                          className="w-6 h-6 rounded-md flex items-center justify-center text-[#b490a2] hover:text-[#e75c94] hover:bg-[#fff0f5] transition-colors shrink-0 cursor-pointer"
                        >
                          {copiedKey === appEmailKey ? (
                            <Check className="w-3 h-3 text-[#2b7a5c]" />
                          ) : (
                            <Copy className="w-3 h-3" />
                          )}
                        </button>
                      </div>
                    </td>

                    <td className="py-3.5 px-3 max-w-[240px]">
                      {log.publishPlatform === 'none' ? (
                        <span className="text-sm text-[#c79fb3]">—</span>
                      ) : (
                        <div className="space-y-0.5">
                          <div className={`text-xs font-semibold ${publishMeta.colorClass}`}>
                            {publishMeta.label}
                          </div>
                          {log.githubEmail && (
                            <div className="inline-flex items-center gap-1 max-w-full">
                              <span className="font-mono text-[11px] text-[#663d53] truncate">
                                GH: {log.githubEmail}
                              </span>
                              <button
                                type="button"
                                onClick={() => void handleCopy(ghEmailKey, log.githubEmail)}
                                aria-label={`Copy GitHub email ${log.githubEmail}`}
                                className="w-5 h-5 rounded flex items-center justify-center text-[#b490a2] hover:text-[#e75c94] hover:bg-[#fff0f5] shrink-0 cursor-pointer"
                              >
                                {copiedKey === ghEmailKey ? (
                                  <Check className="w-3 h-3 text-[#2b7a5c]" />
                                ) : (
                                  <Copy className="w-3 h-3" />
                                )}
                              </button>
                            </div>
                          )}
                          {log.vercelEmail && (
                            <div className="inline-flex items-center gap-1 max-w-full">
                              <span className="font-mono text-[11px] text-[#663d53] truncate">
                                VC: {log.vercelEmail}
                              </span>
                              <button
                                type="button"
                                onClick={() => void handleCopy(vcEmailKey, log.vercelEmail)}
                                aria-label={`Copy Vercel email ${log.vercelEmail}`}
                                className="w-5 h-5 rounded flex items-center justify-center text-[#b490a2] hover:text-[#e75c94] hover:bg-[#fff0f5] shrink-0 cursor-pointer"
                              >
                                {copiedKey === vcEmailKey ? (
                                  <Check className="w-3 h-3 text-[#2b7a5c]" />
                                ) : (
                                  <Copy className="w-3 h-3" />
                                )}
                              </button>
                            </div>
                          )}
                        </div>
                      )}
                    </td>

                    <td className="py-3.5 px-3 whitespace-nowrap">
                      <select
                        aria-label={`Status for ${log.appName}`}
                        value={log.status}
                        onChange={(e) =>
                          void onUpdateStatus(log, e.target.value as AppStatus)
                        }
                        className={`bg-transparent text-xs font-semibold focus:outline-none cursor-pointer pr-1 ${
                          statusMeta?.colorClass ?? 'text-[#663d53]'
                        }`}
                      >
                        {STATUS_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </td>

                    <td className="py-3.5 pl-2 pr-5 text-right whitespace-nowrap">
                      {isConfirming ? (
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setConfirmDeleteId(null);
                              void onDelete(log.id);
                            }}
                            className="px-2.5 py-1.5 rounded-lg bg-[#cf3d78] text-white text-xs font-semibold hover:bg-[#a82d60] transition-colors cursor-pointer"
                          >
                            Delete
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="px-2 py-1.5 rounded-lg text-xs font-medium text-[#8c657a] hover:bg-[#fff0f5] cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => onEdit(log)}
                            aria-label={`Edit ${log.appName}`}
                            className="w-8 h-8 rounded-lg flex items-center justify-center text-[#8c657a] hover:text-[#3d1d2e] hover:bg-[#fff0f5] transition-colors cursor-pointer"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(log.id)}
                            aria-label={`Delete ${log.appName}`}
                            className="w-8 h-8 rounded-lg flex items-center justify-center text-[#8c657a] hover:text-[#cf3d78] hover:bg-[#fff0f5] transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      )}
                    </td>
                  </motion.tr>
                );
              })}
            </AnimatePresence>
          </tbody>
        </table>
      </div>

      {/* Mobile Stacked List */}
      <div className="md:hidden divide-y divide-[#fbe9f0]">
        {logs.map((log) => {
          const ai1Style = getAiPresetStyle(log.primaryAi);
          const ai2Style = log.secondaryAi ? getAiPresetStyle(log.secondaryAi) : null;
          const publishMeta = getPublishMeta(log.publishPlatform);
          const isConfirming = confirmDeleteId === log.id;
          const appEmailKey = `m-${log.id}-app`;

          return (
            <div key={`m-${log.id}`} className="p-4 flex flex-col gap-3">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="font-semibold text-base text-[#3d1d2e] truncate">
                    {log.appName}
                  </div>
                  <div className="text-xs text-[#663d53] mt-1 flex items-center gap-2 flex-wrap">
                    <span className={`font-semibold ${ai1Style.tintClass}`}>
                      {log.primaryAi}
                    </span>
                    {ai2Style && (
                      <>
                        <span aria-hidden="true" className="text-[#d8b4c5]">
                          ·
                        </span>
                        <span className={`font-semibold ${ai2Style.tintClass}`}>
                          {log.secondaryAi}
                        </span>
                      </>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => void onToggleFavorite(log)}
                  aria-label="Toggle favorite"
                  className="w-10 h-10 rounded-xl flex items-center justify-center hover:bg-[#fff0f5] shrink-0 cursor-pointer"
                >
                  <Heart
                    className={`w-5 h-5 ${
                      log.isFavorite ? 'text-[#e75c94]' : 'text-[#d8b4c5]'
                    }`}
                    fill={log.isFavorite ? '#e75c94' : 'none'}
                  />
                </button>
              </div>

              <div className="text-xs text-[#663d53] flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <span className="font-semibold text-[#3d1d2e]">{log.emailName}</span>
                  <div className="font-mono text-[#8c657a] truncate mt-0.5">
                    {log.emailAddress}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => void handleCopy(appEmailKey, log.emailAddress)}
                  aria-label="Copy email"
                  className="w-9 h-9 rounded-lg flex items-center justify-center text-[#8c657a] hover:bg-[#fff0f5] shrink-0 cursor-pointer"
                >
                  {copiedKey === appEmailKey ? (
                    <Check className="w-4 h-4 text-[#2b7a5c]" />
                  ) : (
                    <Copy className="w-4 h-4" />
                  )}
                </button>
              </div>

              {log.publishPlatform !== 'none' && (
                <div className="text-xs pt-2 border-t border-[#fdf1f6] space-y-1">
                  <div className={`font-semibold ${publishMeta.colorClass}`}>
                    Published: {publishMeta.label}
                  </div>
                  {log.githubEmail && (
                    <div className="font-mono text-[11px] text-[#663d53] truncate">
                      GitHub: {log.githubEmail}
                    </div>
                  )}
                  {log.vercelEmail && (
                    <div className="font-mono text-[11px] text-[#663d53] truncate">
                      Vercel: {log.vercelEmail}
                    </div>
                  )}
                </div>
              )}

              {log.notes && <p className="text-xs text-[#8c657a]">{log.notes}</p>}

              <div className="flex items-center justify-between pt-2 border-t border-[#fdf1f6]">
                <select
                  aria-label={`Status for ${log.appName}`}
                  value={log.status}
                  onChange={(e) =>
                    void onUpdateStatus(log, e.target.value as AppStatus)
                  }
                  className="bg-transparent text-xs font-semibold text-[#663d53] focus:outline-none py-1 cursor-pointer"
                >
                  {STATUS_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>

                {isConfirming ? (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setConfirmDeleteId(null);
                        void onDelete(log.id);
                      }}
                      className="px-3 py-1.5 rounded-lg bg-[#cf3d78] text-white text-xs font-semibold"
                    >
                      Delete
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(null)}
                      className="px-2 py-1.5 text-xs text-[#8c657a]"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => onEdit(log)}
                      aria-label="Edit app"
                      className="w-9 h-9 rounded-lg flex items-center justify-center text-[#8c657a] hover:bg-[#fff0f5]"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(log.id)}
                      aria-label="Delete app"
                      className="w-9 h-9 rounded-lg flex items-center justify-center text-[#8c657a] hover:bg-[#fff0f5]"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
