import { getSupabase } from '@/lib/db';
import { SUPABASE_URL } from '@/lib/supabaseConfig';

const BUCKET = 'bewerber-dokumente';
const PREFIX = 'property-docs/';

export async function getDocumentsByProperty(propertyId) {
  const supabase = await getSupabase();
  const { data, error } = await supabase
    .from('property_documents')
    .select('*')
    .eq('property_id', propertyId)
    .order('sort_order');
  if (error) throw error;
  return data ?? [];
}

export async function uploadDocument(propertyId, file, displayName) {
  const ext  = file.name.split('.').pop();
  const path = `${PREFIX}${propertyId}/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;

  const supabase = await getSupabase();
  const { error: upErr } = await supabase.storage
    .from(BUCKET)
    .upload(path, file, { upsert: true, contentType: file.type });
  if (upErr) throw upErr;

  const { error: dbErr } = await supabase.from('property_documents').insert([{
    property_id: propertyId,
    name:        displayName || file.name,
    file_path:   path,
    file_size:   file.size,
    file_type:   ext.toLowerCase(),
  }]);
  if (dbErr) throw dbErr;
}

export async function deleteDocument(id, filePath) {
  const supabase = await getSupabase();
  if (filePath) await supabase.storage.from(BUCKET).remove([filePath]);
  const { error } = await supabase.from('property_documents').delete().eq('id', id);
  if (error) throw error;
}

// Same address the Supabase client builds for public files, without loading the client
export function getPublicUrl(filePath) {
  const clean = String(filePath).replace(/^\/+|\/+$/g, '').replace(/\/+/g, '/');
  return `${SUPABASE_URL}/storage/v1/object/public/${BUCKET}/${encodeURI(clean)}`;
}
