"use client";
import Link from "next/link";
import { useState } from "react";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    console.log("Logging in:", email, password);
  }

  return (
    <section
      className="min-h-screen bg-cover bg-center flex items-center justify-center p-4"
      style={{ backgroundImage: 'url("/full-shot-man-carrying-baggage.jpg")' }}
    >
      <div className="backdrop-blur-md bg-black/40 w-full max-w-sm rounded-2xl p-8 space-y-6 text-white shadow-xl border border-white/10">
        <h1 className="text-3xl font-semibold text-center">Welcome Back</h1>

        <form className="space-y-4" onSubmit={handleSubmit}>
          <div className="space-y-1">
            <label className="text-sm">Email</label>
            <input
              type="email"
              required
              className="w-full p-3 rounded-lg bg-white/10 focus:outline-none focus:ring focus:ring-blue-400"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div className="space-y-1">
            <label className="text-sm">Password</label>
            <input
              type="password"
              required
              className="w-full p-3 rounded-lg bg-white/10 focus:outline-none focus:ring focus:ring-blue-400"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          <button className="w-full p-3 rounded-lg bg-blue-600 hover:bg-blue-500 font-medium shadow">
            Login
          </button>
        </form>

        <p className="text-center text-sm">
          Fresh to the party?{" "}
          <Link href="/signup" className="text-blue-300 hover:underline">
            Create account
          </Link>
        </p>
      </div>
    </section>
  );
}
