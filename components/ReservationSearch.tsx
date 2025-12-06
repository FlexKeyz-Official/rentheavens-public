"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

type Props = {
  defaultQ?: string;
  placeholder?: string;
};

export default function ReservationSearch({ defaultQ = "", placeholder = "Search" }: Props) {
  const [q, setQ] = useState(defaultQ || "");
  const router = useRouter();

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const encoded = encodeURIComponent(q.trim());
    const qs = `?q=${encoded}&page=1`;
    // push full pathname + query to avoid relative routing issues
    const path = typeof window !== 'undefined' ? window.location.pathname : '';
    router.push(`${path}${qs}`);
  };

  return (
    <form onSubmit={onSubmit} className="mb-4 flex gap-2 w-full">
      <input
        name="q"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder={placeholder}
        className="p-2 border rounded flex-1"
      />
      <button type="submit" className="px-3 py-1 bg-indigo-600 text-white rounded">Search</button>
    </form>
  );
}
