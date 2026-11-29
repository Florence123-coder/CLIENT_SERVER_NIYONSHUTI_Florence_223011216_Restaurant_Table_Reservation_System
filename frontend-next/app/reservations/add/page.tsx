
"use client";

import { useState } from "react";
import Link from "next/link";

export default function AddReservationPage() {
  const [form, setForm] = useState({
    customer: "",
    email: "",
    table: "",
    date: "",
    time: "",
    guests: "1",
  });

  const [message, setMessage] = useState("");

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    const newReservation = {
      id: Date.now(),
      ...form,
      guests: Number(form.guests),
      status: "Pending",
    };

    const existing = JSON.parse(
      localStorage.getItem("restaurantReservations") || "[]"
    );

    localStorage.setItem(
      "restaurantReservations",
      JSON.stringify([...existing, newReservation])
    );

    setMessage("Reservation added successfully!");

    setForm({
      customer: "",
      email: "",
      table: "",
      date: "",
      time: "",
      guests: "1",
    });
  }

  return (
    <main className="min-h-screen bg-slate-100 p-5 md:p-10">
      <div className="mx-auto max-w-3xl">

        <Link
          href="/reservations"
          className="text-sm font-medium text-blue-600 hover:underline"
        >
          ← Back to Reservations
        </Link>

        <div className="mb-8 mt-5">
          <h1 className="text-3xl font-bold text-slate-900">
            Add Reservation
          </h1>
          <p className="mt-2 text-slate-500">
            Enter customer information and booking details.
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="space-y-6 rounded-xl bg-white p-6 shadow-sm md:p-8"
        >
          <h2 className="border-b pb-4 text-lg font-semibold text-slate-800">
            Customer Information
          </h2>

          <div className="grid gap-5 md:grid-cols-2">
            <div>
              <label className="mb-2 block text-sm font-medium">
                Customer Name
              </label>
              <input
                required
                value={form.customer}
                onChange={(e) => setForm({ ...form, customer: e.target.value })}
                placeholder="Enter customer name"
                className="w-full rounded-lg border border-slate-300 p-3 outline-none focus:border-blue-600"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium">
                Email Address
              </label>
              <input
                required
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="customer@example.com"
                className="w-full rounded-lg border border-slate-300 p-3 outline-none focus:border-blue-600"
              />
            </div>
          </div>

          <h2 className="border-b pb-4 text-lg font-semibold text-slate-800">
            Reservation Details
          </h2>

          <div className="grid gap-5 md:grid-cols-2">
            <div>
              <label className="mb-2 block text-sm font-medium">
                Restaurant Table
              </label>
              <select
                required
                value={form.table}
                onChange={(e) => setForm({ ...form, table: e.target.value })}
                className="w-full rounded-lg border border-slate-300 bg-white p-3"
              >
                <option value="">Select a table</option>
                {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((number) => (
                  <option key={number} value={`Table ${number}`}>
                    Table {number}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium">
                Number of Guests
              </label>
              <input
                required
                type="number"
                min="1"
                max="20"
                value={form.guests}
                onChange={(e) => setForm({ ...form, guests: e.target.value })}
                className="w-full rounded-lg border border-slate-300 p-3"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium">
                Reservation Date
              </label>
              <input
                required
                type="date"
                min={new Date().toLocaleDateString("en-CA")}
                value={form.date}
                onChange={(e) => setForm({ ...form, date: e.target.value })}
                className="w-full rounded-lg border border-slate-300 p-3"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium">
                Reservation Time
              </label>
              <input
                required
                type="time"
                value={form.time}
                onChange={(e) => setForm({ ...form, time: e.target.value })}
                className="w-full rounded-lg border border-slate-300 p-3"
              />
            </div>
          </div>

          {message && (
            <p className="rounded-lg bg-green-50 p-3 text-sm text-green-700">
              {message}
            </p>
          )}

          <div className="flex flex-wrap justify-end gap-3 border-t pt-5">
            <Link
              href="/reservations"
              className="rounded-lg border border-slate-300 px-5 py-3 font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </Link>

            <button
              type="submit"
              className="rounded-lg bg-blue-600 px-6 py-3 font-semibold text-white hover:bg-blue-700"
            >
              Save Reservation
            </button>
          </div>
        </form>
      </div>
    </main>
  );
}
