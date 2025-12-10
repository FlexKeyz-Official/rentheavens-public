"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function ReferralCapture() {
  const router = useRouter();

  useEffect(() => {
    try {
      const params = new URL(window.location.href).searchParams;
      const ref = params.get('ref');
      if (ref) {
        // Store referral code and redirect to signup
        try { localStorage.setItem('rh_referral', ref.toUpperCase()); } catch {}
        // Redirect to signup page with the referral code
        router.push(`/auth/signup?ref=${ref.toUpperCase()}`);
      }
    } catch (e) {
      // ignore
    }
  }, [router]);

  return null; // This component doesn't render anything
}
