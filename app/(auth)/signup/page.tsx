"use client";
import Link from "next/link";
import { useState } from "react";

export default function SignUpPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    console.log("Sign up:", email, password);
  }

  return (
    <section
      className="min-h-screen bg-cover bg-center flex items-center justify-center p-4"
      style={{ backgroundImage: 'url("/guest-filling-registration-forms.jpg")' }}
    >
      <div className="backdrop-blur-md bg-black/40 w-full max-w-sm rounded-2xl p-8 space-y-6 text-white shadow-xl border border-white/10">
        <h1 className="text-3xl font-semibold text-center">Create Account</h1>

        <form className="space-y-4" onSubmit={handleSubmit}>
          <div className="space-y-1">
            <label className="text-sm">Email</label>
            <input
              type="email"
              required
              className="w-full p-3 rounded-lg bg-white/10 focus:outline-none focus:ring focus:ring-green-400"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div className="space-y-1">
            <label className="text-sm">Password</label>
            <input
              type="password"
              required
              minLength={6}
              className="w-full p-3 rounded-lg bg-white/10 focus:outline-none focus:ring focus:ring-green-400"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          <button className="w-full p-3 rounded-lg bg-green-600 hover:bg-green-500 font-medium shadow">
            Sign Up
          </button>
        </form>

        <p className="text-center text-sm">
          Already registered?{" "}
          <Link href="/login" className="text-blue-300 hover:underline">
            Login
          </Link>
        </p>
      </div>
    </section>
  );
}
