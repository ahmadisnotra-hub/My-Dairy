import { AnimatePresence, motion } from 'framer-motion';
import { GitBranch, Globe, Heart, Loader2, X } from 'lucide-react';
import { type FormEvent, useEffect, useState } from 'react';
import {
  APP_LOG_CONSTRAINTS,
  validateAppLogInput,
  type ValidationErrors,
} from '../lib/validation';
import {
  AI_PRESETS,
  PUBLISH_OPTIONS,
  STATUS_OPTIONS,
  type AppLog,
  type AppLogInput,
  type AppStatus,
  type PublishPlatform,
} from '../types/appLog';

interface SavedEmailSuggestion {
  emailName: string;
  emailAddress: string;
}

interface AppLogModalProps {
  open: boolean;
  editingLog: AppLog | null;
  savedEmails: SavedEmailSuggestion[];
  onClose: () => void;
  onSubmit: (input: AppLogInput, editingId?: string) => Promise<void>;
}

const EMPTY_FORM: AppLogInput = {
  appName: '',
  primaryAi: 'Gemini',
  secondaryAi: '',
  emailName: '',
  emailAddress: '',
  publishPlatform: 'none',
  githubEmail: '',
  vercelEmail: '',
  status: 'building',
  notes: '',
  isFavorite: false,
};

export function AppLogModal({
  open,
  editingLog,
  savedEmails,
  onClose,
  onSubmit,
}: AppLogModalProps) {
  const [form, setForm] = useState<AppLogInput>(EMPTY_FORM);
  const [errors, setErrors] = useState<ValidationErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    if (editingLog) {
      setForm({
        appName: editingLog.appName,
        primaryAi: editingLog.primaryAi,
        secondaryAi: editingLog.secondaryAi,
        emailName: editingLog.emailName,
        emailAddress: editingLog.emailAddress,
        publishPlatform: editingLog.publishPlatform,
        githubEmail: editingLog.githubEmail,
        vercelEmail: editingLog.vercelEmail,
        status: editingLog.status,
        notes: editingLog.notes,
        isFavorite: editingLog.isFavorite,
      });
    } else {
      setForm({
        ...EMPTY_FORM,
        emailName: savedEmails[0]?.emailName ?? '',
        emailAddress: savedEmails[0]?.emailAddress ?? '',
      });
    }
    setErrors({});
    setSubmitError(null);
  }, [open, editingLog, savedEmails]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !submitting) {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, submitting, onClose]);

  const showGithubEmail =
    form.publishPlatform === 'github' || form.publishPlatform === 'github-vercel';
  const showVercelEmail =
    form.publishPlatform === 'vercel' || form.publishPlatform === 'github-vercel';

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const validationErrors = validateAppLogInput(form);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setSubmitting(true);
    setSubmitError(null);
    try {
      await onSubmit(form, editingLog?.id);
      onClose();
    } catch {
      setSubmitError('Could not save this app right now. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const applyEmailSuggestion = (suggestion: SavedEmailSuggestion) => {
    setForm((prev) => ({
      ...prev,
      emailName: suggestion.emailName,
      emailAddress: suggestion.emailAddress,
    }));
    setErrors((prev) => ({ ...prev, emailName: undefined, emailAddress: undefined }));
  };

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-title"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={() => !submitting && onClose()}
            className="absolute inset-0 bg-[#3d1d2e]/30 backdrop-blur-[2px]"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 10 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="relative w-full max-w-xl max-h-[90vh] overflow-y-auto bg-white border border-[#f6d6e3] rounded-3xl p-6 sm:p-7"
          >
            <div className="flex items-start justify-between gap-4 mb-6">
              <div>
                <h2
                  id="modal-title"
                  className="font-display text-2xl font-semibold text-[#3d1d2e]"
                >
                  {editingLog ? 'Edit App Entry' : 'Add a New App'}
                </h2>
                <p className="text-sm text-[#8c657a] mt-1">
                  Save the app name, both AIs, email details, and where you published it.
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                disabled={submitting}
                aria-label="Close modal"
                className="w-10 h-10 rounded-xl flex items-center justify-center text-[#8c657a] hover:bg-[#fff0f5] hover:text-[#3d1d2e] transition-colors shrink-0 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={(e) => void handleSubmit(e)} className="space-y-5">
              {/* App Name & Favorite */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label htmlFor="appName" className="text-sm font-semibold text-[#3d1d2e]">
                    App Name
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      setForm((prev) => ({ ...prev, isFavorite: !prev.isFavorite }))
                    }
                    className={`inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-lg transition-colors cursor-pointer ${
                      form.isFavorite
                        ? 'bg-[#fff0f5] text-[#cf3d78]'
                        : 'text-[#8c657a] hover:bg-[#fff8fa]'
                    }`}
                  >
                    <Heart
                      className="w-3.5 h-3.5"
                      fill={form.isFavorite ? '#e75c94' : 'none'}
                    />
                    {form.isFavorite ? 'Favorite' : 'Mark favorite'}
                  </button>
                </div>
                <input
                  id="appName"
                  type="text"
                  maxLength={APP_LOG_CONSTRAINTS.appName.maxLength}
                  value={form.appName}
                  onChange={(e) => {
                    setForm((prev) => ({ ...prev, appName: e.target.value }));
                    if (errors.appName) setErrors((prev) => ({ ...prev, appName: undefined }));
                  }}
                  placeholder="e.g. Pink Study Planner"
                  className="w-full px-4 py-2.5 rounded-xl bg-[#fff8fa] border border-[#f2c8d8] text-sm text-[#3d1d2e] placeholder:text-[#b490a2] focus:outline-none focus:border-[#e75c94] focus:bg-white transition-colors"
                />
                {errors.appName && (
                  <p className="mt-1 text-xs text-[#a82d60]">{errors.appName}</p>
                )}
              </div>

              {/* AI #1 */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label htmlFor="primaryAi" className="text-sm font-semibold text-[#3d1d2e]">
                    AI #1 (First AI)
                  </label>
                  <span className="text-xs text-[#8c657a] font-mono tabular-nums">
                    {form.primaryAi.length}/{APP_LOG_CONSTRAINTS.primaryAi.maxLength}
                  </span>
                </div>
                <div className="flex flex-wrap gap-1.5 mb-2.5">
                  {AI_PRESETS.slice(0, 7).map((preset) => {
                    const active =
                      form.primaryAi.trim().toLowerCase() === preset.name.toLowerCase();
                    return (
                      <button
                        key={`ai1-${preset.name}`}
                        type="button"
                        onClick={() => {
                          setForm((prev) => ({ ...prev, primaryAi: preset.name }));
                          if (errors.primaryAi)
                            setErrors((prev) => ({ ...prev, primaryAi: undefined }));
                        }}
                        className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          active
                            ? 'bg-[#e75c94] text-white'
                            : 'bg-[#fff0f5] text-[#663d53] hover:bg-[#fde2ec]'
                        }`}
                      >
                        {preset.name}
                      </button>
                    );
                  })}
                </div>
                <input
                  id="primaryAi"
                  type="text"
                  maxLength={APP_LOG_CONSTRAINTS.primaryAi.maxLength}
                  value={form.primaryAi}
                  onChange={(e) => {
                    setForm((prev) => ({ ...prev, primaryAi: e.target.value }));
                    if (errors.primaryAi) setErrors((prev) => ({ ...prev, primaryAi: undefined }));
                  }}
                  placeholder="Or type any custom AI name"
                  className="w-full px-4 py-2 rounded-xl bg-[#fff8fa] border border-[#f2c8d8] text-sm text-[#3d1d2e] placeholder:text-[#b490a2] focus:outline-none focus:border-[#e75c94] focus:bg-white transition-colors"
                />
                {errors.primaryAi && (
                  <p className="mt-1 text-xs text-[#a82d60]">{errors.primaryAi}</p>
                )}
              </div>

              {/* AI #2 */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label htmlFor="secondaryAi" className="text-sm font-semibold text-[#3d1d2e]">
                    AI #2 (Second AI — Optional)
                  </label>
                  <span className="text-xs text-[#8c657a] font-mono tabular-nums">
                    {form.secondaryAi.length}/{APP_LOG_CONSTRAINTS.secondaryAi.maxLength}
                  </span>
                </div>
                <div className="flex flex-wrap gap-1.5 mb-2.5">
                  <button
                    type="button"
                    onClick={() => setForm((prev) => ({ ...prev, secondaryAi: '' }))}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      form.secondaryAi.trim() === ''
                        ? 'bg-[#3d1d2e] text-white'
                        : 'bg-[#fff0f5] text-[#663d53] hover:bg-[#fde2ec]'
                    }`}
                  >
                    None
                  </button>
                  {AI_PRESETS.slice(0, 6).map((preset) => {
                    const active =
                      form.secondaryAi.trim().toLowerCase() === preset.name.toLowerCase();
                    return (
                      <button
                        key={`ai2-${preset.name}`}
                        type="button"
                        onClick={() => {
                          setForm((prev) => ({ ...prev, secondaryAi: preset.name }));
                          if (errors.secondaryAi)
                            setErrors((prev) => ({ ...prev, secondaryAi: undefined }));
                        }}
                        className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          active
                            ? 'bg-[#e75c94] text-white'
                            : 'bg-[#fff0f5] text-[#663d53] hover:bg-[#fde2ec]'
                        }`}
                      >
                        {preset.name}
                      </button>
                    );
                  })}
                </div>
                <input
                  id="secondaryAi"
                  type="text"
                  maxLength={APP_LOG_CONSTRAINTS.secondaryAi.maxLength}
                  value={form.secondaryAi}
                  onChange={(e) => {
                    setForm((prev) => ({ ...prev, secondaryAi: e.target.value }));
                    if (errors.secondaryAi)
                      setErrors((prev) => ({ ...prev, secondaryAi: undefined }));
                  }}
                  placeholder="Leave empty if you only used 1 AI"
                  className="w-full px-4 py-2 rounded-xl bg-[#fff8fa] border border-[#f2c8d8] text-sm text-[#3d1d2e] placeholder:text-[#b490a2] focus:outline-none focus:border-[#e75c94] focus:bg-white transition-colors"
                />
                {errors.secondaryAi && (
                  <p className="mt-1 text-xs text-[#a82d60]">{errors.secondaryAi}</p>
                )}
              </div>

              {/* Saved email quick pick */}
              {savedEmails.length > 0 && (
                <div>
                  <span className="text-xs font-medium text-[#8c657a] block mb-1.5">
                    Reuse a saved email
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {savedEmails.slice(0, 5).map((item) => (
                      <button
                        key={`${item.emailName}-${item.emailAddress}`}
                        type="button"
                        onClick={() => applyEmailSuggestion(item)}
                        className="px-3 py-1.5 rounded-lg bg-[#fff8fa] border border-[#f2c8d8] text-xs text-[#663d53] hover:border-[#e75c94] hover:text-[#3d1d2e] transition-colors cursor-pointer"
                      >
                        {item.emailName}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Email Name & Email Address */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="emailName" className="text-sm font-semibold text-[#3d1d2e] block mb-1.5">
                    Email Name
                  </label>
                  <input
                    id="emailName"
                    type="text"
                    maxLength={APP_LOG_CONSTRAINTS.emailName.maxLength}
                    value={form.emailName}
                    onChange={(e) => {
                      setForm((prev) => ({ ...prev, emailName: e.target.value }));
                      if (errors.emailName)
                        setErrors((prev) => ({ ...prev, emailName: undefined }));
                    }}
                    placeholder="e.g. Main Gmail"
                    className="w-full px-4 py-2.5 rounded-xl bg-[#fff8fa] border border-[#f2c8d8] text-sm text-[#3d1d2e] placeholder:text-[#b490a2] focus:outline-none focus:border-[#e75c94] focus:bg-white transition-colors"
                  />
                  {errors.emailName && (
                    <p className="mt-1 text-xs text-[#a82d60]">{errors.emailName}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="emailAddress" className="text-sm font-semibold text-[#3d1d2e] block mb-1.5">
                    Email Address
                  </label>
                  <input
                    id="emailAddress"
                    type="email"
                    maxLength={APP_LOG_CONSTRAINTS.emailAddress.maxLength}
                    value={form.emailAddress}
                    onChange={(e) => {
                      setForm((prev) => ({ ...prev, emailAddress: e.target.value }));
                      if (errors.emailAddress)
                        setErrors((prev) => ({ ...prev, emailAddress: undefined }));
                    }}
                    placeholder="you@example.com"
                    className="w-full px-4 py-2.5 rounded-xl bg-[#fff8fa] border border-[#f2c8d8] text-sm font-mono text-[#3d1d2e] placeholder:font-sans placeholder:text-[#b490a2] focus:outline-none focus:border-[#e75c94] focus:bg-white transition-colors"
                  />
                  {errors.emailAddress && (
                    <p className="mt-1 text-xs text-[#a82d60]">{errors.emailAddress}</p>
                  )}
                </div>
              </div>

              {/* Published With (GitHub / GitHub + Vercel / Vercel) */}
              <div className="pt-2 border-t border-[#f6d6e3]">
                <span className="text-sm font-semibold text-[#3d1d2e] block mb-2">
                  Published With
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 p-1 rounded-xl bg-[#fff0f5]">
                  {PUBLISH_OPTIONS.map((opt) => {
                    const active = form.publishPlatform === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => {
                          setForm((prev) => ({
                            ...prev,
                            publishPlatform: opt.value as PublishPlatform,
                          }));
                          setErrors((prev) => ({
                            ...prev,
                            githubEmail: undefined,
                            vercelEmail: undefined,
                          }));
                        }}
                        className={`py-2 px-2 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                          active
                            ? 'bg-white text-[#cf3d78] shadow-xs'
                            : 'text-[#663d53] hover:text-[#3d1d2e]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>

                <AnimatePresence initial={false}>
                  {(showGithubEmail || showVercelEmail) && (
                    <motion.div
                      initial={{ opacity: 0, y: -4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                      className={`mt-4 grid grid-cols-1 gap-4 ${
                        showGithubEmail && showVercelEmail ? 'sm:grid-cols-2' : ''
                      }`}
                    >
                      {showGithubEmail && (
                        <div>
                          <div className="flex items-center justify-between gap-2 mb-1.5">
                            <label
                              htmlFor="githubEmail"
                              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#3d1d2e]"
                            >
                              <GitBranch className="w-3.5 h-3.5 text-[#5b4587]" />
                              GitHub Email
                            </label>
                            {form.emailAddress.trim() && (
                              <button
                                type="button"
                                onClick={() => {
                                  setForm((prev) => ({
                                    ...prev,
                                    githubEmail: prev.emailAddress.trim(),
                                  }));
                                  if (errors.githubEmail) {
                                    setErrors((prev) => ({
                                      ...prev,
                                      githubEmail: undefined,
                                    }));
                                  }
                                }}
                                className="text-[11px] font-medium text-[#cf3d78] hover:underline cursor-pointer whitespace-nowrap"
                              >
                                Same as app email
                              </button>
                            )}
                          </div>
                          <input
                            id="githubEmail"
                            type="email"
                            maxLength={APP_LOG_CONSTRAINTS.githubEmail.maxLength}
                            value={form.githubEmail}
                            onChange={(e) => {
                              setForm((prev) => ({
                                ...prev,
                                githubEmail: e.target.value,
                              }));
                              if (errors.githubEmail) {
                                setErrors((prev) => ({
                                  ...prev,
                                  githubEmail: undefined,
                                }));
                              }
                            }}
                            placeholder="github@example.com"
                            className="w-full px-3.5 py-2 rounded-xl bg-[#fff8fa] border border-[#f2c8d8] text-xs font-mono text-[#3d1d2e] placeholder:font-sans placeholder:text-[#b490a2] focus:outline-none focus:border-[#e75c94] focus:bg-white transition-colors"
                          />
                          {errors.githubEmail && (
                            <p className="mt-1 text-xs text-[#a82d60]">
                              {errors.githubEmail}
                            </p>
                          )}
                        </div>
                      )}

                      {showVercelEmail && (
                        <div>
                          <div className="flex items-center justify-between gap-2 mb-1.5">
                            <label
                              htmlFor="vercelEmail"
                              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#3d1d2e]"
                            >
                              <Globe className="w-3.5 h-3.5 text-[#cf3d78]" />
                              Vercel Email
                            </label>
                            {(form.githubEmail.trim() || form.emailAddress.trim()) && (
                              <button
                                type="button"
                                onClick={() => {
                                  setForm((prev) => ({
                                    ...prev,
                                    vercelEmail:
                                      prev.githubEmail.trim() || prev.emailAddress.trim(),
                                  }));
                                  if (errors.vercelEmail) {
                                    setErrors((prev) => ({
                                      ...prev,
                                      vercelEmail: undefined,
                                    }));
                                  }
                                }}
                                className="text-[11px] font-medium text-[#cf3d78] hover:underline cursor-pointer whitespace-nowrap"
                              >
                                {showGithubEmail && form.githubEmail.trim()
                                  ? 'Same as GitHub'
                                  : 'Same as app email'}
                              </button>
                            )}
                          </div>
                          <input
                            id="vercelEmail"
                            type="email"
                            maxLength={APP_LOG_CONSTRAINTS.vercelEmail.maxLength}
                            value={form.vercelEmail}
                            onChange={(e) => {
                              setForm((prev) => ({
                                ...prev,
                                vercelEmail: e.target.value,
                              }));
                              if (errors.vercelEmail) {
                                setErrors((prev) => ({
                                  ...prev,
                                  vercelEmail: undefined,
                                }));
                              }
                            }}
                            placeholder="vercel@example.com"
                            className="w-full px-3.5 py-2 rounded-xl bg-[#fff8fa] border border-[#f2c8d8] text-xs font-mono text-[#3d1d2e] placeholder:font-sans placeholder:text-[#b490a2] focus:outline-none focus:border-[#e75c94] focus:bg-white transition-colors"
                          />
                          {errors.vercelEmail && (
                            <p className="mt-1 text-xs text-[#a82d60]">
                              {errors.vercelEmail}
                            </p>
                          )}
                        </div>
                      )}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Status */}
              <div>
                <span className="text-sm font-semibold text-[#3d1d2e] block mb-1.5">
                  Status
                </span>
                <div className="grid grid-cols-4 gap-2 p-1 rounded-xl bg-[#fff0f5]">
                  {STATUS_OPTIONS.map((option) => {
                    const active = form.status === option.value;
                    return (
                      <button
                        key={option.value}
                        type="button"
                        onClick={() =>
                          setForm((prev) => ({
                            ...prev,
                            status: option.value as AppStatus,
                          }))
                        }
                        className={`py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                          active
                            ? 'bg-white text-[#cf3d78] shadow-xs'
                            : 'text-[#663d53] hover:text-[#3d1d2e]'
                        }`}
                      >
                        {option.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Notes */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label htmlFor="notes" className="text-sm font-semibold text-[#3d1d2e]">
                    Notes (Optional)
                  </label>
                  <span className="text-xs text-[#8c657a] font-mono tabular-nums">
                    {form.notes.length}/{APP_LOG_CONSTRAINTS.notes.maxLength}
                  </span>
                </div>
                <textarea
                  id="notes"
                  rows={2}
                  maxLength={APP_LOG_CONSTRAINTS.notes.maxLength}
                  value={form.notes}
                  onChange={(e) => {
                    setForm((prev) => ({ ...prev, notes: e.target.value }));
                    if (errors.notes) setErrors((prev) => ({ ...prev, notes: undefined }));
                  }}
                  placeholder="Anything sweet to remember about this app..."
                  className="w-full px-4 py-2.5 rounded-xl bg-[#fff8fa] border border-[#f2c8d8] text-sm text-[#3d1d2e] placeholder:text-[#b490a2] focus:outline-none focus:border-[#e75c94] focus:bg-white transition-colors resize-none"
                />
                {errors.notes && (
                  <p className="mt-1 text-xs text-[#a82d60]">{errors.notes}</p>
                )}
              </div>

              {submitError && (
                <p className="text-sm text-[#a82d60]" role="alert">
                  {submitError}
                </p>
              )}

              <div className="flex items-center justify-end gap-3 pt-2 border-t border-[#f6d6e3]">
                <button
                  type="button"
                  onClick={onClose}
                  disabled={submitting}
                  className="px-5 py-2.5 rounded-xl text-sm font-medium text-[#663d53] hover:bg-[#fff0f5] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  Cancel
                </button>
                <motion.button
                  whileTap={{ scale: 0.98 }}
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[#e75c94] text-white text-sm font-semibold hover:bg-[#cf3d78] transition-colors disabled:opacity-60 cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e75c94]"
                >
                  {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                  {editingLog ? 'Save Changes' : 'Save App'}
                </motion.button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
