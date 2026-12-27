import { useCallback, useEffect, useState } from 'react';
import {
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Timestamp,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { normalizePublishPlatform, sanitizeAppLogInput } from '../lib/validation';
import type { AppLog, AppLogInput, AppStatus } from '../types/appLog';

const COLLECTION_NAME = 'appLogs';
const LOCAL_STORAGE_KEY = 'duoai_diary_logs_v1';

function readLocalLogs(): AppLog[] {
  try {
    const raw = window.localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
      .map((data) => ({
        id: String(data.id ?? createLocalId()),
        ownerId: String(data.ownerId ?? 'local'),
        appName: String(data.appName ?? ''),
        primaryAi: String(data.primaryAi ?? ''),
        secondaryAi: String(data.secondaryAi ?? ''),
        emailName: String(data.emailName ?? ''),
        emailAddress: String(data.emailAddress ?? ''),
        publishPlatform: normalizePublishPlatform(data.publishPlatform),
        githubEmail: String(data.githubEmail ?? ''),
        vercelEmail: String(data.vercelEmail ?? ''),
        status: (data.status as AppStatus) ?? 'building',
        notes: String(data.notes ?? ''),
        isFavorite: Boolean(data.isFavorite),
        createdAt: typeof data.createdAt === 'number' ? data.createdAt : Date.now(),
        updatedAt: typeof data.updatedAt === 'number' ? data.updatedAt : Date.now(),
      }))
      .sort((a, b) => b.updatedAt - a.updatedAt);
  } catch {
    return [];
  }
}

function writeLocalLogs(items: AppLog[]): void {
  try {
    window.localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(items));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

function createLocalId(): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let result = '';
  for (let i = 0; i < 20; i += 1) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

function toMs(val: unknown, fallback: number): number {
  if (typeof val === 'number') return val;
  if (val && typeof val === 'object' && 'toMillis' in val) {
    return (val as Timestamp).toMillis();
  }
  return fallback;
}

interface UseAppLogsResult {
  logs: AppLog[];
  loading: boolean;
  error: string | null;
  addLog: (input: AppLogInput) => Promise<void>;
  updateLog: (id: string, input: AppLogInput) => Promise<void>;
  toggleFavorite: (log: AppLog) => Promise<void>;
  updateStatus: (log: AppLog, status: AppStatus) => Promise<void>;
  deleteLog: (id: string) => Promise<void>;
}

export function useAppLogs(authReady: boolean, uid: string | undefined): UseAppLogsResult {
  const [logs, setLogs] = useState<AppLog[]>(() => readLocalLogs());
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!authReady) {
      return;
    }

    if (!uid) {
      setLogs(readLocalLogs());
      setLoading(false);
      setError(null);
      return;
    }

    setLoading(true);
    setError(null);

    const liveQuery = query(
      collection(db, COLLECTION_NAME),
      where('ownerId', '==', uid),
      limit(100)
    );

    const unsubscribe = onSnapshot(
      liveQuery,
      (snapshot) => {
        const now = Date.now();
        const items: AppLog[] = snapshot.docs.map((snap) => {
          const data = snap.data();
          return {
            id: snap.id,
            ownerId: String(data.ownerId ?? ''),
            appName: String(data.appName ?? ''),
            primaryAi: String(data.primaryAi ?? ''),
            secondaryAi: String(data.secondaryAi ?? ''),
            emailName: String(data.emailName ?? ''),
            emailAddress: String(data.emailAddress ?? ''),
            publishPlatform: normalizePublishPlatform(data.publishPlatform),
            githubEmail: String(data.githubEmail ?? ''),
            vercelEmail: String(data.vercelEmail ?? ''),
            status: (data.status as AppStatus) ?? 'building',
            notes: String(data.notes ?? ''),
            isFavorite: Boolean(data.isFavorite),
            createdAt: toMs(data.createdAt, now),
            updatedAt: toMs(data.updatedAt, now),
          };
        });
        items.sort((a, b) => b.updatedAt - a.updatedAt);
        setLogs(items);
        writeLocalLogs(items);
        setLoading(false);
      },
      (err) => {
        setLoading(false);
        setError('Cloud sync paused. Your saved apps are still available on this device.');
        try {
          handleFirestoreError(err, OperationType.LIST, COLLECTION_NAME);
        } catch {
          // Structured error logged via handleFirestoreError
        }
      }
    );

    return unsubscribe;
  }, [authReady, uid]);

  const addLog = useCallback(
    async (rawInput: AppLogInput) => {
      const clean = sanitizeAppLogInput(rawInput);
      const now = Date.now();

      if (!uid) {
        const next: AppLog = {
          id: createLocalId(),
          ownerId: 'local',
          appName: clean.appName,
          primaryAi: clean.primaryAi,
          secondaryAi: clean.secondaryAi,
          emailName: clean.emailName,
          emailAddress: clean.emailAddress,
          publishPlatform: clean.publishPlatform,
          githubEmail: clean.githubEmail,
          vercelEmail: clean.vercelEmail,
          status: clean.status,
          notes: clean.notes,
          isFavorite: clean.isFavorite,
          createdAt: now,
          updatedAt: now,
        };
        setLogs((prev) => {
          const updated = [next, ...prev];
          writeLocalLogs(updated);
          return updated;
        });
        return;
      }

      const newRef = doc(collection(db, COLLECTION_NAME));
      try {
        await setDoc(newRef, {
          ownerId: uid,
          appName: clean.appName,
          primaryAi: clean.primaryAi,
          secondaryAi: clean.secondaryAi,
          emailName: clean.emailName,
          emailAddress: clean.emailAddress,
          publishPlatform: clean.publishPlatform,
          githubEmail: clean.githubEmail,
          vercelEmail: clean.vercelEmail,
          status: clean.status,
          notes: clean.notes,
          isFavorite: clean.isFavorite,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `${COLLECTION_NAME}/${newRef.id}`);
      }
    },
    [uid]
  );

  const updateLog = useCallback(
    async (id: string, rawInput: AppLogInput) => {
      const clean = sanitizeAppLogInput(rawInput);
      const now = Date.now();

      if (!uid) {
        setLogs((prev) => {
          const updated = prev
            .map((item) =>
              item.id === id
                ? {
                    ...item,
                    appName: clean.appName,
                    primaryAi: clean.primaryAi,
                    secondaryAi: clean.secondaryAi,
                    emailName: clean.emailName,
                    emailAddress: clean.emailAddress,
                    publishPlatform: clean.publishPlatform,
                    githubEmail: clean.githubEmail,
                    vercelEmail: clean.vercelEmail,
                    status: clean.status,
                    notes: clean.notes,
                    isFavorite: clean.isFavorite,
                    updatedAt: now,
                  }
                : item
            )
            .sort((a, b) => b.updatedAt - a.updatedAt);
          writeLocalLogs(updated);
          return updated;
        });
        return;
      }

      const docRef = doc(db, COLLECTION_NAME, id);
      try {
        await updateDoc(docRef, {
          appName: clean.appName,
          primaryAi: clean.primaryAi,
          secondaryAi: clean.secondaryAi,
          emailName: clean.emailName,
          emailAddress: clean.emailAddress,
          publishPlatform: clean.publishPlatform,
          githubEmail: clean.githubEmail,
          vercelEmail: clean.vercelEmail,
          status: clean.status,
          notes: clean.notes,
          isFavorite: clean.isFavorite,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `${COLLECTION_NAME}/${id}`);
      }
    },
    [uid]
  );

  const toggleFavorite = useCallback(
    async (log: AppLog) => {
      if (!uid) {
        const now = Date.now();
        setLogs((prev) => {
          const updated = prev.map((item) =>
            item.id === log.id
              ? { ...item, isFavorite: !item.isFavorite, updatedAt: now }
              : item
          );
          writeLocalLogs(updated);
          return updated;
        });
        return;
      }

      const docRef = doc(db, COLLECTION_NAME, log.id);
      try {
        await updateDoc(docRef, {
          isFavorite: !log.isFavorite,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `${COLLECTION_NAME}/${log.id}`);
      }
    },
    [uid]
  );

  const updateStatus = useCallback(
    async (log: AppLog, status: AppStatus) => {
      if (log.status === status) return;
      if (!uid) {
        const now = Date.now();
        setLogs((prev) => {
          const updated = prev.map((item) =>
            item.id === log.id ? { ...item, status, updatedAt: now } : item
          );
          writeLocalLogs(updated);
          return updated;
        });
        return;
      }

      const docRef = doc(db, COLLECTION_NAME, log.id);
      try {
        await updateDoc(docRef, {
          status,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `${COLLECTION_NAME}/${log.id}`);
      }
    },
    [uid]
  );

  const deleteLog = useCallback(
    async (id: string) => {
      if (!uid) {
        setLogs((prev) => {
          const updated = prev.filter((item) => item.id !== id);
          writeLocalLogs(updated);
          return updated;
        });
        return;
      }

      const docRef = doc(db, COLLECTION_NAME, id);
      try {
        await deleteDoc(docRef);
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `${COLLECTION_NAME}/${id}`);
      }
    },
    [uid]
  );

  return {
    logs,
    loading,
    error,
    addLog,
    updateLog,
    toggleFavorite,
    updateStatus,
    deleteLog,
  };
}
