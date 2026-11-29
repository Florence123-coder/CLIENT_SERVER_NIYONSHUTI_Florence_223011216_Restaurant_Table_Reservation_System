
"use client";

import Link from "next/link";
import { useState } from "react";

type Reminder = {
  id: number;
  customer: string;
  email: string;
  table: string;
  date: string;
  time: string;
  staffEnabled: boolean;
  customerEnabled: boolean;
};

export default function RemindersPage() {
  const [reminders, setReminders] = useState<Reminder[]>([
    {
      id: 1,
      customer: "John Smith",
      email: "john@gmail.com",
      table: "Table 1",
      date: "2026-11-23",
      time: "12:00",
      staffEnabled: true,
      customerEnabled: true,
    },
    {
      id: 2,
      customer: "Mary Johnson",
      email: "mary@gmail.com",
      table: "Table 2",
      date: "2026-11-23",
      time: "19:00",
      staffEnabled: true,
      customerEnabled: true,
    },
    {
      id: 3,
      customer: "Sarah Wilson",
      email: "sarah@gmail.com",
      table: "Table 4",
      date: "2026-11-25",
      time: "18:30",
      staffEnabled: true,
      customerEnabled: false,
    },
  ]);

  const [reminderTime, setReminderTime] = useState("60");
  const [staffNotifications, setStaffNotifications] = useState(true);
  const [customerNotifications, setCustomerNotifications] = useState(true);
  const [message, setMessage] = useState("");

  function toggleReminder(id: number, field: "staffEnabled" | "customerEnabled") {
    setReminders(current =>
      current.map(item =>
        item.id === id ? { ...item, [field]: !item[field] } : item
      )
    );
  }

  function saveSettings() {
    localStorage.setItem("restaurantReminders", JSON.stringify({
      reminders,
      reminderTime,
      staffNotifications,
      customerNotifications,
    }));
    setMessage("Reminder settings saved successfully!");
  }

  return (
    <div className="min-h-screen bg-slate-100 md:flex">
      <aside className="w-full bg-slate-950 p-6 text-white md:min-h-screen md:w-64">
        <h1 className="mb-10 text-2xl font-bold">
          Restaurant<span className="text-orange-400">Pro</span>
        </h1>
        <nav className="space-y-3">
          <Link href="/" className="block rounded-lg px-4 py-3 text-slate-300 hover:bg-slate-800">Dashboard</Link>
          <Link href="/reservations" className="block rounded-lg px-4 py-3 text-slate-300 hover:bg-slate-800">Reservations</Link>
          <Link href="/tables" className="block rounded-lg px-4 py-3 text-slate-300 hover:bg-slate-800">Tables</Link>
          <Link href="/reminders" className="block rounded-lg bg-orange-500 px-4 py-3 font-semibold">Reminders</Link>
          <Link href="/settings" className="block rounded-lg px-4 py-3 text-slate-300 hover:bg-slate-800">Settings</Link>
        </nav>
      </aside>

      <main className="min-w-0 flex-1 p-6 md:p-10">
        <div className="mb-8">
          <p className="text-sm text-slate-500">Restaurant Management / Reminders</p>
          <h2 className="mt-2 text-3xl font-bold text-slate-900">Reservation Reminders</h2>
          <p className="mt-2 text-slate-500">
            Manage notifications for restaurant staff and customers.
          </p>
        </div>

        <div className="mb-8 grid gap-5 sm:grid-cols-3">
          <div className="rounded-xl bg-white p-6 shadow-sm">
            <p className="text-sm text-slate-500">Reservations with reminders</p>
            <p className="mt-2 text-3xl font-bold text-slate-900">{reminders.length}</p>
          </div>
          <div className="rounded-xl bg-white p-6 shadow-sm">
            <p className="text-sm text-slate-500">Staff notifications</p>
            <p className="mt-2 text-3xl font-bold text-green-600">{staffNotifications ? "On" : "Off"}</p>
          </div>
          <div className="rounded-xl bg-white p-6 shadow-sm">
            <p className="text-sm text-slate-500">Customer notifications</p>
            <p className="mt-2 text-3xl font-bold text-orange-500">{customerNotifications ? "On" : "Off"}</p>
          </div>
        </div>

        <section className="mb-8 rounded-xl bg-white p-6 shadow-sm">
          <h3 className="text-xl font-bold text-slate-900">Reminder Settings</h3>
          <p className="mt-1 text-sm text-slate-500">Choose when reminders should be sent.</p>

          <div className="mt-6 max-w-md">
            <label className="text-sm font-medium text-slate-700">
              Send reminder before reservation
            </label>
            <select
              value={reminderTime}
              onChange={e => setReminderTime(e.target.value)}
              className="mt-2 w-full rounded-lg border border-slate-300 p-3 text-slate-900"
            >
              <option value="15">15 minutes before</option>
              <option value="30">30 minutes before</option>
              <option value="60">1 hour before</option>
              <option value="120">2 hours before</option>
              <option value="1440">1 day before</option>
            </select>
          </div>

          <div className="mt-6 space-y-4">
            <label className="flex items-center justify-between gap-4 rounded-lg border border-slate-200 p-4">
              <span>
                <span className="block font-semibold text-slate-800">Staff notifications</span>
                <span className="text-sm text-slate-500">Notify restaurant staff about reservations.</span>
              </span>
              <input
                type="checkbox"
                checked={staffNotifications}
                onChange={e => setStaffNotifications(e.target.checked)}
                className="h-5 w-5 accent-orange-500"
              />
            </label>

            <label className="flex items-center justify-between gap-4 rounded-lg border border-slate-200 p-4">
              <span>
                <span className="block font-semibold text-slate-800">Customer notifications</span>
                <span className="text-sm text-slate-500">Notify customers about their reservations.</span>
              </span>
              <input
                type="checkbox"
                checked={customerNotifications}
                onChange={e => setCustomerNotifications(e.target.checked)}
                className="h-5 w-5 accent-orange-500"
              />
            </label>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-4">
            <button
              onClick={saveSettings}
              className="rounded-lg bg-orange-500 px-6 py-3 font-semibold text-white hover:bg-orange-600"
            >
              Save Settings
            </button>
            {message && <p className="text-sm font-medium text-green-600">{message}</p>}
          </div>
        </section>

        <section className="rounded-xl bg-white p-6 shadow-sm">
          <h3 className="text-xl font-bold text-slate-900">Upcoming Reservation Reminders</h3>
          <p className="mt-1 text-sm text-slate-500">
            Choose who should receive a reminder for each reservation.
          </p>

          <div className="mt-6 space-y-4">
            {reminders.map(item => (
              <div key={item.id} className="rounded-xl border border-slate-200 p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h4 className="font-bold text-slate-900">{item.customer}</h4>
                    <p className="mt-1 text-sm text-slate-500">{item.email}</p>
                    <p className="mt-2 text-sm text-slate-600">
                      {item.table} · {item.date} · {item.time}
                    </p>
                  </div>
                  <span className="rounded-full bg-blue-100 px-3 py-1 text-xs font-semibold text-blue-700">
                    Upcoming
                  </span>
                </div>

                <div className="mt-5 grid gap-3 sm:grid-cols-2">
                  <label className="flex items-center justify-between rounded-lg bg-slate-50 p-3">
                    <span className="text-sm font-medium text-slate-700">Staff reminder</span>
                    <input
                      type="checkbox"
                      checked={item.staffEnabled}
                      onChange={() => toggleReminder(item.id, "staffEnabled")}
                      className="h-5 w-5 accent-orange-500"
                    />
                  </label>
                  <label className="flex items-center justify-between rounded-lg bg-slate-50 p-3">
                    <span className="text-sm font-medium text-slate-700">Customer reminder</span>
                    <input
                      type="checkbox"
                      checked={item.customerEnabled}
                      onChange={() => toggleReminder(item.id, "customerEnabled")}
                      className="h-5 w-5 accent-orange-500"
                    />
                  </label>
                </div>
              </div>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
