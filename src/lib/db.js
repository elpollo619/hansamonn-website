/**
 * Supabase on demand. The client library is large (about 190 KB), so pages do not load it up
 * front: it is fetched the first time a form is sent or data is read, while the page is already
 * on screen. Use `const supabase = await getSupabase();` inside async code.
 */
let client;
export const getSupabase = () => (client ??= import('./supabase.js').then((m) => m.supabase));
