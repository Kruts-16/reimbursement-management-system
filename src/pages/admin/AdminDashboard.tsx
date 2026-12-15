
import { useEffect, useState } from "react";
import {
  Users,
  UserRoundCog,
  Receipt,
  Wallet,
  AlertTriangle,
  Clock3,
  ArrowRight,
} from "lucide-react";

import AppLayout from "@/components/layout/AppLayout";
import { auth } from "@/services/firebase/config";

import {
  getUserProfile,
  getCompanyStats,
  getCompanyExpenses,
} from "@/services/firebase/firestore";

interface Expense {
  id: string;
  title: string;
  amount: number;
  category?: string;
  userName?: string;
  date?: string;
  status?: string;
  anomaly?: {
    status?: string;
    score?: number;
  };
}

function AdminDashboard() {
  const [stats, setStats] = useState({
    employees: 0,
    managers: 0,
    pendingExpenses: 0,
    pendingAdminApprovals: 0,
    totalReimbursements: 0,
    totalExpenses: 0,
    flaggedExpenses: 0,
  });

  const [recentExpenses, setRecentExpenses] = useState<Expense[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadDashboard() {
      try {
        const user = auth.currentUser;
        if (!user) return;

        const profile = await getUserProfile(user.uid);
        if (!profile?.companyId) return;

        const [companyStats, companyExpenses] = await Promise.all([
          getCompanyStats(profile.companyId),
          getCompanyExpenses(profile.companyId),
        ]);

        setStats(companyStats);

        const sortedExpenses = (companyExpenses as Expense[])
          .sort((a, b) => (b.date || "").localeCompare(a.date || ""));

        setRecentExpenses(sortedExpenses.slice(0, 6));
      } catch (error) {
        console.error("Error loading admin dashboard:", error);
      } finally {
        setLoading(false);
      }
    }

    loadDashboard();
  }, []);

  const statCards = [
    {
      title: "Employees",
      value: stats.employees,
      icon: Users,
      color: "text-blue-600",
      bg: "bg-blue-50",
    },
    {
      title: "Managers",
      value: stats.managers,
      icon: UserRoundCog,
      color: "text-purple-600",
      bg: "bg-purple-50",
    },
    {
      title: "Pending Expenses",
      value: stats.pendingExpenses,
      icon: Clock3,
      color: "text-amber-600",
      bg: "bg-amber-50",
    },
    {
      title: "Admin Approvals",
      value: stats.pendingAdminApprovals,
      icon: Receipt,
      color: "text-orange-600",
      bg: "bg-orange-50",
    },
    {
      title: "Approved Reimbursements",
      value: `₹${stats.totalReimbursements.toLocaleString("en-IN")}`,
      icon: Wallet,
      color: "text-green-600",
      bg: "bg-green-50",
    },
    {
      title: "Anomaly Alerts",
      value: stats.flaggedExpenses,
      icon: AlertTriangle,
      color: "text-red-600",
      bg: "bg-red-50",
    },
  ];

  return (
    <AppLayout>
      <div className="space-y-8 p-5 sm:p-8">
        <div>
          <p className="text-sm font-medium text-[#159b86]">
            COMPANY OVERVIEW
          </p>
          <h1 className="mt-2 text-3xl font-semibold text-gray-900">
            Admin Dashboard
          </h1>
          <p className="mt-2 text-gray-500">
            Monitor company expenses, approvals and team activity.
          </p>
        </div>

        {loading ? (
          <p className="py-12 text-center text-gray-500">
            Loading company information...
          </p>
        ) : (
          <>
            <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {statCards.map((card) => (
                <div
                  key={card.title}
                  className="rounded-2xl border bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:shadow-md"
                >
                  <div className="flex items-center justify-between">
                    <p className="text-sm text-gray-500">{card.title}</p>
                    <div className={`rounded-xl p-3 ${card.bg} ${card.color}`}>
                      <card.icon size={21} />
                    </div>
                  </div>
                  <p className="mt-5 text-3xl font-semibold text-gray-900">
                    {card.value}
                  </p>
                </div>
              ))}
            </div>

            <div className="rounded-2xl border bg-white p-6 shadow-sm">
              <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-xl font-semibold text-gray-900">
                    Recent Expense Activity
                  </h2>
                  <p className="mt-1 text-sm text-gray-500">
                    Latest expenses submitted in your company.
                  </p>
                </div>

                <button
                  onClick={() => window.location.href = "/expenses"}
                  className="text-sm font-semibold text-[#159b86] hover:underline"
                >
                  View all <ArrowRight className="ml-1 inline" size={15} />
                </button>
              </div>

              {recentExpenses.length === 0 ? (
                <p className="py-10 text-center text-sm text-gray-500">
                  No expenses have been submitted yet.
                </p>
              ) : (
                <div className="space-y-4">
                  {recentExpenses.map((expense) => (
                    <div
                      key={expense.id}
                      className="flex flex-col justify-between gap-3 border-b pb-4 last:border-0 last:pb-0 sm:flex-row sm:items-center"
                    >
                      <div>
                        <p className="font-semibold text-gray-900">
                          {expense.title}
                        </p>
                        <p className="mt-1 text-sm text-gray-500">
                          {expense.userName || "Employee"} · {expense.category || "Other"}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-3">
                        <span className="font-semibold">
                          ₹{Number(expense.amount).toLocaleString("en-IN")}
                        </span>

                        <span className={`rounded-full px-3 py-1 text-xs font-medium ${
                          expense.status === "approved"
                            ? "bg-green-100 text-green-700"
                            : expense.status === "rejected"
                            ? "bg-red-100 text-red-700"
                            : "bg-amber-100 text-amber-700"
                        }`}>
                          {expense.status || "Unknown"}
                        </span>

                        <span className={`rounded-full px-3 py-1 text-xs font-medium ${
                          expense.anomaly?.status === "flagged"
                            ? "bg-red-100 text-red-700"
                            : expense.anomaly?.status === "normal"
                            ? "bg-green-100 text-green-700"
                            : "bg-gray-100 text-gray-600"
                        }`}>
                          {expense.anomaly?.status === "flagged"
                            ? "Needs review"
                            : expense.anomaly?.status === "normal"
                            ? "Normal"
                            : "Not analysed"}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="grid gap-5 md:grid-cols-2">
              <button
                onClick={() => window.location.href = "/employees"}
                className="flex items-center justify-between rounded-2xl border bg-white p-6 text-left transition hover:border-[#159b86] hover:shadow-md"
              >
                <div>
                  <h3 className="font-semibold text-gray-900">
                    Employee Management
                  </h3>
                  <p className="mt-1 text-sm text-gray-500">
                    Manage employees and company groups.
                  </p>
                </div>
                <Users className="text-[#159b86]" />
              </button>

              <button
                onClick={() => window.location.href = "/approvals"}
                className="flex items-center justify-between rounded-2xl border bg-white p-6 text-left transition hover:border-[#159b86] hover:shadow-md"
              >
                <div>
                  <h3 className="font-semibold text-gray-900">
                    Pending Admin Approvals
                  </h3>
                  <p className="mt-1 text-sm text-gray-500">
                    Review expenses awaiting your decision.
                  </p>
                </div>
                <ArrowRight className="text-[#159b86]" />
              </button>
            </div>
          </>
        )}
      </div>
    </AppLayout>
  );
}

export default AdminDashboard;
