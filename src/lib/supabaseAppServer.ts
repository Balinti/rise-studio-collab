// Server-side Supabase client for app-specific database operations
// Uses environment variables (not hardcoded auth credentials)

import { createClient, SupabaseClient } from '@supabase/supabase-js';

let serverClient: SupabaseClient | null = null;

export function getSupabaseServerClient(): SupabaseClient | null {
  if (serverClient) return serverClient;

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !serviceKey) {
    console.warn('Supabase env vars not configured. App DB features disabled.');
    return null;
  }

  serverClient = createClient(url, serviceKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });

  return serverClient;
}

// Helper to get anon client for RLS operations
export function getSupabaseAnonClient(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !anonKey) {
    return null;
  }

  return createClient(url, anonKey);
}

// Track user login in the shared user_tracking table
export async function trackUserLogin(userId: string, email: string): Promise<void> {
  const client = getSupabaseServerClient();
  if (!client) return;

  const appName = 'rise-studio-collab';

  try {
    // Try to upsert into user_tracking
    const { error } = await client.rpc('upsert_user_tracking', {
      p_user_id: userId,
      p_app: appName,
      p_email: email,
    });

    if (error) {
      // Fallback: direct upsert if RPC doesn't exist
      const { data: existing } = await client
        .from('user_tracking')
        .select('login_cnt')
        .eq('user_id', userId)
        .eq('app', appName)
        .single();

      if (existing) {
        await client
          .from('user_tracking')
          .update({
            login_cnt: existing.login_cnt + 1,
            last_login_ts: new Date().toISOString(),
          })
          .eq('user_id', userId)
          .eq('app', appName);
      } else {
        await client.from('user_tracking').insert({
          user_id: userId,
          app: appName,
          email,
          login_cnt: 1,
          last_login_ts: new Date().toISOString(),
        });
      }
    }
  } catch (e) {
    console.error('Error tracking user login:', e);
  }
}

// Get user's subscription
export async function getUserSubscription(userId: string) {
  const client = getSupabaseServerClient();
  if (!client) return null;

  const { data, error } = await client
    .from('subscriptions')
    .select('*')
    .eq('user_id', userId)
    .single();

  if (error) return null;
  return data;
}

// Get user's usage counters
export async function getUserUsage(userId: string) {
  const client = getSupabaseServerClient();
  if (!client) return null;

  const { data, error } = await client
    .from('usage_counters')
    .select('*')
    .eq('user_id', userId)
    .single();

  if (error) return null;
  return data;
}

// Update usage counters
export async function updateUsageCounters(
  userId: string,
  updates: {
    storage_used_bytes?: number;
    review_links_used_month?: number;
  }
) {
  const client = getSupabaseServerClient();
  if (!client) return;

  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split('T')[0];

  // Get existing or create
  const { data: existing } = await client
    .from('usage_counters')
    .select('*')
    .eq('user_id', userId)
    .single();

  if (existing) {
    // Check if we need to reset monthly counters
    const existingMonthStart = existing.review_links_month_start;
    const shouldResetMonthly = existingMonthStart !== monthStart;

    await client
      .from('usage_counters')
      .update({
        storage_used_bytes: updates.storage_used_bytes ?? existing.storage_used_bytes,
        review_links_used_month: shouldResetMonthly
          ? (updates.review_links_used_month ?? 0)
          : (updates.review_links_used_month ?? existing.review_links_used_month),
        review_links_month_start: shouldResetMonthly ? monthStart : existingMonthStart,
        updated_at: now.toISOString(),
      })
      .eq('user_id', userId);
  } else {
    await client.from('usage_counters').insert({
      user_id: userId,
      storage_used_bytes: updates.storage_used_bytes ?? 0,
      review_links_used_month: updates.review_links_used_month ?? 0,
      review_links_month_start: monthStart,
      updated_at: now.toISOString(),
    });
  }
}

// Create signed URL for file access
export async function createSignedUrl(bucket: string, path: string, expiresIn: number = 3600) {
  const client = getSupabaseServerClient();
  if (!client) return null;

  const { data, error } = await client.storage.from(bucket).createSignedUrl(path, expiresIn);

  if (error) {
    console.error('Error creating signed URL:', error);
    return null;
  }

  return data.signedUrl;
}

// Get review link by token
export async function getReviewLinkByToken(token: string) {
  const client = getSupabaseServerClient();
  if (!client) return null;

  const { data, error } = await client
    .from('review_links')
    .select(`
      *,
      versions (
        *,
        projects (*)
      )
    `)
    .eq('token', token)
    .single();

  if (error) return null;

  // Update last accessed
  await client
    .from('review_links')
    .update({ last_accessed_at: new Date().toISOString() })
    .eq('id', data.id);

  return data;
}

// Get comments for a version
export async function getVersionComments(versionId: string) {
  const client = getSupabaseServerClient();
  if (!client) return [];

  const { data, error } = await client
    .from('comments')
    .select('*')
    .eq('version_id', versionId)
    .order('created_at', { ascending: true });

  if (error) return [];
  return data;
}

// Get tasks for a version
export async function getVersionTasks(versionId: string) {
  const client = getSupabaseServerClient();
  if (!client) return [];

  const { data, error } = await client
    .from('tasks')
    .select('*')
    .eq('version_id', versionId)
    .order('created_at', { ascending: true });

  if (error) return [];
  return data;
}

// Add comment (works for both authenticated and anonymous users)
export async function addComment(
  versionId: string,
  body: string,
  authorId: string | null,
  authorName: string,
  timeStartMs?: number,
  timeEndMs?: number
) {
  const client = getSupabaseServerClient();
  if (!client) return null;

  const { data, error } = await client
    .from('comments')
    .insert({
      version_id: versionId,
      author_id: authorId,
      author_name: authorName,
      body,
      time_start_ms: timeStartMs,
      time_end_ms: timeEndMs,
    })
    .select()
    .single();

  if (error) {
    console.error('Error adding comment:', error);
    return null;
  }

  return data;
}
