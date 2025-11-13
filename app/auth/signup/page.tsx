"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function SignupPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const router = useRouter();

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        console.error("Signup API error:", data);
        setError(data?.error || "Signup failed");
        return;
      }

      // Wait briefly to allow the Set-Cookie header to be processed by the browser
      // (some browsers may not apply httpOnly cookies instantly before client navigation)
      await new Promise((res) => setTimeout(res, 250));

      // Signal navbar to re-check auth (other tabs listen for this storage key)
      try {
        localStorage.setItem("rh_auth", Date.now().toString());
      } catch (e) {
        // localStorage may not be available; ignore
      }

      // Perform a hard navigation so the browser applies the httpOnly cookie
      // and the server-side dashboard checks see the authenticated session.
      try {
        window.location.href = "/";
      } catch (e) {
        // fallback to client router if direct assignment fails
        await router.push("/");
      }
    } catch (err: any) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section
      className="min-h-screen flex items-center justify-center bg-cover bg-center p-4"
      style={{ backgroundImage: 'url("/guest-filling-registration-forms.jpg")' }}
    >
      <div className="backdrop-blur-md bg-black/40 w-full max-w-sm rounded-2xl p-8 space-y-4 text-white shadow-xl border border-white/10">
        <h1 className="text-2xl font-semibold text-center">Create account</h1>

        <form onSubmit={submit} className="space-y-3">
          {error && <div className="text-sm text-red-400">{error}</div>}
          <input className="w-full p-3 rounded bg-white/10" placeholder="Email" value={email} onChange={(e)=>setEmail(e.target.value)} required />
          <input className="w-full p-3 rounded bg-white/10" placeholder="Password" type="password" value={password} onChange={(e)=>setPassword(e.target.value)} minLength={6} required />
          <button disabled={busy} className="w-full p-3 rounded bg-green-600 hover:bg-green-500">{busy ? "Creating..." : "Sign Up"}</button>
        </form>

        <p className="text-center text-sm">
          Already have an account? <Link href="/auth/login" className="text-blue-300">Login</Link>
        </p>
      </div>
    </section>
  );
}
