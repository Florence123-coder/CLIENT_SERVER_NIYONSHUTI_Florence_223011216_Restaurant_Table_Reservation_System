
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "../../lib/supabase";

export default function LoginPage() {
  const router = useRouter();

  const [isRegister, setIsRegister] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [fullName, setFullName] = useState("");
  const [accountType, setAccountType] = useState<"guest" | "host">("guest");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setLoading(true);
    setError("");
    setMessage("");

    try {
      if (isRegister) {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
  data: {
    full_name: fullName.trim(),
    requested_role: accountType,
  },
},
        });

        if (error) throw error;

        if (data.session) {
  if (accountType === "host") {
    await supabase.auth.signOut();
    setMessage(
      "Host account request submitted successfully! Please wait for admin approval before signing in."
    );
  } else {
    router.replace("/");
    router.refresh();
  }
} else {
  setMessage(
    accountType === "host"
      ? "Host account request submitted! Please wait for admin approval."
      : "Guest account created successfully! You can now sign in."
  );
}
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });

        if (error) throw error;

        router.replace("/");
        router.refresh();
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong."
      );
    } finally {
      setLoading(false);
    }
  }

  function changeMode(register: boolean) {
    setIsRegister(register);
    setError("");
    setMessage("");
    setPassword("");
  }

  return (
    <main className="min-h-screen flex items-center justify-center bg-slate-100 px-4 py-10">
      <div className="grid w-full max-w-5xl overflow-hidden rounded-2xl bg-white shadow-xl md:grid-cols-2">

        <div className="hidden flex-col justify-between bg-slate-900 p-12 text-white md:flex">
          <div>
            <h1 className="text-3xl font-bold">RestaurantPro</h1>
            <p className="mt-2 text-sm text-slate-300">
              Restaurant Reservation Management System
            </p>
          </div>

          <div>
            <h2 className="text-4xl font-bold leading-tight">
              Manage your reservations with confidence.
            </h2>
            <p className="mt-5 text-slate-300">
              Organize bookings, manage tables and provide a better
              experience for your customers.
            </p>
          </div>

          <p className="text-xs text-slate-400">
            © 2026 RestaurantPro. All rights reserved.
          </p>
        </div>

        <div className="flex flex-col justify-center p-8 sm:p-12">

          <div className="mb-8 md:hidden">
            <h1 className="text-2xl font-bold text-slate-900">
              RestaurantPro
            </h1>
          </div>

          <h2 className="text-3xl font-bold text-slate-900">
            {isRegister ? "Create Guest Account" : "Welcome back"}
          </h2>

          <p className="mt-2 text-slate-500">
            {isRegister
              ? "Register to reserve your restaurant table."
              : "Sign in to access your restaurant dashboard."}
          </p>

          <div className="mt-6 grid grid-cols-2 rounded-lg bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => changeMode(false)}
              className={`rounded-md py-2 text-sm font-semibold transition ${
                !isRegister
                  ? "bg-white text-blue-700 shadow-sm"
                  : "text-slate-500 hover:text-slate-900"
              }`}
            >
              Sign In
            </button>

            <button
              type="button"
              onClick={() => changeMode(true)}
              className={`rounded-md py-2 text-sm font-semibold transition ${
                isRegister
                  ? "bg-white text-blue-700 shadow-sm"
                  : "text-slate-500 hover:text-slate-900"
              }`}
            >
              Create Account
            </button>
          </div>

          <form onSubmit={handleSubmit} className="mt-6 space-y-5">

            {isRegister && (
              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">
                  Full Name
                </label>

                <input
                  type="text"
                  value={fullName}
                  onChange={(event) => setFullName(event.target.value)}
                  placeholder="Enter your full name"
                  required
                  className="w-full rounded-lg border border-slate-300 px-4 py-3 outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                />
              </div>
            )}
            {isRegister && (
  <div>
    <label className="mb-2 block text-sm font-medium text-slate-700">
      Account Type
    </label>

    <select
      value={accountType}
      onChange={(event) =>
        setAccountType(event.target.value as "guest" | "host")
      }
      className="w-full rounded-lg border border-slate-300 px-4 py-3 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
    >
      <option value="guest">Guest</option>
      <option value="host">Host (Request Approval)</option>
    </select>
  </div>
)}

            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">
                Email Address
              </label>

              <input
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="Enter your email address"
                required
                className="w-full rounded-lg border border-slate-300 px-4 py-3 outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">
                Password
              </label>

              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="Enter your password"
                  minLength={6}
                  required
                  className="w-full rounded-lg border border-slate-300 px-4 py-3 pr-20 outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                />

                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-sm font-medium text-blue-600"
                >
                  {showPassword ? "Hide" : "Show"}
                </button>
              </div>
            </div>

            {error && (
              <div
                role="alert"
                className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"
              >
                {error}
              </div>
            )}

            {message && (
              <div
                role="status"
                className="rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-700"
              >
                {message}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-lg bg-blue-600 py-3 font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading
                ? isRegister
                  ? "Creating Account..."
                  : "Signing in..."
                : isRegister
                  ? "Create Guest Account"
                  : "Sign In"}
            </button>

          </form>

          <p className="mt-8 text-center text-sm text-slate-500">
            {isRegister
              ? "Already have an account?"
              : "New to RestaurantPro?"}{" "}
            <button
              type="button"
              onClick={() => changeMode(!isRegister)}
              className="font-semibold text-blue-600 hover:underline"
            >
              {isRegister ? "Sign In" : "Create Guest Account"}
            </button>
          </p>

          {!isRegister && (
            <p className="mt-4 text-center text-xs text-slate-400">
              Restaurant staff and registered guests can sign in here.
            </p>
          )}

        </div>
      </div>
    </main>
  );
}
