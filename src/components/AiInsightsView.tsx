import { motion } from 'framer-motion';
import { ArrowRight, Mail, Wand2 } from 'lucide-react';
import { useMemo } from 'react';
import type { AppLog } from '../types/appLog';

interface AiInsightsViewProps {
  logs: AppLog[];
  onFilterByQuery: (queryText: string) => void;
}

export function AiInsightsView({ logs, onFilterByQuery }: AiInsightsViewProps) {
  const aiPairs = useMemo(() => {
    const map = new Map<string, { primary: string; secondary: string; count: number }>();
    for (const log of logs) {
      const key = `${log.primaryAi.trim()}__${log.secondaryAi.trim()}`;
      const existing = map.get(key);
      if (existing) {
        existing.count += 1;
      } else {
        map.set(key, {
          primary: log.primaryAi.trim(),
          secondary: log.secondaryAi.trim(),
          count: 1,
        });
      }
    }
    return Array.from(map.values()).sort((a, b) => b.count - a.count);
  }, [logs]);

  const emailGroups = useMemo(() => {
    const map = new Map<string, { emailName: string; emailAddress: string; count: number }>();
    for (const log of logs) {
      const key = log.emailAddress.trim().toLowerCase();
      const existing = map.get(key);
      if (existing) {
        existing.count += 1;
      } else {
        map.set(key, {
          emailName: log.emailName.trim(),
          emailAddress: log.emailAddress.trim(),
          count: 1,
        });
      }
    }
    return Array.from(map.values()).sort((a, b) => b.count - a.count);
  }, [logs]);

  if (logs.length === 0) {
    return (
      <div className="bg-white border border-[#f6d6e3] rounded-2xl p-12 text-center">
        <h3 className="font-display text-xl font-semibold text-[#3d1d2e] mb-2">
          No pairings yet
        </h3>
        <p className="text-sm text-[#8c657a]">
          Once you save a few apps, your favorite AI combinations and email accounts will appear here.
        </p>
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
      className="grid grid-cols-1 lg:grid-cols-2 gap-6"
    >
      {/* AI Combinations */}
      <section className="bg-white border border-[#f6d6e3] rounded-2xl overflow-hidden">
        <div className="px-6 py-4 bg-[#fff5f8] border-b border-[#f6d6e3] flex items-center gap-2.5">
          <Wand2 className="w-4 h-4 text-[#e75c94]" />
          <h2 className="font-display text-lg font-semibold text-[#3d1d2e]">
            Your AI Combinations
          </h2>
        </div>
        <div className="divide-y divide-[#fbe9f0]">
          {aiPairs.map((pair) => (
            <button
              key={`${pair.primary}-${pair.secondary}`}
              type="button"
              onClick={() => onFilterByQuery(pair.primary)}
              className="w-full px-6 py-4 flex items-center justify-between gap-4 hover:bg-[#fff9fb] transition-colors text-left cursor-pointer group"
            >
              <div className="min-w-0">
                <div className="text-sm font-semibold text-[#3d1d2e] truncate">
                  {pair.primary}
                  {pair.secondary ? (
                    <span className="text-[#8c657a] font-normal">
                      {' '}
                      + <span className="font-semibold text-[#cf3d78]">{pair.secondary}</span>
                    </span>
                  ) : (
                    <span className="text-[#a58294] font-normal"> · Solo AI</span>
                  )}
                </div>
                <div className="text-xs text-[#8c657a] font-mono tabular-nums mt-0.5">
                  {pair.count} {pair.count === 1 ? 'app' : 'apps'}
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-[#d8b4c5] group-hover:text-[#e75c94] group-hover:translate-x-0.5 transition-all shrink-0" />
            </button>
          ))}
        </div>
      </section>

      {/* Email Accounts */}
      <section className="bg-white border border-[#f6d6e3] rounded-2xl overflow-hidden">
        <div className="px-6 py-4 bg-[#fff5f8] border-b border-[#f6d6e3] flex items-center gap-2.5">
          <Mail className="w-4 h-4 text-[#e75c94]" />
          <h2 className="font-display text-lg font-semibold text-[#3d1d2e]">
            Saved Email Accounts
          </h2>
        </div>
        <div className="divide-y divide-[#fbe9f0]">
          {emailGroups.map((group) => (
            <button
              key={group.emailAddress}
              type="button"
              onClick={() => onFilterByQuery(group.emailAddress)}
              className="w-full px-6 py-4 flex items-center justify-between gap-4 hover:bg-[#fff9fb] transition-colors text-left cursor-pointer group"
            >
              <div className="min-w-0">
                <div className="text-sm font-semibold text-[#3d1d2e] truncate">
                  {group.emailName}
                </div>
                <div className="text-xs font-mono text-[#8c657a] truncate mt-0.5">
                  {group.emailAddress}
                </div>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                <span className="text-xs font-mono tabular-nums text-[#663d53]">
                  {group.count} {group.count === 1 ? 'app' : 'apps'}
                </span>
                <ArrowRight className="w-4 h-4 text-[#d8b4c5] group-hover:text-[#e75c94] group-hover:translate-x-0.5 transition-all" />
              </div>
            </button>
          ))}
        </div>
      </section>
    </motion.div>
  );
}
