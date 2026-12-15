
import { useEffect, useState } from "react";
import {
  Clock3,
  IndianRupee,
  Receipt,
  CheckCircle2,
} from "lucide-react";

import AppLayout from "@/components/layout/AppLayout";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

import RecentExpenses from "@/components/common/RecentExpenses";
import QuickActions from "@/components/common/QuickActions";
import { auth } from "@/services/firebase/config";
import { getEmployeeExpenses } from "@/services/firebase/firestore";

interface Expense {
  id: string;
  amount?: number | string;
  status?: string;
}

function EmployeeDashboard() {
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadExpenses() {
      try {
        const user = auth.currentUser;

        if (!user) return;

        const data = await getEmployeeExpenses(user.uid);
        setExpenses(data as Expense[]);
      } catch (error) {
        console.error("Error loading employee expenses:", error);
      } finally {
        setLoading(false);
      }
    }

    loadExpenses();
  }, []);

  const totalAmount = expenses.reduce(
    (sum, expense) => sum + Number(expense.amount || 0),
    0
  );

  const pendingExpenses = expenses.filter((expense) =>
    (expense.status || "").toLowerCase().includes("pending")
  );

  const approvedExpenses = expenses.filter(
    (expense) => (expense.status || "").toLowerCase() === "approved"
  );

  const rejectedExpenses = expenses.filter(
    (expense) => (expense.status || "").toLowerCase() === "rejected"
  );

  function calculateAmount(items: Expense[]) {
    return items.reduce(
      (sum, expense) => sum + Number(expense.amount || 0),
      0
    );
  }

  function formatAmount(amount: number) {
    return `₹${amount.toLocaleString("en-IN")}`;
  }

  return (
    <AppLayout>
      <div className="space-y-8 p-8">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-gray-900">
            Overview
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            Here's what's happening with your expenses.
          </p>
        </div>

        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-gray-500">
                Total Expenses
              </CardTitle>
              <div className="rounded-lg bg-gray-100 p-2">
                <IndianRupee className="h-4 w-4 text-gray-600" />
              </div>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-semibold text-gray-900">
                {loading ? "Loading..." : formatAmount(totalAmount)}
              </p>
              <p className="mt-1 text-xs text-gray-500">
                {expenses.length} expense requests submitted
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-gray-500">
                Pending
              </CardTitle>
              <div className="rounded-lg bg-gray-100 p-2">
                <Clock3 className="h-4 w-4 text-gray-600" />
              </div>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-semibold text-gray-900">
                {loading ? "Loading..." : formatAmount(calculateAmount(pendingExpenses))}
              </p>
              <p className="mt-1 text-xs text-gray-500">
                {pendingExpenses.length} expenses awaiting approval
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-gray-500">
                Approved
              </CardTitle>
              <div className="rounded-lg bg-gray-100 p-2">
                <CheckCircle2 className="h-4 w-4 text-gray-600" />
              </div>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-semibold text-gray-900">
                {loading ? "Loading..." : formatAmount(calculateAmount(approvedExpenses))}
              </p>
              <p className="mt-1 text-xs text-gray-500">
                {approvedExpenses.length} expenses approved
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-gray-500">
                Rejected
              </CardTitle>
              <div className="rounded-lg bg-gray-100 p-2">
                <Receipt className="h-4 w-4 text-gray-600" />
              </div>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-semibold text-gray-900">
                {loading ? "Loading..." : formatAmount(calculateAmount(rejectedExpenses))}
              </p>
              <p className="mt-1 text-xs text-gray-500">
                {rejectedExpenses.length} expenses rejected
              </p>
            </CardContent>
          </Card>
        </div>

        <div className="grid gap-5 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <RecentExpenses />
          </div>
          <QuickActions />
        </div>
      </div>
    </AppLayout>
  );
}

export default EmployeeDashboard;