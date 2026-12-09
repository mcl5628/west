/* Everything the admin page needs from Supabase: sign in, save, upload photos.
   Loaded only when SUPABASE is filled in (config.js), and only on the admin page. */
import { createClient } from '@supabase/supabase-js';
import { SUPABASE } from './config.js';
import { newId } from './store.js';

const BUCKET = 'site-images';
const sb = createClient(SUPABASE.url, SUPABASE.anonKey);

export async function getUser() {
  const { data } = await sb.auth.getSession();
  return data && data.session ? data.session.user : null;
}

export async function signIn(email, password) {
  const { data, error } = await sb.auth.signInWithPassword({ email: email, password: password });
  if (error) throw error;
  return data.user;
}

export async function signOut() { await sb.auth.signOut(); }

/* Writes everything the website shows. Pass null to clear it (the site then shows config.js again). */
export async function saveContent(content) {
  const { error } = await sb.from('site_content').upsert({ id: 1, data: content || {}, updated_at: new Date().toISOString() });
  if (error) throw error;
}

/* Uploads one JPEG and returns its public address. */
export async function uploadImage(blob) {
  const name = newId() + '-' + Date.now().toString(36) + '.jpg';
  const { error } = await sb.storage.from(BUCKET).upload(name, blob, { contentType: 'image/jpeg', cacheControl: '31536000', upsert: false });
  if (error) throw error;
  return sb.storage.from(BUCKET).getPublicUrl(name).data.publicUrl;
}

/* Turns a Supabase error into a sentence the owner can act on. */
export function friendly(err) {
  const msg = String((err && (err.message || err.error_description)) || err || '');
  const status = err && (err.status || err.statusCode);
  if (/invalid login credentials/i.test(msg)) return 'That email or password is not right.';
  if (/email not confirmed/i.test(msg)) return 'This email is not confirmed yet. Confirm it in Supabase (Authentication > Users).';
  if (/row-level security|violates|not authorized|permission|42501/i.test(msg) || status === 401 || status === 403) return 'You are signed in, but this account is not allowed to change the site. Check the owner email in supabase/schema.sql.';
  if (/failed to fetch|network|load failed/i.test(msg)) return 'Could not reach the database. Check your internet connection.';
  return msg || 'Something went wrong.';
}