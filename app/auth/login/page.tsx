"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const router = useRouter();

  // Auto redirect if already logged in
  useEffect(() => {
    if (document.cookie.includes("rh_token")) {
      router.push("/dashboard");
    }
  }, [router]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");

    try {
      const res = await fetch("/api/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include", // ✅ cookie is now stored!
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || "Login failed");

      // Wait a brief moment for the cookie to be set
      await new Promise(resolve => setTimeout(resolve, 100));
      
      // Force a hard navigation to ensure fresh state
      window.location.href = "/dashboard";
    } catch (err: any) {
      setError(err.message || "Something went wrong");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section
      className="min-h-screen flex items-center justify-center bg-cover bg-center p-4"
      style={{
        backgroundImage: 'url("/full-shot-man-carrying-baggage.jpg")',
      }}
    >
      <div className="backdrop-blur-md bg-black/40 w-full max-w-sm rounded-2xl p-8 space-y-4 text-white shadow-xl border border-white/10">
        <h1 className="text-2xl font-semibold text-center">Welcome back</h1>

        <form onSubmit={submit} className="space-y-3">
          {error && <div className="text-sm text-red-400">{error}</div>}

          <input
            className="w-full p-3 rounded bg-white/10"
            placeholder="Email"
            value={email}
            onChange={(e)=>setEmail(e.target.value)}
            required
          />

          <input
            className="w-full p-3 rounded bg-white/10"
            placeholder="Password"
            type="password"
            value={password}
            onChange={(e)=>setPassword(e.target.value)}
            required
          />

          <button
            disabled={busy}
            className="w-full p-3 rounded bg-blue-600 hover:bg-blue-500"
          >
            {busy ? "Signing in..." : "Login"}
          </button>
        </form>

        <p className="text-center text-sm">
          New?
          <Link href="/auth/signup" className="text-blue-300 ml-1">
            Create an account
          </Link>
        </p>
      </div>
    </section>
  );
}
