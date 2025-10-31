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
      const res = await fetch("/api/signup", { // <-- correct path
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || "Signup failed");
      router.push("/dashboard/overview");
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
