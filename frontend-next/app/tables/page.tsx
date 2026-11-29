
"use client";

import Link from "next/link";
import { useState } from "react";

type RestaurantTable = {
  id: number;
  number: number;
  capacity: number;
  status: "Available" | "Occupied";
};

export default function TablesPage() {
  const [tables, setTables] = useState<RestaurantTable[]>(
    Array.from({ length: 10 }, (_, i) => ({
      id: i + 1,
      number: i + 1,
      capacity: i < 4 ? 2 : i < 8 ? 4 : 6,
      status: i === 1 || i === 4 ? "Occupied" : "Available",
    }))
  );

  const [editing, setEditing] = useState<number | null>(null);
  const [capacity, setCapacity] = useState(2);

  const available = tables.filter(t => t.status === "Available").length;
  const occupied = tables.filter(t => t.status === "Occupied").length;

  function toggleStatus(id: number) {
    setTables(current =>
      current.map(table =>
        table.id === id
          ? {
              ...table,
              status:
                table.status === "Available" ? "Occupied" : "Available",
            }
          : table
      )
    );
  }

  function saveCapacity(id: number) {
    setTables(current =>
      current.map(table =>
        table.id === id ? { ...table, capacity } : table
      )
    );
    setEditing(null);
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
          <Link href="/tables" className="block rounded-lg bg-orange-500 px-4 py-3 font-semibold">
            Tables
          </Link>
          <Link href="/settings" className="block rounded-lg px-4 py-3 text-slate-300 hover:bg-slate-800">
            Settings
          </Link>
        </nav>

        <div className="mt-12 rounded-xl bg-slate-900 p-4">
          <p className="text-sm font-semibold">Restaurant Management</p>
          <p className="mt-2 text-xs text-slate-400">
            Manage your restaurant tables and reservations.
          </p>
        </div>
      </aside>

      <main className="min-w-0 flex-1 p-6 md:p-10">
        <div className="mb-8">
          <p className="text-sm text-slate-500">Restaurant Management / Tables</p>
          <h2 className="mt-2 text-3xl font-bold text-slate-900">
            Table Management
          </h2>
          <p className="mt-2 text-slate-500">
            View table capacity and manage table availability.
          </p>
        </div>

        <div className="mb-8 grid gap-5 sm:grid-cols-3">
          <div className="rounded-xl bg-white p-6 shadow-sm">
            <p className="text-sm text-slate-500">Total Tables</p>
            <p className="mt-2 text-3xl font-bold text-slate-900">{tables.length}</p>
          </div>
          <div className="rounded-xl bg-white p-6 shadow-sm">
            <p className="text-sm text-slate-500">Available Tables</p>
            <p className="mt-2 text-3xl font-bold text-green-600">{available}</p>
          </div>
          <div className="rounded-xl bg-white p-6 shadow-sm">
            <p className="text-sm text-slate-500">Occupied Tables</p>
            <p className="mt-2 text-3xl font-bold text-orange-500">{occupied}</p>
          </div>
        </div>

        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-xl font-bold text-slate-900">Restaurant Tables</h3>
            <p className="mt-1 text-sm text-slate-500">
              Select a table to update its availability.
            </p>
          </div>
          <span className="rounded-lg bg-white px-4 py-2 text-sm text-slate-600 shadow-sm">
            {tables.length} Tables
          </span>
        </div>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {tables.map(table => (
            <div key={table.id} className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-orange-50 text-lg font-bold text-orange-600">
                  {table.number}
                </div>
                <span className={`rounded-full px-3 py-1 text-xs font-semibold ${
                  table.status === "Available"
                    ? "bg-green-100 text-green-700"
                    : "bg-orange-100 text-orange-700"
                }`}>
                  {table.status}
                </span>
              </div>

              <h4 className="mt-5 text-lg font-bold text-slate-900">
                Table {table.number}
              </h4>
              <p className="mt-1 text-sm text-slate-500">
                Seating capacity: {table.capacity} guests
              </p>

              {editing === table.id ? (
                <div className="mt-4">
                  <label className="text-sm text-slate-600">New capacity</label>
                  <input
                    type="number"
                    min="1"
                    max="20"
                    value={capacity}
                    onChange={e => setCapacity(Number(e.target.value))}
                    className="mt-2 w-full rounded-lg border border-slate-300 p-2 text-slate-900"
                  />
                  <div className="mt-3 flex gap-2">
                    <button
                      onClick={() => saveCapacity(table.id)}
                      className="flex-1 rounded-lg bg-orange-500 px-3 py-2 text-sm font-semibold text-white hover:bg-orange-600"
                    >
                      Save
                    </button>
                    <button
                      onClick={() => setEditing(null)}
                      className="rounded-lg border px-3 py-2 text-sm text-slate-600"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <div className="mt-5 flex gap-2">
                  <button
                    onClick={() => toggleStatus(table.id)}
                    className="flex-1 rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    {table.status === "Available" ? "Mark Occupied" : "Mark Available"}
                  </button>
                  <button
                    onClick={() => {
                      setEditing(table.id);
                      setCapacity(table.capacity);
                    }}
                    className="rounded-lg bg-slate-900 px-3 py-2 text-sm font-semibold text-white hover:bg-slate-700"
                  >
                    Edit
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
