
"use client";

import { useState } from "react";
import Link from "next/link";
type Reservation = {
  id: number;
  customer: string;
  email: string;
  table: string;
  date: string;
  time: string;
  guests: number;
  status: "Pending" | "Confirmed" | "Completed";
};

const initialReservations: Reservation[] = [
  { id: 1, customer: "John Smith", email: "john@gmail.com", table: "Table 1", date: "2026-11-23", time: "12:00", guests: 4, status: "Pending" },
  { id: 2, customer: "Mary Johnson", email: "mary@gmail.com", table: "Table 2", date: "2026-11-23", time: "19:00", guests: 2, status: "Confirmed" },
  { id: 3, customer: "David Brown", email: "david@gmail.com", table: "Table 3", date: "2026-11-24", time: "13:00", guests: 5, status: "Completed" },
  { id: 4, customer: "Sarah Wilson", email: "sarah@gmail.com", table: "Table 4", date: "2026-11-25", time: "18:30", guests: 3, status: "Pending" },
];

export default function ReservationsPage() {
  const [reservations, setReservations] = useState(initialReservations);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All");
  const [editing, setEditing] = useState<Reservation | null>(null);

  const filteredReservations = reservations.filter((r) => {
    const matchesSearch =
      r.customer.toLowerCase().includes(search.toLowerCase()) ||
      r.email.toLowerCase().includes(search.toLowerCase());

    const matchesFilter = filter === "All" || r.status === filter;

    return matchesSearch && matchesFilter;
  });

  function markCompleted(id: number) {
    setReservations((previous) =>
      previous.map((r) =>
        r.id === id ? { ...r, status: "Completed" } : r
      )
    );
  }

  function deleteReservation(id: number) {
    if (window.confirm("Are you sure you want to delete this reservation?")) {
      setReservations((previous) => previous.filter((r) => r.id !== id));
    }
  }

  function saveEdit() {
    if (!editing) return;

    setReservations((previous) =>
      previous.map((r) => (r.id === editing.id ? editing : r))
    );

    setEditing(null);
  }
function shareReservation(r: Reservation) {
  const message = `RestaurantPro - Reservation Details

Customer: ${r.customer}
Table: ${r.table}
Date: ${r.date}
Time: ${r.time}
Guests: ${r.guests}
Status: ${r.status}`;

  const whatsappUrl =
    `https://wa.me/?text=${encodeURIComponent(message)}`;

  window.open(whatsappUrl, "_blank");
}
  return (
    <main className="min-h-screen bg-slate-100">
      <aside className="fixed left-0 top-0 hidden h-full w-64 bg-slate-900 p-6 text-white md:block">
        <h1 className="mb-12 text-2xl font-bold">RestaurantPro</h1>

        <nav className="space-y-3">
          <Link href="/" className="block rounded-lg px-4 py-3 text-slate-300 hover:bg-slate-800">Dashboard</Link>
          <a href="/reservations" className="block rounded-lg bg-blue-600 px-4 py-3 font-medium">Reservations</a>
          <a href="/tables" className="block rounded-lg px-4 py-3 text-slate-300 hover:bg-slate-800">Tables</a>
          <a href="/settings" className="block rounded-lg px-4 py-3 text-slate-300 hover:bg-slate-800">Settings</a>
        </nav>
      </aside>

      <section className="p-5 md:ml-64 md:p-10">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-3xl font-bold text-slate-900">Reservations</h2>
            <p className="mt-1 text-slate-500">Manage all your restaurant bookings.</p>
          </div>

          <a href="/reservations/add" className="rounded-lg bg-blue-600 px-5 py-3 font-semibold text-white hover:bg-blue-700">
            + Add Reservation
          </a>
        </div>

        <div className="mb-6 grid gap-4 sm:grid-cols-3">
          {["All", "Pending", "Confirmed"].map((status) => (
            <button
              key={status}
              onClick={() => setFilter(status)}
              className={`rounded-xl border p-4 text-left font-semibold ${
                filter === status
                  ? "border-blue-600 bg-blue-50 text-blue-700"
                  : "border-slate-200 bg-white text-slate-700"
              }`}
            >
              {status} Reservations
              <p className="mt-2 text-2xl">
                {status === "All"
                  ? reservations.length
                  : reservations.filter((r) => r.status === status).length}
              </p>
            </button>
          ))}


        </div>

        <div className="mb-6 rounded-xl bg-white p-4 shadow-sm">
          <input
            type="text"
            placeholder="Search by customer name or email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-4 py-3 outline-none focus:border-blue-600"
          />
        </div>

        <div className="overflow-x-auto rounded-xl bg-white shadow-sm">
          <table className="w-full min-w-[850px] text-left text-sm">
            <thead className="bg-slate-50 text-slate-600">
              <tr>
                <th className="p-4">Customer</th>
                <th className="p-4">Table</th>
                <th className="p-4">Date & Time</th>
                <th className="p-4">Guests</th>
                <th className="p-4">Status</th>
                <th className="p-4">Actions</th>
              </tr>
            </thead>

            <tbody>
              {filteredReservations.map((r) => (
                <tr key={r.id} className="border-t border-slate-100">
                  <td className="p-4">
                    <p className="font-semibold text-slate-900">{r.customer}</p>
                    <p className="text-slate-500">{r.email}</p>
                  </td>
                  <td className="p-4 text-slate-700">{r.table}</td>
                  <td className="p-4 text-slate-700">{r.date} <br /> {r.time}</td>
                  <td className="p-4 text-slate-700">{r.guests}</td>
                  <td className="p-4">
                    <span className={`rounded-full px-3 py-1 text-xs font-semibold ${
                      r.status === "Completed"
                        ? "bg-green-100 text-green-700"
                        : r.status === "Confirmed"
                        ? "bg-blue-100 text-blue-700"
                        : "bg-yellow-100 text-yellow-700"
                    }`}>
                      {r.status}
                    </span>
                  </td>
                  <td className="space-x-2 p-4">
  <button onClick={() => setEditing({ ...r })} className="font-medium text-blue-600 hover:underline">Edit</button>

  {r.status !== "Completed" && (
    <button onClick={() => markCompleted(r.id)} className="font-medium text-green-600 hover:underline">Done</button>
  )}

  <button onClick={() => shareReservation(r)} className="font-medium text-green-700 hover:underline">Share</button>

  <button onClick={() => deleteReservation(r.id)} className="font-medium text-red-600 hover:underline">Delete</button>
</td>
                </tr>
              ))}

              {filteredReservations.length === 0 && (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-slate-500">
                    No reservations found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {editing && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
            <div className="w-full max-w-lg rounded-xl bg-white p-6 shadow-xl">
              <h3 className="mb-5 text-xl font-bold text-slate-900">Edit Reservation</h3>

              <div className="space-y-4">
                <input
                  value={editing.customer}
                  onChange={(e) => setEditing({ ...editing, customer: e.target.value })}
                  placeholder="Customer name"
                  className="w-full rounded-lg border p-3"
                />
                <input
                  value={editing.email}
                  onChange={(e) => setEditing({ ...editing, email: e.target.value })}
                  placeholder="Email"
                  className="w-full rounded-lg border p-3"
                />
                <input
                  value={editing.table}
                  onChange={(e) => setEditing({ ...editing, table: e.target.value })}
                  placeholder="Table"
                  className="w-full rounded-lg border p-3"
                />
                <input
                  type="date"
                  value={editing.date}
                  onChange={(e) => setEditing({ ...editing, date: e.target.value })}
                  className="w-full rounded-lg border p-3"
                />
                <input
                  type="time"
                  value={editing.time}
                  onChange={(e) => setEditing({ ...editing, time: e.target.value })}
                  className="w-full rounded-lg border p-3"
                />
                <input
                  type="number"
                  min="1"
                  value={editing.guests}
                  onChange={(e) => setEditing({ ...editing, guests: Number(e.target.value) })}
                  className="w-full rounded-lg border p-3"
                />
                <select
                  value={editing.status}
                  onChange={(e) => setEditing({ ...editing, status: e.target.value as Reservation["status"] })}
                  className="w-full rounded-lg border p-3"
                >
                  <option>Pending</option>
                  <option>Confirmed</option>
                  <option>Completed</option>
                </select>
              </div>

              <div className="mt-6 flex justify-end gap-3">
                <button onClick={() => setEditing(null)} className="rounded-lg border px-4 py-2">Cancel</button>
                <button onClick={saveEdit} className="rounded-lg bg-blue-600 px-4 py-2 font-semibold text-white">Save Changes</button>
              </div>
            </div>
          </div>
        )}
      </section>
    </main>
  );
}
