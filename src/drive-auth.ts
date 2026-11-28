import type { Plan } from './plan-model';
import { createAppBackupBlob } from './app-backup';
import { markBackupDone } from './backup-reminder';
import { uploadDriveBackup } from './drive-backup';

/** معرّف عميل OAuth الثابت للتطبيق (ليس سرًّا؛ مقيّد بنطاق GitHub Pages). */
export const DRIVE_CLIENT_ID = '292284163143-9kah7op1ltvuno3rb0ptshdohp3qcgfn.apps.googleusercontent.com';
export const DRIVE_LINKED_KEY = 'nabd-al-injaz:ui:drive-linked';
const scope = 'https://www.googleapis.com/auth/drive.appdata';

type TokenReply = { access_token?: string; expires_in?: number; error?: string };
type TokenClient = { requestAccessToken: (options?: { prompt?: string }) => void };
type GoogleApi = { accounts: { oauth2: { initTokenClient: (config: { client_id: string; scope: string; callback: (reply: TokenReply) => void; error_callback: () => void }) => TokenClient } } };
declare global { interface Window { google?: GoogleApi } }

let scriptPromise: Promise<void> | null = null;
export function loadGoogle(): Promise<void> {
  if (window.google?.accounts?.oauth2) return Promise.resolve();
  if (scriptPromise) return scriptPromise;
  scriptPromise = new Promise<void>((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.onload = () => (window.google?.accounts?.oauth2 ? resolve() : reject(new Error('تعذر تحميل خدمة Google.')));
    script.onerror = () => reject(new Error('تعذر تحميل خدمة Google. تحقق من الاتصال.'));
    document.head.appendChild(script);
  }).catch((error) => { scriptPromise = null; throw error; });
  return scriptPromise;
}

export function isDriveLinked(): boolean {
  try { return localStorage.getItem(DRIVE_LINKED_KEY) === '1'; } catch { return false; }
}

let cached: { token: string; until: number } | null = null;

/** يطلب رمز دخول؛ يُعاد استخدامه داخل الجلسة، ولا تظهر شاشة الموافقة إلا في أول ربط. */
export async function requestDriveToken(): Promise<string> {
  if (cached && cached.until > Date.now()) return cached.token;
  await loadGoogle();
  const google = window.google;
  if (!google) throw new Error('تعذر تحميل خدمة Google.');
  const linked = isDriveLinked();
  return new Promise<string>((resolve, reject) => {
    google.accounts.oauth2.initTokenClient({
      client_id: DRIVE_CLIENT_ID,
      scope,
      callback: (reply) => {
        if (!reply.access_token) { reject(new Error('لم يكتمل الاتصال بحساب Google.')); return; }
        cached = { token: reply.access_token, until: Date.now() + ((reply.expires_in ?? 3600) - 60) * 1000 };
        try { localStorage.setItem(DRIVE_LINKED_KEY, '1'); } catch { /* اختياري */ }
        resolve(reply.access_token);
      },
      error_callback: () => reject(new Error('أُغلق اتصال Google أو تعذر فتحه.')),
    }).requestAccessToken({ prompt: linked ? '' : 'consent' });
  });
}

export function forgetDriveToken() { cached = null; }

/** حفظ نسخة كاملة على Drive بضغطة واحدة. */
export async function backupToDrive(plans: Plan[]): Promise<void> {
  const token = await requestDriveToken();
  try {
    await uploadDriveBackup(token, await createAppBackupBlob(plans));
  } catch (error) {
    forgetDriveToken();
    throw error;
  }
  markBackupDone();
}
