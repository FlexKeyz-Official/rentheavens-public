"use client";

import { useEffect, useState } from 'react';
import { useTranslations } from '@/components/LanguageProvider';

export default function LanguageSettingsPage() {
  const { t } = useTranslations();
  const [language, setLanguage] = useState('en');
  const [region, setRegion] = useState('US');
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch('/api/me');
        if (!res.ok) return;
        const data = await res.json();
        const user = data.user;
        if (user?.language) setLanguage(user.language);
        if (user?.region) setRegion(user.region || 'US');
      } catch (e) {
        // ignore
      }
    })();
  }, []);

  async function save() {
    setSaving(true);
    setMessage(null);
    try {
      const res = await fetch('/api/me', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ language, region }),
        credentials: 'include',
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed');
      // persist to localStorage as well so guests and the client see the change immediately
      try {
        localStorage.setItem('rh_region', region);
        localStorage.setItem('rh_language', language);
      } catch (e) {
        // ignore
      }
      setMessage('Saved');
      // reload to apply language change immediately across the app
      setTimeout(() => window.location.reload(), 400);
    } catch (err: any) {
      // if patch failed (likely not logged in), still persist to localStorage as a fallback
      try {
        localStorage.setItem('rh_region', region);
        localStorage.setItem('rh_language', language);
        setMessage('Saved locally');
        setTimeout(() => window.location.reload(), 400);
      } catch (e) {
        setMessage(err?.message || 'Failed to save');
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 px-4 py-8">
      <div className="max-w-3xl mx-auto bg-white p-6 rounded shadow">
        <h1 className="text-2xl font-bold mb-4">{t ? t('Language & Region') : 'Language & Region'}</h1>

        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700">{t ? t('Language') : 'Language'}</label>
            <select value={language} onChange={(e) => setLanguage(e.target.value)} className="mt-1 block w-full p-2 border rounded">
              <option value="en">English</option>
              <option value="es">Español</option>
              <option value="fr">Français</option>
              <option value="de">Deutsch</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700">{t ? t('Region') : 'Region'}</label>
            <select value={region} onChange={(e) => setRegion(e.target.value)} className="mt-1 block w-full p-2 border rounded">
              <option value="US">United States</option>
              <option value="NG">Nigeria</option>
              <option value="GH">Ghana</option>
              <option value="GB">United Kingdom</option>
              <option value="FR">France</option>
            </select>
          </div>

          <div className="flex items-center gap-3">
            <button className="px-4 py-2 bg-indigo-600 text-white rounded" onClick={save} disabled={saving}>{saving ? (t ? t('Saving...') : 'Saving...') : (t ? t('Save') : 'Save')}</button>
            {message && <div className="text-sm text-gray-600">{message}</div>}
          </div>
        </div>
      </div>
    </div>
  );
}
