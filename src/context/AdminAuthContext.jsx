import React, { createContext, useContext, useEffect, useState } from 'react';
import { getSupabase } from '@/lib/db';
import { signIn, signOut, staffUser } from '@/data/staffAuth';

// Sign-in with the office's Supabase accounts (src/data/staffAuth.js). The failed-attempt
// lockout below only slows down guessing in this browser; Supabase limits attempts itself.
const LOCKOUT_KEY    = 'ha_login_lockout';
const MAX_ATTEMPTS   = 5;
const LOCKOUT_MS     = 15 * 60 * 1000; // 15 minutes

const AdminAuthContext = createContext(null);

export function useAdminAuth() {
  const ctx = useContext(AdminAuthContext);
  if (!ctx) throw new Error('useAdminAuth must be used within AdminAuthProvider');
  return ctx;
}

// ── Lockout helpers ──────────────────────────────────────────────────────────
function getLockoutData() {
  try {
    return JSON.parse(localStorage.getItem(LOCKOUT_KEY)) || { count: 0, lockedUntil: null };
  } catch {
    return { count: 0, lockedUntil: null };
  }
}

function saveLockoutData(data) {
  localStorage.setItem(LOCKOUT_KEY, JSON.stringify(data));
}

function checkLockout() {
  const { count, lockedUntil } = getLockoutData();
  if (lockedUntil && Date.now() < lockedUntil) {
    const remainingMinutes = Math.ceil((lockedUntil - Date.now()) / 60000);
    return { locked: true, remainingMinutes, attemptsLeft: 0 };
  }
  return { locked: false, remainingMinutes: 0, attemptsLeft: Math.max(0, MAX_ATTEMPTS - count) };
}

function recordFailedAttempt() {
  const data = getLockoutData();
  // Reset count if previous lockout has expired
  const isExpiredLockout = data.lockedUntil && Date.now() >= data.lockedUntil;
  const count = isExpiredLockout ? 1 : data.count + 1;
  const lockedUntil = count >= MAX_ATTEMPTS ? Date.now() + LOCKOUT_MS : null;
  saveLockoutData({ count, lockedUntil });
  return { locked: Boolean(lockedUntil), attemptsLeft: Math.max(0, MAX_ATTEMPTS - count) };
}

function resetAttempts() {
  localStorage.removeItem(LOCKOUT_KEY);
}

// ── Provider ─────────────────────────────────────────────────────────────────
export default function AdminAuthProvider({ children }) {
  const [user, setUser] = useState(null);
  // False until the saved Supabase session has been read, so the login screen does not flash
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let alive = true;
    let subscription;
    // Accounts of the old browser-only login (with the password in the website's code)
    try { localStorage.removeItem('ha_users_v1'); sessionStorage.removeItem('ha_admin_user'); } catch { /* storage blocked */ }
    getSupabase()
      .then((supabase) => {
        supabase.auth.getSession().then(({ data }) => {
          if (!alive) return;
          setUser(staffUser(data.session?.user));
          setReady(true);
        });
        subscription = supabase.auth.onAuthStateChange((_event, session) => {
          if (alive) setUser(staffUser(session?.user));
        }).data.subscription;
      })
      .catch(() => alive && setReady(true));
    return () => {
      alive = false;
      subscription?.unsubscribe();
    };
  }, []);

  /**
   * Returns { ok: true } on success.
   * Returns { ok: false, locked, remainingMinutes?, attemptsLeft?, noAccess?, unreachable? } on failure.
   */
  async function login(email, password) {
    // Check lockout first
    const lockState = checkLockout();
    if (lockState.locked) {
      return { ok: false, locked: true, remainingMinutes: lockState.remainingMinutes };
    }

    const result = await signIn(email, password);
    if (result.user) {
      resetAttempts();
      setUser(result.user);
      return { ok: true };
    }
    if (result.error === 'no_role') return { ok: false, noAccess: true };
    if (result.error === 'network') return { ok: false, unreachable: true };

    const after = recordFailedAttempt();
    return {
      ok: false,
      locked: after.locked,
      remainingMinutes: after.locked ? 15 : 0,
      attemptsLeft: after.attemptsLeft,
    };
  }

  async function logout() {
    setUser(null);
    try { await signOut(); } catch { /* already signed out */ }
  }

  const isAuthenticated = Boolean(user);
  const isAdmin  = user?.role === 'admin';
  const isStaff  = user?.role === 'staff';
  const canDelete = isAdmin;
  const canManageUsers = isAdmin;

  return (
    <AdminAuthContext.Provider value={{ ready, isAuthenticated, user, isAdmin, isStaff, canDelete, canManageUsers, login, logout }}>
      {children}
    </AdminAuthContext.Provider>
  );
}
