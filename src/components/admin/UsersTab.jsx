import React, { useState } from 'react';
import { Shield, User, Copy, Check, ExternalLink } from 'lucide-react';
import { useAdminAuth } from '@/context/AdminAuthContext';
import { toast } from '@/components/ui/use-toast';

// Accounts live in Supabase (src/data/staffAuth.js): the website itself cannot list or create
// them, because that needs Supabase's secret key, which must never be in the website's code.
const PROJECT = 'teioztcidolgyqlwzlrb';
const USERS_URL = `https://supabase.com/dashboard/project/${PROJECT}/auth/users`;
const SQL_URL = `https://supabase.com/dashboard/project/${PROJECT}/sql/new`;

const roleSql = (email, role) =>
  `update auth.users set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb) || '{"role": "${role}"}'::jsonb where email = '${email.trim().toLowerCase().replace(/'/g, "''")}';`;

export default function UsersTab() {
  const { user: currentUser } = useAdminAuth();
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('staff');
  const [copied, setCopied] = useState(false);
  const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
  const sql = validEmail ? roleSql(email, role) : '';

  async function copy() {
    try {
      await navigator.clipboard.writeText(sql);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast({ title: 'Kopieren nicht möglich', description: 'Bitte den Text markieren und kopieren.', variant: 'destructive' });
    }
  }

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h2 className="text-lg font-bold text-gray-900">Benutzerverwaltung</h2>
        <p className="text-sm text-gray-500">
          Die Zugänge zum Admin-Bereich sind Konten in Supabase. Passwörter werden dort gespeichert, nicht auf der Website.
        </p>
      </div>

      <div className="border border-gray-200 bg-white p-5 flex items-center gap-3">
        <div className="w-9 h-9 rounded-full bg-gray-100 flex items-center justify-center flex-shrink-0">
          {currentUser?.role === 'admin' ? <Shield size={16} className="text-gray-700" /> : <User size={16} className="text-gray-400" />}
        </div>
        <div>
          <p className="font-medium text-gray-900">{currentUser?.email} <span className="ml-1 text-xs text-gray-400">(angemeldet)</span></p>
          <p className="text-xs text-gray-500">Rolle: {currentUser?.role === 'admin' ? 'Admin' : 'Staff'}</p>
        </div>
      </div>

      <div className="border border-gray-200 bg-white p-5 space-y-4">
        <h3 className="font-semibold text-gray-900">Neue Person hinzufügen</h3>
        <ol className="list-decimal pl-5 space-y-2 text-sm text-gray-700">
          <li>
            In Supabase unter{' '}
            <a href={USERS_URL} target="_blank" rel="noopener noreferrer" className="underline inline-flex items-center gap-1">
              Authentication › Users <ExternalLink size={12} />
            </a>{' '}
            auf «Add user» › «Create new user» klicken, E-Mail und ein sicheres Passwort eingeben und «Auto Confirm User» aktivieren.
          </li>
          <li>Hier E-Mail und Rolle wählen und den Befehl kopieren:</li>
        </ol>
        <div className="grid gap-3 sm:grid-cols-[1fr_auto]">
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="name@reto-amonn.ch"
            aria-label="E-Mail der neuen Person"
            className="w-full px-3 py-2 border border-gray-200 text-sm focus:outline-none focus:border-[#1F497D]"
          />
          <select
            value={role}
            onChange={(e) => setRole(e.target.value)}
            aria-label="Rolle"
            className="px-3 py-2 border border-gray-200 text-sm bg-white"
          >
            <option value="staff">Staff (bearbeiten)</option>
            <option value="admin">Admin (auch löschen)</option>
          </select>
        </div>
        {sql && (
          <div className="flex items-start gap-2">
            <code className="flex-1 block text-xs bg-gray-50 border border-gray-200 p-3 break-all">{sql}</code>
            <button
              type="button"
              onClick={copy}
              className="inline-flex items-center gap-1.5 px-3 py-2 border border-gray-200 text-sm text-gray-700 hover:bg-gray-50"
            >
              {copied ? <Check size={14} /> : <Copy size={14} />} {copied ? 'Kopiert' : 'Kopieren'}
            </button>
          </div>
        )}
        <ol start={3} className="list-decimal pl-5 space-y-2 text-sm text-gray-700">
          <li>
            Im{' '}
            <a href={SQL_URL} target="_blank" rel="noopener noreferrer" className="underline inline-flex items-center gap-1">
              SQL-Editor <ExternalLink size={12} />
            </a>{' '}
            einfügen und «Run» klicken. Die Person kann sich danach hier anmelden.
          </li>
        </ol>
      </div>

      <div className="border border-gray-200 bg-white p-5 text-sm text-gray-700 space-y-1">
        <h3 className="font-semibold text-gray-900">Zugang entfernen oder Passwort zurücksetzen</h3>
        <p>
          In{' '}
          <a href={USERS_URL} target="_blank" rel="noopener noreferrer" className="underline">Authentication › Users</a>{' '}
          beim Konto auf «…» klicken: «Delete user» entfernt den Zugang sofort, «Send password recovery» schickt einen Link zum Zurücksetzen.
        </p>
      </div>
    </div>
  );
}
