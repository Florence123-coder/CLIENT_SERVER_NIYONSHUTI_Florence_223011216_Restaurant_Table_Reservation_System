
"use client";

import Link from "next/link";
import { useState } from "react";

export default function SettingsPage() {
  const [restaurant, setRestaurant] = useState({
    name: "RestaurantPro",
    email: "info@restaurantpro.com",
    phone: "+250 788 000 000",
    address: "Huye, Rwanda",
  });

  const [profile, setProfile] = useState({
    username: "Admin",
    email: "admin@restaurantpro.com",
  });

  const [message, setMessage] = useState("");

  function handleSave() {
    localStorage.setItem("restaurantSettings", JSON.stringify(restaurant));
    localStorage.setItem("profileSettings", JSON.stringify(profile));
    setMessage("Settings saved successfully!");
  }

  return (
    <div className="min-h-screen bg-slate-100 md:flex">
      <aside className="w-full bg-slate-950 p-6 text-white md:min-h-screen md:w-64">
        <h1 className="mb-10 text-2xl font-bold">
          Restaurant<span className="text-orange-400">Pro</span>
        </h1>

        <nav className="space-y-3">
          <Link href="/" className="block rounded-lg px-4 py-3 text-slate-300 hover:bg-slate-800">
            Dashboard
          </Link>
          <Link href="/reservations" className="block rounded-lg px-4 py-3 text-slate-300 hover:bg-slate-800">
            Reservations
          </Link>
          <Link href="/tables" className="block rounded-lg px-4 py-3 text-slate-300 hover:bg-slate-800">
            Tables
          </Link>
          <Link href="/settings" className="block rounded-lg bg-orange-500 px-4 py-3 font-semibold">
            Settings
          </Link>
        </nav>
      </aside>

      <main className="min-w-0 flex-1 p-6 md:p-10">
        <div className="mb-8">
          <p className="text-sm text-slate-500">Restaurant Management / Settings</p>
          <h2 className="mt-2 text-3xl font-bold text-slate-900">Settings</h2>
          <p className="mt-2 text-slate-500">
            Manage your restaurant and account information.
          </p>
        </div>

        <div className="mx-auto max-w-4xl space-y-6">
          <section className="rounded-xl bg-white p-6 shadow-sm">
            <h3 className="text-xl font-bold text-slate-900">Restaurant Information</h3>
            <p className="mt-1 text-sm text-slate-500">
              Update your restaurant details.
            </p>

            <div className="mt-6 grid gap-5 md:grid-cols-2">
              <div>
                <label className="text-sm font-medium text-slate-700">Restaurant Name</label>
                <input
                  value={restaurant.name}
                  onChange={e => setRestaurant({...restaurant, name: e.target.value})}
                  className="mt-2 w-full rounded-lg border border-slate-300 p-3 text-slate-900 outline-none focus:border-orange-500"
                />
              </div>

              <div>
                <label className="text-sm font-medium text-slate-700">Restaurant Email</label>
                <input
                  type="email"
                  value={restaurant.email}
                  onChange={e => setRestaurant({...restaurant, email: e.target.value})}
                  className="mt-2 w-full rounded-lg border border-slate-300 p-3 text-slate-900 outline-none focus:border-orange-500"
                />
              </div>

              <div>
                <label className="text-sm font-medium text-slate-700">Phone Number</label>
                <input
                  value={restaurant.phone}
                  onChange={e => setRestaurant({...restaurant, phone: e.target.value})}
                  className="mt-2 w-full rounded-lg border border-slate-300 p-3 text-slate-900 outline-none focus:border-orange-500"
                />
              </div>

              <div>
                <label className="text-sm font-medium text-slate-700">Restaurant Address</label>
                <input
                  value={restaurant.address}
                  onChange={e => setRestaurant({...restaurant, address: e.target.value})}
                  className="mt-2 w-full rounded-lg border border-slate-300 p-3 text-slate-900 outline-none focus:border-orange-500"
                />
              </div>
            </div>
          </section>

          <section className="rounded-xl bg-white p-6 shadow-sm">
            <h3 className="text-xl font-bold text-slate-900">Account Information</h3>
            <p className="mt-1 text-sm text-slate-500">
              Manage your administrator profile.
            </p>

            <div className="mt-6 grid gap-5 md:grid-cols-2">
              <div>
                <label className="text-sm font-medium text-slate-700">Username</label>
                <input
                  value={profile.username}
                  onChange={e => setProfile({...profile, username: e.target.value})}
                  className="mt-2 w-full rounded-lg border border-slate-300 p-3 text-slate-900 outline-none focus:border-orange-500"
                />
              </div>

              <div>
                <label className="text-sm font-medium text-slate-700">Account Email</label>
                <input
                  type="email"
                  value={profile.email}
                  onChange={e => setProfile({...profile, email: e.target.value})}
                  className="mt-2 w-full rounded-lg border border-slate-300 p-3 text-slate-900 outline-none focus:border-orange-500"
                />
              </div>
            </div>
          </section>

          <div className="flex flex-wrap items-center gap-4">
            <button
              onClick={handleSave}
              className="rounded-lg bg-orange-500 px-6 py-3 font-semibold text-white hover:bg-orange-600"
            >
              Save Settings
            </button>

            {message && (
              <p className="text-sm font-medium text-green-600">{message}</p>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
