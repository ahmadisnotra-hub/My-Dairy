import type { AppLog, AppLogInput, PublishPlatform } from '../types/appLog';

// Verbatim constants mirrored from /firebase-blueprint.json for Validation Synchronicity
export const APP_LOG_CONSTRAINTS = {
  ownerId: {
    minLength: 1,
    maxLength: 128,
    pattern: /^[a-zA-Z0-9_-]+$/,
  },
  appName: {
    minLength: 1,
    maxLength: 80,
  },
  primaryAi: {
    minLength: 1,
    maxLength: 40,
  },
  secondaryAi: {
    minLength: 0,
    maxLength: 40,
  },
  emailName: {
    minLength: 1,
    maxLength: 60,
  },
  emailAddress: {
    minLength: 3,
    maxLength: 120,
    pattern: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
  },
  publishPlatform: ['none', 'github', 'github-vercel', 'vercel'] as const,
  githubEmail: {
    minLength: 0,
    maxLength: 120,
    pattern: /^$|^[^\s@]+@[^\s@]+\.[^\s@]+$/,
  },
  vercelEmail: {
    minLength: 0,
    maxLength: 120,
    pattern: /^$|^[^\s@]+@[^\s@]+\.[^\s@]+$/,
  },
  status: ['idea', 'building', 'done', 'paused'] as const,
  notes: {
    minLength: 0,
    maxLength: 300,
  },
} as const;

export interface ValidationErrors {
  appName?: string;
  primaryAi?: string;
  secondaryAi?: string;
  emailName?: string;
  emailAddress?: string;
  githubEmail?: string;
  vercelEmail?: string;
  notes?: string;
}

export function normalizePublishPlatform(value: unknown): PublishPlatform {
  if (
    typeof value === 'string' &&
    APP_LOG_CONSTRAINTS.publishPlatform.includes(value as PublishPlatform)
  ) {
    return value as PublishPlatform;
  }
  return 'none';
}

export function sanitizeAppLogInput(raw: AppLogInput): AppLogInput {
  const publishPlatform = normalizePublishPlatform(raw.publishPlatform);
  const needsGithub = publishPlatform === 'github' || publishPlatform === 'github-vercel';
  const needsVercel = publishPlatform === 'vercel' || publishPlatform === 'github-vercel';

  return {
    appName: raw.appName.trim().slice(0, APP_LOG_CONSTRAINTS.appName.maxLength),
    primaryAi: raw.primaryAi.trim().slice(0, APP_LOG_CONSTRAINTS.primaryAi.maxLength),
    secondaryAi: raw.secondaryAi.trim().slice(0, APP_LOG_CONSTRAINTS.secondaryAi.maxLength),
    emailName: raw.emailName.trim().slice(0, APP_LOG_CONSTRAINTS.emailName.maxLength),
    emailAddress: raw.emailAddress.trim().slice(0, APP_LOG_CONSTRAINTS.emailAddress.maxLength),
    publishPlatform,
    githubEmail: needsGithub
      ? raw.githubEmail.trim().slice(0, APP_LOG_CONSTRAINTS.githubEmail.maxLength)
      : '',
    vercelEmail: needsVercel
      ? raw.vercelEmail.trim().slice(0, APP_LOG_CONSTRAINTS.vercelEmail.maxLength)
      : '',
    status: APP_LOG_CONSTRAINTS.status.includes(raw.status) ? raw.status : 'building',
    notes: raw.notes.trim().slice(0, APP_LOG_CONSTRAINTS.notes.maxLength),
    isFavorite: Boolean(raw.isFavorite),
  };
}

export function validateAppLogInput(raw: AppLogInput): ValidationErrors {
  const errors: ValidationErrors = {};
  const appName = raw.appName.trim();
  const primaryAi = raw.primaryAi.trim();
  const secondaryAi = raw.secondaryAi.trim();
  const emailName = raw.emailName.trim();
  const emailAddress = raw.emailAddress.trim();
  const publishPlatform = normalizePublishPlatform(raw.publishPlatform);
  const githubEmail = raw.githubEmail.trim();
  const vercelEmail = raw.vercelEmail.trim();
  const notes = raw.notes.trim();

  if (appName.length < APP_LOG_CONSTRAINTS.appName.minLength) {
    errors.appName = 'Please enter your app name.';
  } else if (appName.length > APP_LOG_CONSTRAINTS.appName.maxLength) {
    errors.appName = `Keep the app name under ${APP_LOG_CONSTRAINTS.appName.maxLength} characters.`;
  }

  if (primaryAi.length < APP_LOG_CONSTRAINTS.primaryAi.minLength) {
    errors.primaryAi = 'Please pick or type the first AI.';
  } else if (primaryAi.length > APP_LOG_CONSTRAINTS.primaryAi.maxLength) {
    errors.primaryAi = `Keep AI #1 under ${APP_LOG_CONSTRAINTS.primaryAi.maxLength} characters.`;
  }

  if (secondaryAi.length > APP_LOG_CONSTRAINTS.secondaryAi.maxLength) {
    errors.secondaryAi = `Keep AI #2 under ${APP_LOG_CONSTRAINTS.secondaryAi.maxLength} characters.`;
  }

  if (emailName.length < APP_LOG_CONSTRAINTS.emailName.minLength) {
    errors.emailName = 'Please add a name for this email account.';
  } else if (emailName.length > APP_LOG_CONSTRAINTS.emailName.maxLength) {
    errors.emailName = `Keep the email name under ${APP_LOG_CONSTRAINTS.emailName.maxLength} characters.`;
  }

  if (emailAddress.length < APP_LOG_CONSTRAINTS.emailAddress.minLength) {
    errors.emailAddress = 'Please enter the email address.';
  } else if (
    emailAddress.length > APP_LOG_CONSTRAINTS.emailAddress.maxLength ||
    !APP_LOG_CONSTRAINTS.emailAddress.pattern.test(emailAddress)
  ) {
    errors.emailAddress = 'Please enter a valid email address.';
  }

  const needsGithub = publishPlatform === 'github' || publishPlatform === 'github-vercel';
  const needsVercel = publishPlatform === 'vercel' || publishPlatform === 'github-vercel';

  if (needsGithub && githubEmail.length > 0) {
    if (
      githubEmail.length > APP_LOG_CONSTRAINTS.githubEmail.maxLength ||
      !APP_LOG_CONSTRAINTS.githubEmail.pattern.test(githubEmail)
    ) {
      errors.githubEmail = 'Please enter a valid GitHub email.';
    }
  }

  if (needsVercel && vercelEmail.length > 0) {
    if (
      vercelEmail.length > APP_LOG_CONSTRAINTS.vercelEmail.maxLength ||
      !APP_LOG_CONSTRAINTS.vercelEmail.pattern.test(vercelEmail)
    ) {
      errors.vercelEmail = 'Please enter a valid Vercel email.';
    }
  }

  if (notes.length > APP_LOG_CONSTRAINTS.notes.maxLength) {
    errors.notes = `Keep notes under ${APP_LOG_CONSTRAINTS.notes.maxLength} characters.`;
  }

  return errors;
}

function escapeCsvCell(value: string): string {
  // Neutralize CSV formula injection characters when opened in spreadsheets
  const neutralized = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return `"${neutralized.replace(/"/g, '""')}"`;
}

function formatPublishLabel(platform: PublishPlatform): string {
  if (platform === 'github') return 'GitHub';
  if (platform === 'github-vercel') return 'GitHub + Vercel';
  if (platform === 'vercel') return 'Vercel';
  return 'Not yet';
}

export function downloadAppLogsCsv(logs: AppLog[]): void {
  const header = [
    'App Name',
    'AI #1',
    'AI #2',
    'Email Name',
    'Email Address',
    'Published With',
    'GitHub Email',
    'Vercel Email',
    'Status',
    'Favorite',
    'Notes',
  ];
  const rows = logs.map((log) => [
    escapeCsvCell(log.appName),
    escapeCsvCell(log.primaryAi),
    escapeCsvCell(log.secondaryAi),
    escapeCsvCell(log.emailName),
    escapeCsvCell(log.emailAddress),
    escapeCsvCell(formatPublishLabel(log.publishPlatform)),
    escapeCsvCell(log.githubEmail),
    escapeCsvCell(log.vercelEmail),
    escapeCsvCell(log.status),
    escapeCsvCell(log.isFavorite ? 'Yes' : 'No'),
    escapeCsvCell(log.notes),
  ]);
  const csv = [header.join(','), ...rows.map((row) => row.join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `manodairy-apps-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
