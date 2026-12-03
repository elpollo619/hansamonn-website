/**
 * Office accounts for the admin panel: Supabase Auth users whose app_metadata.role is
 * "admin" or "staff". The passwords live in Supabase, never in the website's code, and the
 * database lets only these accounts read requests or change content
 * (supabase/migrations/004_staff_accounts.sql).
 *
 * New account: Supabase > Authentication > Users > Add user, then give it a role with step 4
 * of 004_staff_accounts.sql. An account without a role cannot open the admin panel.
 */
import { getSupabase } from '@/lib/db';

export const STAFF_ROLES = ['admin', 'staff'];

/** The signed-in person as the panel uses it, or null when the account has no office role */
export function staffUser(authUser) {
  const role = authUser?.app_metadata?.role;
  if (!authUser || !STAFF_ROLES.includes(role)) return null;
  return {
    id: authUser.id,
    email: authUser.email,
    name: authUser.user_metadata?.name || authUser.email,
    role,
  };
}

// Supabase cannot be reached (paused project, no network) as opposed to a wrong password
const isNetworkError = (error) => error?.name === 'AuthRetryableFetchError' || !error?.status || error.status >= 500;

/**
 * { user } when the e-mail and password are right and the account has an office role;
 * otherwise { error: 'credentials' | 'no_role' | 'network' }.
 */
export async function signIn(email, password) {
  const supabase = await getSupabase();
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error || !data?.user) return { error: isNetworkError(error) ? 'network' : 'credentials' };
  const user = staffUser(data.user);
  if (!user) {
    await supabase.auth.signOut();
    return { error: 'no_role' };
  }
  return { user };
}

export async function signOut() {
  const supabase = await getSupabase();
  await supabase.auth.signOut();
}

/** Checks the current password again, then sets the new one in Supabase */
export async function changeOwnPassword(email, currentPassword, newPassword) {
  if (!newPassword || newPassword.length < 10) throw new Error('Das neue Passwort muss mindestens 10 Zeichen haben.');
  const supabase = await getSupabase();
  const { error: wrong } = await supabase.auth.signInWithPassword({ email, password: currentPassword });
  if (wrong) throw new Error(isNetworkError(wrong) ? 'Supabase ist zurzeit nicht erreichbar.' : 'Das aktuelle Passwort ist falsch.');
  const { error } = await supabase.auth.updateUser({ password: newPassword });
  if (error) throw new Error(error.message);
  return true;
}
