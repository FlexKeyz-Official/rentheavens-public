"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";

export default function ResetPage() {
  const [token, setToken] = useState("");
  const router = useRouter();

  // Read token from the browser URL at runtime to avoid SSR/prerender issues with `useSearchParams`.
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const t = params.get('token') || '';
    setToken(t);
  }, []);

  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (!token) setError("Invalid reset link");
  }, [token]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setMessage("");
    if (!token) return setError("Missing token");
    if (password.length < 6) return setError("Password must be at least 6 characters");
    if (password !== confirm) return setError("Passwords do not match");

    setBusy(true);
    try {
      const res = await fetch("/api/reset", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || "Failed to reset password");
      setMessage(data?.message || "Password updated. You can now login.");
      setTimeout(() => router.push("/auth/login"), 2000);
    } catch (err: any) {
      setError(err.message || "Something went wrong");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="min-h-screen flex items-center justify-center bg-cover bg-center p-4" style={{ backgroundImage: 'url("/full-shot-man-carrying-baggage.jpg")' }}>
      <div className="backdrop-blur-md bg-black/40 w-full max-w-sm rounded-2xl p-8 space-y-4 text-white shadow-xl border border-white/10">
        <h1 className="text-2xl font-semibold text-center">Set a new password</h1>

        {message && <div className="text-sm text-green-400">{message}</div>}
        {error && <div className="text-sm text-red-400">{error}</div>}

        <form onSubmit={submit} className="space-y-3">
          <input className="w-full p-3 rounded bg-white/10" placeholder="New password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
          <input className="w-full p-3 rounded bg-white/10" placeholder="Confirm password" type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} required />
          <button disabled={busy} className="w-full p-3 rounded bg-blue-600 hover:bg-blue-500">{busy ? "Saving..." : "Save new password"}</button>
        </form>
      </div>
    </section>
  );
}
