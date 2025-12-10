"use client";

import { useEffect } from "react";

export default function ReferralCapture() {
  useEffect(() => {
    try {
      const params = new URL(window.location.href).searchParams;
      const ref = params.get('ref');
      if (ref) {
        try { localStorage.setItem('rh_referral', ref.toUpperCase()); } catch {}
      }
    } catch (e) {
      // ignore
    }
  }, []);

  return null; // This component doesn't render anything
}
