import { onAuthStateChanged, type User } from 'firebase/auth';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import {
  Check,
  Download,
  Flower2,
  Plus,
  Search,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { AiInsightsView } from './components/AiInsightsView';
import { AppLogModal } from './components/AppLogModal';
import { AppLogTable } from './components/AppLogTable';
import { ErrorBoundary } from './components/ErrorBoundary';
import { useAppLogs } from './hooks/useAppLogs';
import { auth } from './lib/firebase';
import { downloadAppLogsCsv } from './lib/validation';
import type {
  AppLog,
  AppLogInput,
  AppStatus,
  QuickFilter,
  SortDir,
  SortField,
  ViewTab,
} from './types/appLog';

const HERO_DESK_IMAGE = '/src/assets/images/hero_pink_desk_1798362411701.jpg';
const APP_LOGO_IMAGE = '/src/assets/images/manodairy_graphic_logo_1798364986780.jpg';
const OWNER_NAME = 'Mahnoor Fatima';

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);

  const [viewTab, setViewTab] = useState<ViewTab>('all');
  const [quickFilter, setQuickFilter] = useState<QuickFilter>('all');
  const [aiFilter, setAiFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortField, setSortField] = useState<SortField>('updatedAt');
  const [sortDir, setSortDir] = useState<SortDir>('desc');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingLog, setEditingLog] = useState<AppLog | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [logoImgFailed, setLogoImgFailed] = useState(false);

  useEffect(() => {
    return onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthReady(true);
    });
  }, []);

  const {
    logs,
    loading,
    error,
    addLog,
    updateLog,
    toggleFavorite,
    updateStatus,
    deleteLog,
  } = useAppLogs(authReady, user?.uid);

  const showToast = (message: string) => {
    setToast(message);
    setTimeout(() => {
      setToast((prev) => (prev === message ? null : prev));
    }, 2400);
  };

  const uniqueAis = useMemo(() => {
    const set = new Set<string>();
    for (const log of logs) {
      if (log.primaryAi.trim()) set.add(log.primaryAi.trim());
      if (log.secondaryAi.trim()) set.add(log.secondaryAi.trim());
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [logs]);

  const savedEmails = useMemo(() => {
    const map = new Map<string, { emailName: string; emailAddress: string }>();
    for (const log of logs) {
      const key = log.emailAddress.trim().toLowerCase();
      if (key && !map.has(key)) {
        map.set(key, {
          emailName: log.emailName.trim(),
          emailAddress: log.emailAddress.trim(),
        });
      }
    }
    return Array.from(map.values());
  }, [logs]);

  const stats = useMemo(() => {
    const dualCount = logs.filter((l) => l.secondaryAi.trim().length > 0).length;
    const publishedCount = logs.filter((l) => l.publishPlatform !== 'none').length;
    const favCount = logs.filter((l) => l.isFavorite).length;
    return {
      total: logs.length,
      dual: dualCount,
      published: publishedCount,
      favorites: favCount,
    };
  }, [logs]);

  const filteredLogs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = logs.filter((log) => {
      if (viewTab === 'favorites' && !log.isFavorite) return false;
      if (quickFilter === 'dual' && !log.secondaryAi.trim()) return false;
      if (quickFilter === 'published' && log.publishPlatform === 'none') return false;
      if (quickFilter === 'building' && log.status !== 'building') return false;
      if (quickFilter === 'done' && log.status !== 'done') return false;
      if (aiFilter !== 'all') {
        const target = aiFilter.toLowerCase();
        const matches1 = log.primaryAi.trim().toLowerCase() === target;
        const matches2 = log.secondaryAi.trim().toLowerCase() === target;
        if (!matches1 && !matches2) return false;
      }
      if (q) {
        const hay = [
          log.appName,
          log.primaryAi,
          log.secondaryAi,
          log.emailName,
          log.emailAddress,
          log.publishPlatform === 'github-vercel'
            ? 'github vercel'
            : log.publishPlatform === 'none'
              ? ''
              : log.publishPlatform,
          log.githubEmail,
          log.vercelEmail,
          log.notes,
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    list.sort((a, b) => {
      let cmp = 0;
      if (sortField === 'updatedAt') {
        cmp = a.updatedAt - b.updatedAt;
      } else {
        cmp = a[sortField].localeCompare(b[sortField]);
      }
      return sortDir === 'asc' ? cmp : -cmp;
    });

    return list;
  }, [logs, viewTab, quickFilter, aiFilter, searchQuery, sortField, sortDir]);

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortDir(field === 'updatedAt' ? 'desc' : 'asc');
    }
  };

  const handleOpenAdd = () => {
    setEditingLog(null);
    setModalOpen(true);
  };

  const handleOpenEdit = (log: AppLog) => {
    setEditingLog(log);
    setModalOpen(true);
  };

  const handleSave = async (input: AppLogInput, editingId?: string) => {
    if (editingId) {
      await updateLog(editingId, input);
      showToast('Changes saved to ManoDairy');
    } else {
      await addLog(input);
      showToast('New app added to ManoDairy');
    }
  };

  const handleToggleFavorite = async (log: AppLog) => {
    try {
      await toggleFavorite(log);
    } catch {
      showToast('Could not update favorite right now');
    }
  };

  const handleUpdateStatus = async (log: AppLog, status: AppStatus) => {
    try {
      await updateStatus(log, status);
      showToast(`Status updated to ${status}`);
    } catch {
      showToast('Could not update status right now');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteLog(id);
      showToast('App removed from ManoDairy');
    } catch {
      showToast('Could not delete this entry right now');
    }
  };

  const handleResetFilters = () => {
    setSearchQuery('');
    setQuickFilter('all');
    setAiFilter('all');
    setViewTab('all');
  };

  return (
    <ErrorBoundary>
      <MotionConfig reducedMotion="user">
        <div className="min-h-screen bg-[#fff8fa] text-[#3d1d2e] flex flex-col">
          {/* Top Bar Contract: 3 zones */}
          <header className="sticky top-0 z-30 bg-[#fff8fa]/95 backdrop-blur-sm border-b border-[#f6d6e3]">
            <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
              <button
                type="button"
                onClick={() => setViewTab('all')}
                className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 cursor-pointer"
              >
                {logoImgFailed ? (
                  <span className="w-9 h-9 rounded-xl bg-[#fde2ec] flex items-center justify-center text-[#cf3d78]">
                    <Flower2 className="w-5 h-5" />
                  </span>
                ) : (
                  <img
                    src={APP_LOGO_IMAGE}
                    alt="ManoDairy logo"
                    referrerPolicy="no-referrer"
                    onError={() => setLogoImgFailed(true)}
                    className="w-10 h-10 rounded-xl object-cover border border-[#f5d0de]"
                  />
                )}
                <span className="font-display text-2xl font-semibold tracking-tight text-[#3d1d2e]">
                  ManoDairy
                </span>
              </button>

              <nav className="hidden sm:flex items-center gap-7 text-sm font-medium">
                {(
                  [
                    { id: 'all', label: 'All Apps' },
                    { id: 'favorites', label: 'Favorites' },
                    { id: 'pairs', label: 'AI Pairs' },
                  ] as const
                ).map((item) => {
                  const active = viewTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setViewTab(item.id)}
                      className={`relative py-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        active
                          ? 'text-[#cf3d78]'
                          : 'text-[#663d53] hover:text-[#3d1d2e]'
                      }`}
                    >
                      {item.label}
                      {active && (
                        <motion.span
                          layoutId="nav-underline"
                          transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                          className="absolute left-0 right-0 bottom-0 h-0.5 rounded-full bg-[#e75c94]"
                        />
                      )}
                    </button>
                  );
                })}
              </nav>

              <motion.button
                whileTap={{ scale: 0.97 }}
                type="button"
                onClick={handleOpenAdd}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#e75c94] text-white text-sm font-semibold hover:bg-[#cf3d78] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e75c94]"
              >
                <Plus className="w-4 h-4" />
                Add App
              </motion.button>
            </div>
          </header>

          <main className="flex-1 w-full max-w-6xl mx-auto px-6 py-8">
            {/* Mobile Tab Switcher */}
            <div className="sm:hidden flex items-center gap-1 p-1 mb-6 rounded-xl bg-[#fff0f5]">
              {(
                [
                  { id: 'all', label: 'All Apps' },
                  { id: 'favorites', label: 'Favorites' },
                  { id: 'pairs', label: 'AI Pairs' },
                ] as const
              ).map((item) => (
                <button
                  key={`m-${item.id}`}
                  type="button"
                  onClick={() => setViewTab(item.id)}
                  className={`flex-1 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                    viewTab === item.id
                      ? 'bg-white text-[#cf3d78]'
                      : 'text-[#663d53]'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            {/* Hero Intro Band */}
            <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch mb-8">
              <div className="lg:col-span-7 flex flex-col justify-center">
                <h1 className="font-display text-[clamp(2rem,3.4vw,2.75rem)] font-semibold leading-[1.12] tracking-tight text-[#3d1d2e] text-balance mb-3">
                  Hi {OWNER_NAME}, here are all your apps
                </h1>
                <p className="text-sm sm:text-base text-[#663d53] leading-relaxed max-w-xl mb-6">
                  Track every app, both AIs used, your email details, and whether it was published on GitHub or Vercel.
                </p>

                {/* Clean inline stats row with hairline dividers */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-y-4 border-y border-[#f6d6e3] py-4">
                  <div className="pr-4 sm:border-r border-[#f6d6e3]">
                    <div className="font-mono tabular-nums text-2xl font-medium text-[#3d1d2e]">
                      {stats.total}
                    </div>
                    <div className="text-xs text-[#8c657a] mt-0.5">Total apps</div>
                  </div>
                  <div className="sm:px-4 sm:border-r border-[#f6d6e3]">
                    <div className="font-mono tabular-nums text-2xl font-medium text-[#cf3d78]">
                      {stats.dual}
                    </div>
                    <div className="text-xs text-[#8c657a] mt-0.5">Built with 2 AIs</div>
                  </div>
                  <div className="pr-4 sm:px-4 sm:border-r border-[#f6d6e3]">
                    <div className="font-mono tabular-nums text-2xl font-medium text-[#5b4587]">
                      {stats.published}
                    </div>
                    <div className="text-xs text-[#8c657a] mt-0.5">Published</div>
                  </div>
                  <div className="sm:pl-4">
                    <div className="font-mono tabular-nums text-2xl font-medium text-[#3d1d2e]">
                      {stats.favorites}
                    </div>
                    <div className="text-xs text-[#8c657a] mt-0.5">Favorites</div>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-5 hidden sm:flex">
                <div className="w-full h-52 lg:h-full max-h-60 rounded-3xl overflow-hidden border border-[#f6d6e3] bg-[#fff0f5] flex items-center justify-center">
                  {heroImgFailed ? (
                    <Flower2 className="w-12 h-12 text-[#f495bb]" />
                  ) : (
                    <img
                      src={HERO_DESK_IMAGE}
                      alt="Cute blush pink desk with a laptop, tiny ribbon bow, floral diary, strawberry milk, and tulips"
                      referrerPolicy="no-referrer"
                      onError={() => setHeroImgFailed(true)}
                      className="w-full h-full object-cover"
                    />
                  )}
                </div>
              </div>
            </section>

            {error && (
              <div
                role="alert"
                className="mb-6 px-4 py-3 rounded-xl bg-[#fff0f5] border border-[#f4b3cc] text-sm text-[#a82d60]"
              >
                {error}
              </div>
            )}

            {viewTab === 'pairs' ? (
              <AiInsightsView
                logs={logs}
                onFilterByQuery={(q) => {
                  setSearchQuery(q);
                  setQuickFilter('all');
                  setAiFilter('all');
                  setViewTab('all');
                }}
              />
            ) : (
              <>
                {/* Toolbar: Search, Quick Filters, AI Filter, Export CSV */}
                <section className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 mb-4">
                  <div className="relative flex-1 max-w-md">
                    <Search className="w-4 h-4 text-[#b490a2] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search app, AI, GitHub, Vercel, or email..."
                      className="w-full pl-10 pr-9 py-2.5 rounded-xl bg-white border border-[#f6d6e3] text-sm text-[#3d1d2e] placeholder:text-[#b490a2] focus:outline-none focus:border-[#e75c94] transition-colors"
                    />
                    {searchQuery && (
                      <button
                        type="button"
                        onClick={() => setSearchQuery('')}
                        aria-label="Clear search"
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 w-6 h-6 rounded-md flex items-center justify-center text-[#8c657a] hover:bg-[#fff0f5] cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#fff0f5]">
                      {(
                        [
                          { id: 'all', label: 'All' },
                          { id: 'dual', label: '2 AIs' },
                          { id: 'published', label: 'Published' },
                          { id: 'building', label: 'Building' },
                          { id: 'done', label: 'Done' },
                        ] as const
                      ).map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setQuickFilter(opt.id)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                            quickFilter === opt.id
                              ? 'bg-white text-[#cf3d78]'
                              : 'text-[#663d53] hover:text-[#3d1d2e]'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>

                    {uniqueAis.length > 0 && (
                      <select
                        aria-label="Filter by AI"
                        value={aiFilter}
                        onChange={(e) => setAiFilter(e.target.value)}
                        className="px-3.5 py-2 rounded-xl bg-white border border-[#f6d6e3] text-xs font-semibold text-[#663d53] focus:outline-none focus:border-[#e75c94] cursor-pointer"
                      >
                        <option value="all">All AIs</option>
                        {uniqueAis.map((ai) => (
                          <option key={ai} value={ai}>
                            {ai}
                          </option>
                        ))}
                      </select>
                    )}

                    {logs.length > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          downloadAppLogsCsv(filteredLogs);
                          showToast('Downloaded CSV backup');
                        }}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-[#f6d6e3] text-xs font-semibold text-[#663d53] hover:border-[#e75c94] hover:text-[#cf3d78] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5" />
                        Export CSV
                      </button>
                    )}
                  </div>
                </section>

                {/* Cute Main Data Table */}
                <AppLogTable
                  logs={filteredLogs}
                  totalCount={logs.length}
                  loading={loading}
                  sortField={sortField}
                  sortDir={sortDir}
                  onSort={handleSort}
                  onToggleFavorite={handleToggleFavorite}
                  onUpdateStatus={handleUpdateStatus}
                  onEdit={handleOpenEdit}
                  onDelete={handleDelete}
                  onAddNew={handleOpenAdd}
                  onResetFilters={handleResetFilters}
                />
              </>
            )}
          </main>

          <footer className="max-w-6xl w-full mx-auto px-6 py-6 border-t border-[#f6d6e3] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-[#8c657a]">
            <span>ManoDairy · Made for {OWNER_NAME}</span>
            <span>Auto-saved on this device</span>
          </footer>

          <AppLogModal
            open={modalOpen}
            editingLog={editingLog}
            savedEmails={savedEmails}
            onClose={() => setModalOpen(false)}
            onSubmit={handleSave}
          />

          {/* Smooth Toast Notification */}
          <AnimatePresence>
            {toast && (
              <motion.div
                initial={{ opacity: 0, y: 16, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 10, scale: 0.96 }}
                transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                role="status"
                className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#3d1d2e] text-white text-sm font-medium shadow-lg whitespace-nowrap"
              >
                <Check className="w-4 h-4 text-[#f495bb]" />
                {toast}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </MotionConfig>
    </ErrorBoundary>
  );
}
