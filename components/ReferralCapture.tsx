"use client";

import { useEffect } from "react";
import { useSearchParams } from "next/navigation";

export default function ReferralCapture() {
  const searchParams = useSearchParams();

  useEffect(() => {
    const ref = searchParams.get('ref');
    if (ref) {
      // Store referral code in localStorage for later use during signup
      try {
        localStorage.setItem('rh_referral', ref.toUpperCase());
      } catch {}
    }
  }, [searchParams]);

  return null; // This component doesn't render anything
}
