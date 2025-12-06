"use client";

import { Lock, Smartphone, ShieldCheck, LogOut } from "lucide-react";
import { useState, useEffect } from "react";

export default function SecurityPage() {
  const [twoFA, setTwoFA] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [pwdMsg, setPwdMsg] = useState("");
  const [updatingPwd, setUpdatingPwd] = useState(false);

  const sessions = [
  ];
  const [sessionsData, setSessionsData] = useState<any[]>([]);

  // Load real sessions
  useEffect(() => {
    let mounted = true;
    async function load() {
      try {
        const res = await fetch('/api/sessions', { credentials: 'include' });
        if (!res.ok) return;
        const d = await res.json();
        if (mounted) setSessionsData(d.sessions || []);
      } catch (e) {
        console.warn('Failed to fetch sessions', e);
      }
    }
    load();
    return () => { mounted = false; };
  }, []);

  return (
    <div className="min-h-screen p-8 bg-background text-foreground">
      <h1 className="text-3xl font-bold mb-6 flex items-center gap-2">
        <ShieldCheck size={26} className="text-purple-600" />
        Security Center
      </h1>

      <div className="grid gap-8 max-w-4xl">
        {/* Change Password */}
        <div className="bg-white shadow-md rounded-2xl p-6 border border-gray-200">
          <h2 className="text-xl font-semibold flex items-center gap-2 mb-4">
            <Lock size={22} className="text-purple-500" />
            Change Password
          </h2>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              setPwdMsg("");
              if (!currentPassword || !newPassword) {
                setPwdMsg('Please fill both fields');
                return;
              }
              if (newPassword !== confirmPassword) {
                setPwdMsg('New passwords do not match');
                return;
              }
              setUpdatingPwd(true);
              try {
                const res = await fetch('/api/me/password', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  credentials: 'include',
                  body: JSON.stringify({ currentPassword, newPassword })
                });
                const data = await res.json();
                if (!res.ok) {
                  setPwdMsg(data?.error || 'Failed to update password');
                } else {
                  setPwdMsg('Password updated');
                  setCurrentPassword('');
                  setNewPassword('');
                  setConfirmPassword('');
                }
              } catch (e: any) {
                setPwdMsg(e?.message || 'Failed to update password');
              } finally {
                setUpdatingPwd(false);
              }
            }}
            className="space-y-4"
          >
            <input
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              type="password"
              placeholder="Current Password"
              className="w-full p-3 rounded-lg border outline-none focus:ring-2 focus:ring-purple-500"
            />
            <input
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              type="password"
              placeholder="New Password"
              className="w-full p-3 rounded-lg border outline-none focus:ring-2 focus:ring-purple-500"
            />
            <input
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              type="password"
              placeholder="Confirm New Password"
              className="w-full p-3 rounded-lg border outline-none focus:ring-2 focus:ring-purple-500"
            />
            <button className="bg-purple-600 hover:bg-purple-700 text-white px-5 py-3 rounded-lg transition" disabled={updatingPwd}>
              {updatingPwd ? 'Updating...' : 'Update Password'}
            </button>
            {pwdMsg && <div className="text-sm text-gray-600">{pwdMsg}</div>}
          </form>
        </div>

        {/* Two Factor Authentication */}
        <div className="bg-white shadow-md rounded-2xl p-6 border border-gray-200">
          <h2 className="text-xl font-semibold flex items-center gap-2 mb-3">
            <Smartphone size={22} className="text-purple-500" />
            Two-Factor Authentication
          </h2>
          <p className="text-gray-600 mb-4">
            Extra protection to keep your account safe.
          </p>
          <button
            onClick={() => setTwoFA(!twoFA)}
            className={`px-5 py-3 rounded-lg text-white transition ${
              twoFA
                ? "bg-green-600 hover:bg-green-700"
                : "bg-purple-600 hover:bg-purple-700"
            }`}
          >
            {twoFA ? "Disable 2FA" : "Enable 2FA"}
          </button>
        </div>

        {/* Active Sessions */}
        <div className="bg-white shadow-md rounded-2xl p-6 border border-gray-200">
          <h2 className="text-xl font-semibold flex items-center gap-2 mb-4">
            <ShieldCheck size={22} className="text-purple-500" />
            Active Sessions
          </h2>

          <div className="space-y-4">
            {sessionsData.length === 0 && (
              <div className="text-sm text-gray-500">No other active sessions found.</div>
            )}

            {sessionsData.map((session) => (
              <div
                key={session.id}
                className="flex justify-between items-center p-4 rounded-xl bg-gray-50 border"
              >
                <div>
                  <p className="font-medium">{session.userAgent || 'Web session'}</p>
                  <p className="text-xs text-gray-500">{session.ip || ''} • {new Date(session.createdAt).toLocaleString()}</p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={async () => {
                      try {
                        const res = await fetch(`/api/sessions?id=${session.id}`, { method: 'DELETE', credentials: 'include' });
                        if (!res.ok) return;
                        setSessionsData((s) => s.filter((x) => x.id !== session.id));
                      } catch (e) {
                        console.warn('Failed to revoke session', e);
                      }
                    }}
                    className="text-red-500 hover:text-red-600"
                  >
                    <LogOut size={20} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
