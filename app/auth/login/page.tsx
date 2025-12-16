"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Eye, EyeOff } from "lucide-react";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const router = useRouter();

  // ✅ Redirect if already logged in
  useEffect(() => {
    async function checkUser() {
      try {
        const res = await fetch("/api/me", { credentials: "include" });
        const data = await res.json();

        const user = data?.user ?? data;

        if (res.ok && (user?.role || data?.role)) {
          const role = user?.role ?? data?.role;
          if (role === "ADMIN") {
            router.replace("/admin");
          } else {
            router.replace("/");
          }
        }
      } catch (err) {
        console.error("Check login failed:", err);
      }
    }

    checkUser();
  }, [router]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");

    try {
      // Try local API first, then fallback to production API if local fails
      let res = await fetch("/api/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ email, password }),
      });

      // If local API returned an error or is unreachable, fallback to production
      if (!res.ok) {
        const prod = process.env.NEXT_PUBLIC_BASE_URL || "https://rentheavens.com";
        try {
          res = await fetch(`${prod}/api/login`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            credentials: "include",
            body: JSON.stringify({ email, password }),
          });
        } catch (e) {
          // preserve original error handling below
        }
      }

      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || "Login failed");

      // If the server returned the token in the JSON body, persist it in
      // localStorage so client code can attach it as an Authorization header
      // for subsequent API calls (fallback to cookies).
      try {
        if (data?.token) {
          localStorage.setItem("rh_token_client", data.token);
        }
        // Signal navbar to re-check auth via storage event
        localStorage.setItem("rh_auth", Date.now().toString());
      } catch (e) {
        // localStorage may not be available in some environments; ignore.
        console.warn("Could not persist token to localStorage:", e);
      }

      // Fetch user info after login
      const meRes = await fetch("/api/me", { credentials: "include" });
      const meData = await meRes.json();

      const meUser = meData?.user ?? meData;

      if (meRes.ok && (meUser?.role || meData?.role)) {
        const role = meUser?.role ?? meData?.role;
        // Use a full page navigation to ensure httpOnly cookie is applied
        // and server-side routes properly recognize the session.
        if (role === "ADMIN") {
          window.location.href = "/admin";
        } else {
          window.location.href = "/";
        }
      } else {
        setError("Failed to determine user role");
      }
    } catch (err: any) {
      setError(err.message || "Something went wrong");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section
      className="min-h-screen flex items-center justify-center bg-cover bg-center p-4"
      style={{ backgroundImage: 'url("/full-shot-man-carrying-baggage.jpg")' }}
    >
      <div className="backdrop-blur-md bg-black/40 w-full max-w-sm rounded-2xl p-8 space-y-4 text-white shadow-xl border border-white/10">
        <h1 className="text-2xl font-semibold text-center">Welcome back</h1>

        <form onSubmit={submit} className="space-y-3">
          {error && <div className="text-sm text-red-400">{error}</div>}

          <input
            className="w-full p-3 rounded bg-white/10"
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />

          <div className="relative">
            <input
              className="w-full p-3 rounded bg-white/10 pr-10"
              placeholder="Password"
              type={showPassword ? "text" : "password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />

            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-white/70 hover:text-white"
            >
              {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>

          <div className="flex items-center justify-between">
            <button
            disabled={busy}
            className="w-full p-3 rounded bg-blue-600 hover:bg-blue-500"
          >
            {busy ? "Signing in..." : "Login"}
          </button>
          </div>
        </form>

        <div className="flex justify-between items-center">

          <p className="text-sm">
            <Link href="/auth/forgot" className="text-blue-300">
              Forgot password{"  "}  
            </Link>
          </p>

          <p className="text-sm">
            New?{" "}
            <Link href="/auth/signup" className="text-blue-300 ml-1">
              Create an account
            </Link>
          </p>
        </div>
      </div>
    </section>
  );
}
