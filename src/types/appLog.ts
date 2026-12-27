export type AppStatus = 'idea' | 'building' | 'done' | 'paused';

export type PublishPlatform = 'none' | 'github' | 'github-vercel' | 'vercel';

export type ViewTab = 'all' | 'favorites' | 'pairs';

export type QuickFilter = 'all' | 'dual' | 'published' | 'building' | 'done';

export type SortField = 'updatedAt' | 'appName' | 'primaryAi' | 'emailName';

export type SortDir = 'asc' | 'desc';

export interface AppLog {
  id: string;
  ownerId: string;
  appName: string;
  primaryAi: string;
  secondaryAi: string;
  emailName: string;
  emailAddress: string;
  publishPlatform: PublishPlatform;
  githubEmail: string;
  vercelEmail: string;
  status: AppStatus;
  notes: string;
  isFavorite: boolean;
  createdAt: number;
  updatedAt: number;
}

export interface AppLogInput {
  appName: string;
  primaryAi: string;
  secondaryAi: string;
  emailName: string;
  emailAddress: string;
  publishPlatform: PublishPlatform;
  githubEmail: string;
  vercelEmail: string;
  status: AppStatus;
  notes: string;
  isFavorite: boolean;
}

export interface AiPreset {
  name: string;
  tintClass: string;
  dotColor: string;
}

export const AI_PRESETS: AiPreset[] = [
  { name: 'Gemini', tintClass: 'text-[#9d2b6c]', dotColor: '#e75c94' },
  { name: 'Claude', tintClass: 'text-[#a14f2d]', dotColor: '#e08b63' },
  { name: 'ChatGPT', tintClass: 'text-[#2b6f63]', dotColor: '#4fa898' },
  { name: 'Lovable', tintClass: 'text-[#b53263]', dotColor: '#f06292' },
  { name: 'Cursor', tintClass: 'text-[#5b4587]', dotColor: '#9b82d1' },
  { name: 'Bolt', tintClass: 'text-[#31639c]', dotColor: '#679bd6' },
  { name: 'v0', tintClass: 'text-[#5b3d4e]', dotColor: '#a67b92' },
  { name: 'Replit', tintClass: 'text-[#9b4c26]', dotColor: '#e68c5c' },
  { name: 'DeepSeek', tintClass: 'text-[#34598c]', dotColor: '#6690cc' },
  { name: 'Copilot', tintClass: 'text-[#6c448a]', dotColor: '#a67ac7' },
];

export const PUBLISH_OPTIONS: {
  value: PublishPlatform;
  label: string;
  colorClass: string;
}[] = [
  { value: 'none', label: 'Not yet', colorClass: 'text-[#b490a2]' },
  { value: 'github', label: 'GitHub', colorClass: 'text-[#5b4587]' },
  { value: 'github-vercel', label: 'GitHub + Vercel', colorClass: 'text-[#cf3d78]' },
  { value: 'vercel', label: 'Vercel', colorClass: 'text-[#3d1d2e]' },
];

export const STATUS_OPTIONS: { value: AppStatus; label: string; colorClass: string }[] = [
  { value: 'idea', label: 'Idea', colorClass: 'text-[#8c5a8a]' },
  { value: 'building', label: 'Building', colorClass: 'text-[#cf3d78]' },
  { value: 'done', label: 'Done', colorClass: 'text-[#2b7a5c]' },
  { value: 'paused', label: 'Paused', colorClass: 'text-[#996842]' },
];

export function getAiPresetStyle(aiName: string): AiPreset {
  const match = AI_PRESETS.find(
    (preset) => preset.name.toLowerCase() === aiName.trim().toLowerCase()
  );
  if (match) return match;
  return {
    name: aiName,
    tintClass: 'text-[#8b3662]',
    dotColor: '#e75c94',
  };
}

export function getPublishMeta(platform: PublishPlatform) {
  return PUBLISH_OPTIONS.find((item) => item.value === platform) ?? PUBLISH_OPTIONS[0];
}
