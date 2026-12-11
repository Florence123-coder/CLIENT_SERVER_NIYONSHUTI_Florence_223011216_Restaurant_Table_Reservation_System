"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

type Role = "guest" | "host";

type RestaurantTable = {
  id: number;
  table_number: string;
  capacity: number;
  is_available: boolean;
};

type Reservation = {
  id: number;
  customer_name: string;
  customer_email: string;
  table: number;
  table_details?: RestaurantTable;
  reservation_date: string;
  reservation_time: string;
  number_of_guests: number;
  status: "Pending" | "Confirmed" | "Rejected" | "Completed";
  created_at?: string;
};

type PaginatedReservations = {
  count: number;
  next: string | null;
  previous: string | null;
  results: Reservation[];
};

type AnalyticsItem = {
  night: string;
  total_reservations: number;
};
type HostRequest = {
  id: string;
  full_name: string;
  created_at: string;
};

const ADMIN_USER_ID = "24c172c2-0b20-4433-b3f6-c8a2f7f4bba4";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000";

// Must match PAGE_SIZE in the Django REST framework settings.
const PAGE_SIZE = 5;

export default function RestaurantDashboard() {
  const router = useRouter();

  // Authentication
  const [authLoading, setAuthLoading] = useState(true);
  const [accessToken, setAccessToken] = useState("");
  const [userRole, setUserRole] = useState<Role | null>(null);
  const [userEmail, setUserEmail] = useState("");

 const [isAdmin, setIsAdmin] = useState(false);
 const [hostRequests, setHostRequests] = useState<HostRequest[]>([]);
 const [hostRequestsLoading, setHostRequestsLoading] = useState(false);
 const [approvingHostId, setApprovingHostId] = useState("");

  // Dashboard data
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [tables, setTables] = useState<RestaurantTable[]>([]);
  const [analytics, setAnalytics] = useState<AnalyticsItem[]>([]);

  // Loading and messages
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  // Navigation and pagination
  const [activeTab, setActiveTab] = useState("Dashboard");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);

  // Search and filters
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All");

  // Reservation form
  const [customerName, setCustomerName] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [selectedTable, setSelectedTable] = useState("");
  const [reservationDate, setReservationDate] = useState("");
  const [reservationTime, setReservationTime] = useState("");
  const [numberOfGuests, setNumberOfGuests] = useState("2");

  // Edit and details
  const [editingId, setEditingId] = useState<number | null>(null);
  const [selectedReservation, setSelectedReservation] =
    useState<Reservation | null>(null);
  const [detailsLoading, setDetailsLoading] = useState(false);

  // Host table creation
  const [newTableNumber, setNewTableNumber] = useState("");
  const [newTableCapacity, setNewTableCapacity] = useState("4");

  // Notification helper
  const noticeTimer = useRef<number | undefined>(undefined);

  const showNotice = (message: string) => {
    setNotice(message);
    window.clearTimeout(noticeTimer.current);
    noticeTimer.current = window.setTimeout(() => setNotice(""), 4000);
  };

  useEffect(() => () => window.clearTimeout(noticeTimer.current), []);

  // Read error messages returned by Django.
  const getErrorMessage = (data: unknown): string => {
    if (typeof data === "string") return data;

    if (data && typeof data === "object") {
      const record = data as Record<string, unknown>;

      if (typeof record.error === "string") return record.error;
      if (typeof record.detail === "string") return record.detail;
      if (typeof record.message === "string") return record.message;

      const messages = Object.entries(record).map(([key, value]) => {
        const text = Array.isArray(value)
          ? value.join(" ")
          : String(value);

        return `${key.replace(/_/g, " ")}: ${text}`;
      });

      if (messages.length) return messages.join(" | ");
    }

    return "Something went wrong. Please try again.";
  };

  // Every protected Django request receives the Supabase access token.
  const apiRequest = useCallback(
    async (path: string, options: RequestInit = {}) => {
      const { data } = await supabase.auth.getSession();
      const token = data.session?.access_token;

      if (!token) {
        throw new Error("Your session has expired. Please log in again.");
      }

      const headers = new Headers(options.headers);
      headers.set("Authorization", `Bearer ${token}`);
      headers.set("Accept", "application/json");

      if (options.body) {
        headers.set("Content-Type", "application/json");
      }

      console.log("SENDING REQUEST:", options.method || "GET", path);
      const response = await fetch(`${API_URL}${path}`, {
        ...options,
        headers,
      });

      console.log(
  "SERVER RESPONSE:",
  options.method || "GET",
  response.status,
  response.statusText
);

      const responseData = await response.json().catch(() => null);

      if (!response.ok) {
        if (response.status === 401) {
          throw new Error("Your session has expired. Please log in again.");
        }

        if (response.status === 403) {
          throw new Error(
            "You do not have permission to perform this action."
          );
        }

        if (response.status === 404) {
          throw new Error("The requested record was not found.");
        }

        throw new Error(getErrorMessage(responseData));
      }

      return responseData;
    },
    []
  );

    const loadHostRequests = useCallback(async () => {
    setHostRequestsLoading(true);

    try {
      const data = await apiRequest("/api/host-requests/");
      setHostRequests(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load host requests."
      );
    } finally {
      setHostRequestsLoading(false);
    }
  }, [apiRequest]);
    const approveHost = async (userId: string) => {
    setApprovingHostId(userId);

    try {
      const data = await apiRequest("/api/host-requests/", {
        method: "POST",
        body: JSON.stringify({ user_id: userId }),
      });

      showNotice(data?.message || "Host approved successfully.");
      await loadHostRequests();
    } catch (err) {
      showNotice(
        err instanceof Error
          ? err.message
          : "Unable to approve host."
      );
    } finally {
      setApprovingHostId("");
    }
  };
  // Check the Supabase login and retrieve the user's role.
  useEffect(() => {
    let active = true;

    const checkSession = async () => {
      try {
        const { data, error: sessionError } =
          await supabase.auth.getSession();

        if (sessionError) throw sessionError;

        const session = data.session;

        if (!session) {
          router.replace("/login");
          return;
        }

       
const { data: profile, error: profileError } = await supabase
  .from("profiles")
  .select("role, approval_status")
  .eq("id", session.user.id)
  .single();

if (profileError) {
  throw new Error(
    "Unable to load your account profile. Please check your profile in Supabase."
  );
}

if (
  profile.role === "pending_host" ||
  profile.approval_status === "pending"
) {
  await supabase.auth.signOut();

  if (active) {
    setError(
      "Your Host account is waiting for admin approval. Please try again after approval."
    );
  }

  return;
}

if (profile.role !== "guest" && profile.role !== "host") {
  throw new Error("Your account does not have a valid role.");
}

if (active) {
  setAccessToken(session.access_token);
  setUserEmail(session.user.email || "");
  setIsAdmin(session.user.id === ADMIN_USER_ID);
  setUserRole(profile.role as Role);
}

      } catch (err) {
        if (active) {
          setError(
            err instanceof Error ? err.message : "Unable to check your account."
          );
        }
      } finally {
        if (active) setAuthLoading(false);
      }
    };

    checkSession();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(() => {
      checkSession();
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [router]);

  // Load tables.
  const loadTables = useCallback(async () => {
    const data = await apiRequest("/api/tables/");
    setTables(Array.isArray(data) ? data : []);
  }, [apiRequest]);

  // Load reservations and pagination information.
  const loadReservations = useCallback(
    async (requestedPage: number) => {
      const data = (await apiRequest(
        `/api/reservations/?page=${requestedPage}`
      )) as PaginatedReservations;

      setReservations(data.results || []);
      setTotalCount(data.count || 0);
      setTotalPages(
        Math.max(1, Math.ceil((data.count || 0) / PAGE_SIZE))
      );
      setPage(requestedPage);
    },
    [apiRequest]
  );

  // Load analytics for hosts.
  const loadAnalytics = useCallback(async () => {
    const data = await apiRequest(
      "/api/analytics/reservations-per-night/"
    );

    setAnalytics(Array.isArray(data) ? data : []);
  }, [apiRequest]);

  // Load dashboard information after authentication.
  const loadDashboard = useCallback(
    async (requestedPage = 1) => {
      setLoading(true);
      setError("");

      try {
        await Promise.all([
          loadTables(),
          loadReservations(requestedPage),
          ...(userRole === "host" ? [loadAnalytics()] : []),
        ]);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Unable to load dashboard."
        );
      } finally {
        setLoading(false);
      }
    },
    [loadTables, loadReservations, loadAnalytics, userRole]
  );

    useEffect(() => {
    if (isAdmin && activeTab === "Host Approvals") {
      const timer = window.setTimeout(() => {
        loadHostRequests();
      }, 0);

      return () => window.clearTimeout(timer);
    }
  }, [isAdmin, activeTab, loadHostRequests]);

  useEffect(() => {
    if (!accessToken || !userRole) return undefined;

    const timer = window.setTimeout(() => {
      loadDashboard(1);
    }, 0);

    return () => window.clearTimeout(timer);
  }, [accessToken, userRole, loadDashboard]);

  // Clear the reservation form.
  const clearForm = () => {
    setCustomerName("");
    setCustomerEmail("");
    setSelectedTable("");
    setReservationDate("");
    setReservationTime("");
    setNumberOfGuests("2");
    setEditingId(null);
  };

  // Create or update a reservation.
  const saveReservation = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (
      !customerName.trim() ||
      !customerEmail.trim() ||
      !selectedTable ||
      !reservationDate ||
      !reservationTime ||
      !numberOfGuests
    ) {
      showNotice("Please complete all reservation details.");
      return;
    }

    const guests = Number(numberOfGuests);
    const tableId = Number(selectedTable);
    const table = tables.find((item) => item.id === tableId);

    if (!table) {
      showNotice("Please select a valid table.");
      return;
    }

    if (guests < 1 || !Number.isInteger(guests)) {
      showNotice("The number of guests must be at least 1.");
      return;
    }

    if (guests > table.capacity) {
      showNotice(
        `This table has only ${table.capacity} seats. You selected ${guests} guests.`
      );
      return;
    }

    setSaving(true);
    setError("");

    const payload = {
      customer_name: customerName.trim(),
      customer_email: customerEmail.trim(),
      table: tableId,
      reservation_date: reservationDate,
      reservation_time: reservationTime,
      number_of_guests: guests,
    };

    try {
      if (editingId !== null) {
        await apiRequest(`/api/reservations/${editingId}/`, {
          method: "PATCH",
          body: JSON.stringify(payload),
        });

        showNotice("Reservation updated successfully.");
      } else {
         console.log("POST REQUEST IS RUNNING");
        await apiRequest("/api/reservations/", {
          method: "POST",
          body: JSON.stringify(payload),
        });

        showNotice("Reservation created successfully.");
      }

      clearForm();
      setActiveTab("Reservations");
      await loadDashboard(1);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Unable to save reservation.";

      setError(message);
      showNotice(message);
    } finally {
      setSaving(false);
    }
  };

  // Retrieve reservation details from Django.
  const viewDetails = async (id: number) => {
    setDetailsLoading(true);
    setSelectedReservation(null);
    setError("");

    try {
      const data = await apiRequest(`/api/reservations/${id}/`);
      setSelectedReservation(data as Reservation);
    } catch (err) {
      showNotice(
        err instanceof Error ? err.message : "Unable to load details."
      );
    } finally {
      setDetailsLoading(false);
    }
  };

  // Prepare a reservation for editing.
  const editReservation = (reservation: Reservation) => {
    setEditingId(reservation.id);
    setCustomerName(reservation.customer_name);
    setCustomerEmail(reservation.customer_email);
    setSelectedTable(String(reservation.table));
    setReservationDate(reservation.reservation_date);
    setReservationTime(reservation.reservation_time.slice(0, 5));
    setNumberOfGuests(String(reservation.number_of_guests));
    setActiveTab("Add Reservation");
    setSelectedReservation(null);

    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // Host updates reservation status.
  const updateStatus = async (
    id: number,
    status: Reservation["status"]
  ) => {
    if (userRole !== "host") {
      showNotice("Only hosts can change reservation status.");
      return;
    }

    try {
      await apiRequest(`/api/reservations/${id}/`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      });

      showNotice("Reservation status updated.");
      await loadDashboard(page);
    } catch (err) {
      showNotice(
        err instanceof Error ? err.message : "Unable to update status."
      );
    }
  };

  // Delete a reservation.
  const deleteReservation = async (id: number) => {
    if (!window.confirm("Are you sure you want to delete this reservation?")) {
      return;
    }

    try {
      await apiRequest(`/api/reservations/${id}/`, {
        method: "DELETE",
      });

      showNotice("Reservation deleted successfully.");

      // If the last item on a page was deleted, go back one page.
      const nextPage =
        reservations.length === 1 && page > 1 ? page - 1 : page;
      await loadDashboard(nextPage);
    } catch (err) {
      showNotice(
        err instanceof Error ? err.message : "Unable to delete reservation."
      );
    }
  };

  // Create a restaurant table. Hosts only.
  const createTable = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!newTableNumber.trim() || Number(newTableCapacity) < 1) {
      showNotice("Enter a table number and a valid capacity.");
      return;
    }

    try {
      await apiRequest("/api/tables/", {
        method: "POST",
        body: JSON.stringify({
          table_number: newTableNumber.trim(),
          capacity: Number(newTableCapacity),
        }),
      });

      setNewTableNumber("");
      setNewTableCapacity("4");
      showNotice("Restaurant table created successfully.");
      await loadTables();
    } catch (err) {
      showNotice(
        err instanceof Error ? err.message : "Unable to create table."
      );
    }
  };

  // Sign out.
  const logout = async () => {
    const { error: logoutError } = await supabase.auth.signOut();

    if (logoutError) {
      showNotice("Unable to log out. Please try again.");
      return;
    }

    router.replace("/login");
  };

  // Search and filter the current reservation page.
  const filteredReservations = reservations.filter((reservation) => {
    const matchesSearch =
      reservation.customer_name
        .toLowerCase()
        .includes(search.toLowerCase()) ||
      reservation.customer_email
        .toLowerCase()
        .includes(search.toLowerCase());

    const matchesFilter =
      filter === "All" || reservation.status === filter;

    return matchesSearch && matchesFilter;
  });

  // Dashboard statistics for the current page.
  const pending = reservations.filter(
    (item) => item.status === "Pending"
  ).length;

  const confirmed = reservations.filter(
    (item) => item.status === "Confirmed"
  ).length;

  const completed = reservations.filter(
    (item) => item.status === "Completed"
  ).length;

  const maximumAnalytics = Math.max(
    1,
    ...analytics.map((item) => item.total_reservations)
  );

  const statusClass = (status: string) => {
    switch (status) {
      case "Confirmed":
        return "bg-green-100 text-green-700";
      case "Rejected":
        return "bg-red-100 text-red-700";
      case "Completed":
        return "bg-blue-100 text-blue-700";
      default:
        return "bg-yellow-100 text-yellow-800";
    }
  };

  // Authentication loading screen.
  if (authLoading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-100">
        <div className="rounded-xl bg-white p-8 text-center shadow">
          <div className="mx-auto mb-4 h-10 w-10 animate-spin rounded-full border-4 border-slate-200 border-t-blue-600" />
          <p className="font-medium text-slate-700">
            Checking your account. Please wait...
          </p>
        </div>
      </main>
    );
  }

  if (!accessToken || !userRole) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-100 p-5">
        <div className="w-full max-w-md rounded-2xl bg-white p-8 text-center shadow-lg">
          <h1 className="mb-3 text-2xl font-bold text-slate-900">
            RestaurantPro
          </h1>
          <p className="mb-5 text-sm text-red-600">
            {error || "Please log in to continue."}
          </p>
          <button
            onClick={() => router.replace("/login")}
            className="rounded-lg bg-[#0A2E8A] px-6 py-3 font-semibold text-white hover:bg-[#082470]"
          >
            Go to Login
          </button>
        </div>
      </main>
    );
  }

  const navItems = [
  "Dashboard",
  "Reservations",
  "Add Reservation",
  "Tables",
  ...(userRole === "host" ? ["Analytics"] : []),
  ...(isAdmin ? ["Host Approvals"] : []),
];

  const availableTables = tables.filter((t) => t.is_available).length;

  return (
    <div className="min-h-screen bg-[#F3F6FB]">
      {/* Top navigation bar */}
      <header className="relative overflow-hidden bg-[#051F5B] text-white shadow-lg">
        {/* curved blue shape */}
        <div className="pointer-events-none absolute -right-24 -top-24 h-64 w-[28rem] rounded-full bg-[#0A3FD6]" />

        <div className="relative z-10 mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-4 md:px-8">
          <div className="flex items-center gap-3">
            <span className="text-3xl text-[#FFC20E]">🍴</span>
            <div>
              <h1 className="whitespace-nowrap text-2xl font-extrabold leading-none">
                Restaurant<span className="text-[#FFC20E]">Pro</span>
              </h1>
              <p className="mt-1 text-[11px] text-blue-200">
                Table Reservation System
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden text-right sm:block">
              <p className="max-w-[220px] truncate text-sm font-semibold">
                {userEmail}
              </p>
              <span className="inline-block rounded-full bg-[#FFC20E]/20 px-3 py-0.5 text-[11px] capitalize text-[#FFC20E]">
                {userRole}
              </span>
            </div>
            <button
              onClick={logout}
              className="rounded-lg border border-white/30 px-4 py-2 text-sm hover:bg-white/10"
            >
              ↪ Sign out
            </button>
          </div>
        </div>

        <nav className="relative z-10 mx-auto flex max-w-7xl flex-wrap gap-2 px-4 pb-3 md:px-8">
          {navItems.map((item) => (
            <button
              key={item}
              onClick={() => {
                setActiveTab(item);
                setSelectedReservation(null);
                setError("");
              }}
              className={`rounded-lg px-4 py-2 text-sm transition ${
                activeTab === item
                  ? "bg-[#FFC20E] font-semibold text-[#051F5B] shadow-md"
                  : "text-blue-100 hover:bg-white/10 hover:text-white"
              }`}
            >
              {item === "Dashboard" && "▦  "}
              {item === "Reservations" && "▤  "}
              {item === "Add Reservation" && "+  "}
              {item === "Tables" && "▣  "}
              {item === "Analytics" && "▥  "}
              {item}
            </button>
          ))}
        </nav>
      </header>

      {/* Main content */}
      <main className="mx-auto min-w-0 max-w-7xl p-4 md:p-8">
        <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-sm text-slate-500">
              Restaurant Management
            </p>
            <h2 className="mt-1 text-2xl font-bold text-slate-900">
              {activeTab === "Dashboard"
                ? "Dashboard Overview"
                : activeTab}
            </h2>
          </div>

          <button
            onClick={() => loadDashboard(page)}
            disabled={loading}
            className="rounded-lg border border-[#0A2E8A] bg-white px-4 py-2 text-sm font-semibold text-[#0A2E8A] hover:bg-blue-50 disabled:opacity-50"
          >
            ↻ Refresh
          </button>
        </header>

         {/* Welcome Banner */}
        {activeTab === "Dashboard" && (
          <section
            className="relative mb-8 overflow-hidden rounded-3xl bg-cover bg-center p-6 text-white shadow-xl md:p-10"
            style={{
  backgroundImage:
    "linear-gradient(90deg, rgba(5,31,91,0.92) 0%, rgba(5,31,91,0.72) 45%, rgba(5,31,91,0.20) 100%), url('https://www2.minneapolismn.gov/media/content-assets/images/stock-photos/People-in-restaurant-alex-haney-CAhjZmVk5H4-Unsplash.jpg')",
  backgroundSize: "cover",
  backgroundPosition: "center",
}}
          >
            <div className="relative z-10 grid items-center gap-8 lg:grid-cols-2">
              <div>
                <h2 className="text-4xl font-extrabold leading-tight md:text-5xl">
                  Welcome to
                  <span className="block">
                    Restaurant<span className="text-[#FFC20E]">Pro</span>
                  </span>
                </h2>

                <p className="mt-3 text-lg font-medium">
                  Book your table in just a few clicks
                </p>

                <ul className="mt-5 space-y-2 text-sm">
                  {[
                    "Reserve a table easily",
                    "View available tables",
                    "Enjoy your meal",
                  ].map((text) => (
                    <li key={text} className="flex items-center gap-3">
                      <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#FFC20E] text-xs font-bold text-[#051F5B]">
                        ✓
                      </span>
                      {text}
                    </li>
                  ))}
                </ul>

                <button
                  onClick={() => setActiveTab("Tables")}
                  className="mt-6 rounded-lg bg-[#FFC20E] px-5 py-3 text-sm font-bold text-[#051F5B] hover:bg-yellow-300"
                >
                  Learn More →
                </button>
              </div>

              {/* White card (replaces the login card of the design) */}
              <div className="ml-auto w-full max-w-sm rounded-2xl bg-white p-6 text-slate-800 shadow-2xl">
                <h3 className="mb-4 flex items-center justify-center gap-2 text-xl font-bold text-[#051F5B]">
                  👥 Quick Reservation
                </h3>

                <div className="space-y-3 text-sm">
                  <div className="flex items-center justify-between rounded-lg border border-slate-200 px-4 py-3">
                    <span className="text-slate-500">Total reservations</span>
                    <strong>{totalCount}</strong>
                  </div>
                  <div className="flex items-center justify-between rounded-lg border border-slate-200 px-4 py-3">
                    <span className="text-slate-500">Available tables</span>
                    <strong>{availableTables}</strong>
                  </div>
                  <div className="flex items-center justify-between rounded-lg border border-slate-200 px-4 py-3">
                    <span className="text-slate-500">Pending</span>
                    <strong>{pending}</strong>
                  </div>
                </div>

                <button
                  onClick={() => {
                    clearForm();
                    setActiveTab("Add Reservation");
                  }}
                  className="mt-4 w-full rounded-lg bg-[#0A2E8A] py-3 font-semibold text-white hover:bg-[#082470]"
                >
                  Make a Reservation
                </button>
              </div>
            </div>
          </section>
        )}

        {/* Notification */}
        {notice && (
          <div className="mb-5 rounded-lg border border-blue-200 bg-blue-50 p-3 text-sm text-blue-800">
            {notice}
          </div>
        )}

        {/* API errors */}
        {error && (
          <div className="mb-5 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            <strong>Something went wrong:</strong> {error}
          </div>
        )}

        {loading && (
          <div className="mb-5 rounded-lg bg-blue-50 p-3 text-sm text-blue-700">
            Loading information from the Django server...
          </div>
        )}

        {/* Dashboard */}
        {activeTab === "Dashboard" && (
          <>
            <section className="mb-8 grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
              {[
                {
                  title: "Total Reservations",
                  value: totalCount,
                  color: "text-[#0A2E8A]",
                  icon: "▤",
                },
                {
                  title: "Pending",
                  value: pending,
                  color: "text-yellow-600",
                  icon: "◷",
                },
                {
                  title: "Confirmed",
                  value: confirmed,
                  color: "text-green-600",
                  icon: "✓",
                },
                {
                  title: "Completed",
                  value: completed,
                  color: "text-purple-600",
                  icon: "★",
                },
              ].map((stat) => (
                <div
                  key={stat.title}
                  className="rounded-2xl bg-white p-5 shadow-sm"
                >
                  <div className="flex items-center justify-between">
                    <p className="text-sm text-slate-500">{stat.title}</p>
                    <span className={`text-2xl ${stat.color}`}>
                      {stat.icon}
                    </span>
                  </div>
                  <p className="mt-3 text-3xl font-bold text-slate-900">
                    {stat.value}
                  </p>
                </div>
              ))}
            </section>

            <section className="mb-8 grid gap-6 xl:grid-cols-2">
              <div className="rounded-2xl bg-white p-6 shadow-sm">
                <div className="mb-5 flex items-center justify-between">
                  <h3 className="font-bold text-slate-900">
                    Recent Reservations
                  </h3>
                  <button
                    onClick={() => setActiveTab("Reservations")}
                    className="text-sm font-medium text-[#0A2E8A]"
                  >
                    View all
                  </button>
                </div>

                {reservations.length === 0 ? (
                  <p className="py-8 text-center text-sm text-slate-500">
                    No reservations found. Create your first reservation.
                  </p>
                ) : (
                  <div className="space-y-4">
                    {reservations.slice(0, 4).map((reservation) => (
                      <div
                        key={reservation.id}
                        className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4 last:border-0"
                      >
                        <div>
                          <p className="font-semibold text-slate-800">
                            {reservation.customer_name}
                          </p>
                          <p className="text-xs text-slate-500">
                            Table {reservation.table_details?.table_number || reservation.table}
                            {" · "}
                            {reservation.reservation_date}
                          </p>
                        </div>
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-semibold ${statusClass(
                            reservation.status
                          )}`}
                        >
                          {reservation.status}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="rounded-2xl bg-white p-6 shadow-sm">
                <h3 className="mb-5 font-bold text-slate-900">
                  Quick Actions
                </h3>
                <div className="grid gap-3">
                  <button
                    onClick={() => setActiveTab("Add Reservation")}
                    className="rounded-xl bg-[#0A2E8A] p-4 text-left font-semibold text-white hover:bg-[#082470]"
                  >
                    + Create a Reservation
                    <p className="mt-1 text-xs font-normal text-blue-100">
                      Reserve a table for a customer
                    </p>
                  </button>

                  <button
                    onClick={() => setActiveTab("Reservations")}
                    className="rounded-xl bg-slate-100 p-4 text-left font-semibold text-slate-800 hover:bg-slate-200"
                  >
                    View Reservations
                    <p className="mt-1 text-xs font-normal text-slate-500">
                      View, edit and manage reservations
                    </p>
                  </button>

                  <button
                    onClick={() => setActiveTab("Tables")}
                    className="rounded-xl bg-slate-100 p-4 text-left font-semibold text-slate-800 hover:bg-slate-200"
                  >
                    View Restaurant Tables
                    <p className="mt-1 text-xs font-normal text-slate-500">
                      Check table capacity and availability
                    </p>
                  </button>
                </div>
              </div>
            </section>

            {userRole === "host" && (
              <section className="rounded-2xl bg-white p-6 shadow-sm">
                <h3 className="mb-2 font-bold text-slate-900">
                  Reservations per Night
                </h3>
                <p className="mb-6 text-sm text-slate-500">
                  Analytics from your Django database
                </p>

                {analytics.length === 0 ? (
                  <p className="text-sm text-slate-500">
                    No analytics data available yet.
                  </p>
                ) : (
                  <div className="space-y-4">
                    {analytics.map((item) => (
                      <div key={item.night}>
                        <div className="mb-1 flex justify-between text-sm">
                          <span className="text-slate-600">
                            {item.night}
                          </span>
                          <strong>{item.total_reservations}</strong>
                        </div>
                        <div className="h-3 overflow-hidden rounded-full bg-slate-100">
                          <div
                            className="h-full rounded-full bg-[#0A2E8A]"
                            style={{
                              width: `${(item.total_reservations / maximumAnalytics) * 100}%`,
                            }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            )}
          </>
        )}

        {/* Reservation list */}
        {activeTab === "Reservations" && (
          <section className="rounded-2xl bg-white p-5 shadow-sm md:p-6">
            <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
              <div>
                <h3 className="text-lg font-bold text-slate-900">
                  Reservation Management
                </h3>
                <p className="mt-1 text-sm text-slate-500">
                  Reservations stored in the Django database
                </p>
              </div>

              <button
                onClick={() => {
                  clearForm();
                  setActiveTab("Add Reservation");
                }}
                className="rounded-lg bg-[#0A2E8A] px-4 py-2 text-sm font-semibold text-white hover:bg-[#082470]"
              >
                + Add Reservation
              </button>
            </div>

            <div className="mb-5 grid gap-3 md:grid-cols-2">
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search customer or email..."
                className="rounded-lg border border-slate-300 px-4 py-3 text-sm outline-none focus:border-[#0A2E8A]"
              />

              <select
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
                className="rounded-lg border border-slate-300 px-4 py-3 text-sm outline-none focus:border-[#0A2E8A]"
              >
                <option value="All">All statuses</option>
                <option value="Pending">Pending</option>
                <option value="Confirmed">Confirmed</option>
                <option value="Rejected">Rejected</option>
                <option value="Completed">Completed</option>
              </select>
            </div>

            {filteredReservations.length === 0 ? (
              <div className="rounded-xl bg-slate-50 py-12 text-center">
                <p className="font-semibold text-slate-700">
                  No reservations found
                </p>
                <p className="mt-2 text-sm text-slate-500">
                  Try another search or create a reservation.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[850px] text-left text-sm">
                  <thead>
                    <tr className="border-b bg-slate-50 text-xs uppercase text-slate-500">
                      <th className="p-3">Customer</th>
                      <th className="p-3">Table</th>
                      <th className="p-3">Date</th>
                      <th className="p-3">Time</th>
                      <th className="p-3">Guests</th>
                      <th className="p-3">Status</th>
                      <th className="p-3">Actions</th>
                    </tr>
                  </thead>

                  <tbody>
                    {filteredReservations.map((reservation) => (
                      <tr
                        key={reservation.id}
                        className="border-b border-slate-100 hover:bg-slate-50"
                      >
                        <td className="p-3">
                          <p className="font-semibold text-slate-800">
                            {reservation.customer_name}
                          </p>
                          <p className="text-xs text-slate-500">
                            {reservation.customer_email}
                          </p>
                        </td>

                        <td className="p-3 text-slate-600">
                          {reservation.table_details?.table_number ||
                            reservation.table}
                        </td>

                        <td className="p-3 text-slate-600">
                          {reservation.reservation_date}
                        </td>

                        <td className="p-3 text-slate-600">
                          {reservation.reservation_time.slice(0, 5)}
                        </td>

                        <td className="p-3 text-slate-600">
                          {reservation.number_of_guests}
                        </td>

                        <td className="p-3">
                          <span
                            className={`rounded-full px-3 py-1 text-xs font-semibold ${statusClass(
                              reservation.status
                            )}`}
                          >
                            {reservation.status}
                          </span>
                        </td>

                        <td className="p-3">
                          <div className="flex flex-wrap gap-2">
                            <button
                              onClick={() => viewDetails(reservation.id)}
                              className="rounded bg-blue-50 px-2 py-1 text-xs font-medium text-blue-700"
                            >
                              View
                            </button>

                            <button
                              onClick={() => editReservation(reservation)}
                              className="rounded bg-yellow-50 px-2 py-1 text-xs font-medium text-yellow-700"
                            >
                              Edit
                            </button>

                            {userRole === "host" && (
                              <select
                                value={reservation.status}
                                onChange={(e) =>
                                  updateStatus(
                                    reservation.id,
                                    e.target.value as Reservation["status"]
                                  )
                                }
                                className="max-w-[115px] rounded border border-slate-200 px-2 py-1 text-xs"
                                aria-label="Change reservation status"
                              >
                                <option value="Pending">Pending</option>
                                <option value="Confirmed">Confirmed</option>
                                <option value="Rejected">Rejected</option>
                                <option value="Completed">Completed</option>
                              </select>
                            )}

                            <button
                              onClick={() =>
                                deleteReservation(reservation.id)
                              }
                              className="rounded bg-red-50 px-2 py-1 text-xs font-medium text-red-700"
                            >
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* Pagination */}
            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t pt-4">
              <p className="text-sm text-slate-500">
                Total records: {totalCount} · Page {page} of {totalPages}
              </p>

              <div className="flex gap-2">
                <button
                  disabled={page <= 1 || loading}
                  onClick={() => loadDashboard(page - 1)}
                  className="rounded-lg border px-4 py-2 text-sm disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Previous
                </button>

                <button
                  disabled={page >= totalPages || loading}
                  onClick={() => loadDashboard(page + 1)}
                  className="rounded-lg border px-4 py-2 text-sm disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Next
                </button>
              </div>
            </div>
          </section>
        )}

        {/* Create and edit reservation */}
        {activeTab === "Add Reservation" && (
          <section className="max-w-3xl rounded-2xl bg-white p-6 shadow-sm md:p-8">
            <h3 className="mb-2 text-lg font-bold text-slate-900">
              {editingId ? "Edit Reservation" : "Create a Reservation"}
            </h3>

            <p className="mb-6 text-sm text-slate-500">
              Enter the customer information and select an available table.
            </p>

            <form onSubmit={saveReservation} className="space-y-5">
              <div className="grid gap-5 md:grid-cols-2">
                <div>
                  <label className="mb-2 block text-sm font-medium text-slate-700">
                    Customer Name
                  </label>
                  <input
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    required
                    maxLength={100}
                    placeholder="Enter customer name"
                    className="w-full rounded-lg border border-slate-300 px-4 py-3 outline-none focus:border-[#0A2E8A]"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium text-slate-700">
                    Customer Email
                  </label>
                  <input
                    type="email"
                    value={customerEmail}
                    onChange={(e) => setCustomerEmail(e.target.value)}
                    required
                    placeholder="customer@example.com"
                    className="w-full rounded-lg border border-slate-300 px-4 py-3 outline-none focus:border-[#0A2E8A]"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium text-slate-700">
                    Restaurant Table
                  </label>
                  <select
                    value={selectedTable}
                    onChange={(e) => setSelectedTable(e.target.value)}
                    required
                    className="w-full rounded-lg border border-slate-300 px-4 py-3 outline-none focus:border-[#0A2E8A]"
                  >
                    <option value="">Select a table</option>
                    {tables
                      .filter(
                        (table) =>
                          table.is_available ||
                          String(table.id) === selectedTable
                      )
                      .map((table) => (
                        <option key={table.id} value={table.id}>
                          {table.table_number} — {table.capacity} seats
                        </option>
                      ))}
                  </select>
                  {tables.length === 0 && (
                    <p className="mt-2 text-xs text-red-600">
                      No restaurant tables are available. Please contact the host.
                    </p>
                  )}
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium text-slate-700">
                    Number of Guests
                  </label>
                  <input
                    type="number"
                    min="1"
                    max={
                      tables.find(
                        (table) => table.id === Number(selectedTable)
                      )?.capacity || undefined
                    }
                    value={numberOfGuests}
                    onChange={(e) => setNumberOfGuests(e.target.value)}
                    required
                    className="w-full rounded-lg border border-slate-300 px-4 py-3 outline-none focus:border-[#0A2E8A]"
                  />
                  {selectedTable && (
                    <p className="mt-2 text-xs text-slate-500">
                      Table capacity:{" "}
                      {
                        tables.find(
                          (table) => table.id === Number(selectedTable)
                        )?.capacity
                      }{" "}
                      seats
                    </p>
                  )}
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium text-slate-700">
                    Reservation Date
                  </label>
                  <input
                    type="date"
                    min={
                      editingId === null
                        ? new Date().toLocaleDateString("en-CA")
                        : undefined
                    }
                    value={reservationDate}
                    onChange={(e) => setReservationDate(e.target.value)}
                    required
                    className="w-full rounded-lg border border-slate-300 px-4 py-3 outline-none focus:border-[#0A2E8A]"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium text-slate-700">
                    Reservation Time
                  </label>
                  <input
                    type="time"
                    value={reservationTime}
                    onChange={(e) => setReservationTime(e.target.value)}
                    required
                    className="w-full rounded-lg border border-slate-300 px-4 py-3 outline-none focus:border-[#0A2E8A]"
                  />
                </div>
              </div>

              <div className="rounded-lg bg-blue-50 p-4 text-sm text-blue-800">
                <strong>Reservation rules:</strong>
                <ul className="mt-2 list-inside list-disc space-y-1">
                  <li>The number of guests cannot exceed table capacity.</li>
                  <li>Reservations on the same table must be at least 2 hours apart.</li>
                  <li>Django checks these rules when the reservation is submitted.</li>
                </ul>
              </div>

              <div className="flex flex-wrap gap-3">
                <button
                  type="submit"
                  disabled={saving || tables.length === 0}
                  className="rounded-lg bg-[#0A2E8A] px-6 py-3 font-semibold text-white hover:bg-[#082470] disabled:opacity-50"
                >
                  {saving
                    ? "Saving..."
                    : editingId
                      ? "Update Reservation"
                      : "Create Reservation"}
                </button>

                <button
                  type="button"
                  onClick={clearForm}
                  className="rounded-lg border border-slate-300 px-6 py-3 font-medium text-slate-700 hover:bg-slate-50"
                >
                  Clear Form
                </button>
              </div>
            </form>
          </section>
        )}

        {/* Tables */}
        {activeTab === "Tables" && (
          <section className="space-y-6">
            {userRole === "host" && (
              <div className="rounded-2xl bg-white p-6 shadow-sm">
                <h3 className="mb-5 font-bold text-slate-900">
                  Add Restaurant Table
                </h3>

                <form
                  onSubmit={createTable}
                  className="grid gap-4 md:grid-cols-3"
                >
                  <input
                    value={newTableNumber}
                    onChange={(e) => setNewTableNumber(e.target.value)}
                    required
                    placeholder="Table number e.g. T1"
                    className="rounded-lg border border-slate-300 px-4 py-3"
                  />

                  <input
                    type="number"
                    min="1"
                    value={newTableCapacity}
                    onChange={(e) => setNewTableCapacity(e.target.value)}
                    required
                    placeholder="Seats"
                    className="rounded-lg border border-slate-300 px-4 py-3"
                  />

                  <button
                    type="submit"
                    className="rounded-lg bg-[#0A2E8A] px-5 py-3 font-semibold text-white hover:bg-[#082470]"
                  >
                    + Create Table
                  </button>
                </form>
              </div>
            )}

            <div className="rounded-2xl bg-white p-6 shadow-sm">
              <h3 className="mb-5 font-bold text-slate-900">
                Restaurant Tables
              </h3>

              {tables.length === 0 ? (
                <p className="py-8 text-center text-sm text-slate-500">
                  No tables have been added yet.
                </p>
              ) : (
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {tables.map((table) => (
                    <div
                      key={table.id}
                      className="rounded-xl border border-slate-200 p-5"
                    >
                      <h4 className="text-lg font-bold text-slate-900">
                        {table.table_number}
                      </h4>
                      <p className="mt-2 text-sm text-slate-500">
                        Capacity: {table.capacity} seats
                      </p>
                      <span
                        className={`mt-3 inline-block rounded-full px-3 py-1 text-xs font-semibold ${
                          table.is_available
                            ? "bg-green-100 text-green-700"
                            : "bg-red-100 text-red-700"
                        }`}
                      >
                        {table.is_available ? "Available" : "Unavailable"}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>
        )}

        {/* Analytics */}
        {activeTab === "Analytics" && userRole === "host" && (
          <section className="rounded-2xl bg-white p-6 shadow-sm">
            <h3 className="text-lg font-bold text-slate-900">
              Reservations per Night
            </h3>
            <p className="mb-6 mt-1 text-sm text-slate-500">
              Reservation totals grouped by date
            </p>

            {analytics.length === 0 ? (
              <p className="py-8 text-center text-sm text-slate-500">
                No analytics information available.
              </p>
            ) : (
              <div className="space-y-5">
                {analytics.map((item) => (
                  <div key={item.night}>
                    <div className="mb-2 flex justify-between text-sm">
                      <span>{item.night}</span>
                      <strong>{item.total_reservations} reservations</strong>
                    </div>
                    <div className="h-4 rounded-full bg-slate-100">
                      <div
                        className="h-4 rounded-full bg-[#0A2E8A]"
                        style={{
                          width: `${(item.total_reservations / maximumAnalytics) * 100}%`,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}
                {/* Host Approvals - Admin only */}
        {activeTab === "Host Approvals" && isAdmin && (
          <section className="rounded-2xl bg-white p-6 shadow-sm">
            <div className="mb-6 flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold text-slate-900">
                  Host Approval Requests
                </h3>
                <p className="mt-1 text-sm text-slate-500">
                  Review and approve lecturer accounts.
                </p>
              </div>

              <button
                onClick={loadHostRequests}
                className="rounded-lg bg-blue-900 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800"
              >
                Refresh
              </button>
            </div>

            {hostRequestsLoading ? (
              <p className="py-8 text-center text-slate-500">
                Loading host requests...
              </p>
            ) : hostRequests.length === 0 ? (
              <p className="py-8 text-center text-slate-500">
                No pending host requests.
              </p>
            ) : (
              <div className="space-y-4">
                {hostRequests.map((request) => (
                  <div
                    key={request.id}
                    className="flex flex-col gap-4 rounded-xl border border-slate-200 p-4 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div>
                      <h4 className="font-semibold text-slate-900">
                        {request.full_name}
                      </h4>
                      <p className="text-xs text-slate-500">
                        Requested:{" "}
                        {new Date(request.created_at).toLocaleDateString()}
                      </p>
                    </div>

                    <button
                      onClick={() => approveHost(request.id)}
                      disabled={approvingHostId === request.id}
                      className="rounded-lg bg-green-700 px-5 py-2 text-sm font-semibold text-white hover:bg-green-800 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {approvingHostId === request.id
                        ? "Approving..."
                        : "Approve Host"}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {/* Reservation details */}
        {(selectedReservation || detailsLoading) && (
          <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-4">
            <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl">
              {detailsLoading ? (
                <p className="py-8 text-center text-slate-600">
                  Loading reservation details...
                </p>
              ) : selectedReservation ? (
                <>
                  <div className="mb-5 flex items-center justify-between">
                    <h3 className="text-xl font-bold text-slate-900">
                      Reservation Details
                    </h3>
                    <button
                      onClick={() => setSelectedReservation(null)}
                      className="rounded-lg px-3 py-2 text-slate-500 hover:bg-slate-100"
                    >
                      ✕
                    </button>
                  </div>

                  <div className="space-y-4 text-sm">
                    <p>
                      <strong>Customer:</strong>{" "}
                      {selectedReservation.customer_name}
                    </p>
                    <p>
                      <strong>Email:</strong>{" "}
                      {selectedReservation.customer_email}
                    </p>
                    <p>
                      <strong>Table:</strong>{" "}
                      {selectedReservation.table_details?.table_number ||
                        selectedReservation.table}
                    </p>
                    <p>
                      <strong>Date:</strong>{" "}
                      {selectedReservation.reservation_date}
                    </p>
                    <p>
                      <strong>Time:</strong>{" "}
                      {selectedReservation.reservation_time.slice(0, 5)}
                    </p>
                    <p>
                      <strong>Guests:</strong>{" "}
                      {selectedReservation.number_of_guests}
                    </p>
                    <p>
                      <strong>Status:</strong>{" "}
                      {selectedReservation.status}
                    </p>
                    <p>
                      <strong>Reservation ID:</strong>{" "}
                      {selectedReservation.id}
                    </p>
                  </div>

                  <button
                    onClick={() => setSelectedReservation(null)}
                    className="mt-6 w-full rounded-lg bg-[#0A2E8A] px-5 py-3 font-semibold text-white hover:bg-[#082470]"
                  >
                    Close Details
                  </button>
                </>
              ) : null}
            </div>
          </div>
        )}

               ```tsx
{/* Footer */}
<footer className="mt-10 border-t border-slate-200 bg-white px-6 py-6 text-center">
  <p className="font-bold text-[#051F5B]">
    Florence Niyonshuti
    <span className="mx-3">|</span>
    Registration Number: 223011216
  </p>

  <p className="mt-2 text-sm text-slate-600">
    © 2026 RestaurantPro. All rights reserved.
  </p>
</footer>
```
 </main>
    </div>
);
}