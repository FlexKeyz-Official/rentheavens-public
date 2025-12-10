"use client";
import { useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { Eye, EyeOff, Users } from "lucide-react";

export default function SignupPage() {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [referralCode, setReferralCode] = useState<string | null>(null);
  const router = useRouter();
  const searchParams = useSearchParams();

  useEffect(() => {
    // Check for referral code in URL (?ref=XXX)
    const ref = searchParams.get('ref');
    if (ref) {
      setReferralCode(ref.toUpperCase());
      // Also store in localStorage in case they navigate away
      try { localStorage.setItem('rh_referral', ref.toUpperCase()); } catch {}
    } else {
      // Check localStorage for previously stored referral
      try {
        const storedRef = localStorage.getItem('rh_referral');
        if (storedRef) setReferralCode(storedRef);
      } catch {}
    }
  }, [searchParams]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");

    try {
      const res = await fetch("/api/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          fullName,
          phone,
          email: email.toLowerCase(),
          password,
          referralCode // Include referral code in signup
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        console.error("Signup API error:", data);
        setError(data?.error || "Signup failed");
        return;
      }

      // Clear referral code from localStorage after successful signup
      try { localStorage.removeItem('rh_referral'); } catch {}

      await new Promise((res) => setTimeout(res, 250));

      try { localStorage.setItem("rh_auth", Date.now().toString()); } catch {}

      // Determine role and redirect appropriately (admins -> /admin, others -> /)
      try {
        const meRes = await fetch('/api/me', { credentials: 'include' });
        const meData = await meRes.json();
        const meUser = meData?.user ?? meData;
        if (meRes.ok && (meUser?.role || meData?.role)) {
          const role = meUser?.role ?? meData?.role;
          if (role === 'ADMIN') window.location.href = '/admin';
          else window.location.href = '/';
        } else {
          window.location.href = '/';
        }
      } catch (e) {
        window.location.href = '/';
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

        {referralCode && (
          <div className="flex items-center gap-2 p-3 bg-purple-600/30 rounded-lg border border-purple-500/30">
            <Users size={18} className="text-purple-300" />
            <span className="text-sm text-purple-200">Referred by: <strong>{referralCode}</strong></span>
          </div>
        )}

        <form onSubmit={submit} className="space-y-3">
          {error && <div className="text-sm text-red-400">{error}</div>}

          {/* Full Name */}
          <input
            className="w-full p-3 rounded bg-white/10"
            placeholder="Full Name (e.g., John Doe)"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            required
          />

          {/* Email */}
          <input
            className="w-full p-3 rounded bg-white/10"
            placeholder="Email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value.toLowerCase())}
            required
          />

          {/* Phone */}
          <input
            className="w-full p-3 rounded bg-white/10"
            placeholder="Phone number (e.g., +233XXXXXXXXX)"
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            required
          />

          {/* Password + Eye Toggle */}
          <div className="relative">
            <input
              className="w-full p-3 rounded bg-white/10 pr-10"
              placeholder="Password"
              type={showPassword ? "text" : "password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              minLength={6}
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

          <button
            disabled={busy}
            className="w-full p-3 rounded bg-green-600 hover:bg-green-500"
          >
            {busy ? "Creating..." : "Sign Up"}
          </button>
        </form>

        <p className="text-center text-sm">
          Already have an account?{" "}
          <Link href="/auth/login" className="text-blue-300">
            Login
          </Link>
        </p>
      </div>
    </section>
  );
}
