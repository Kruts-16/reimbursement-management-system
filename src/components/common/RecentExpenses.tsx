
import { useEffect, useState } from "react";
import { ArrowRight } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

import { auth } from "@/services/firebase/config";
import { getEmployeeExpenses } from "@/services/firebase/firestore";

interface Expense {
  id: string;
  title?: string;
  category?: string;
  amount?: number | string;
  date?: string;
  status?: string;
}

function RecentExpenses() {
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadExpenses() {
      try {
        const user = auth.currentUser;

        if (!user) return;

        const data = await getEmployeeExpenses(user.uid);

        const sortedExpenses = (data as Expense[]).sort(
          (a, b) =>
            new Date(b.date || 0).getTime() -
            new Date(a.date || 0).getTime()
        );

        setExpenses(sortedExpenses.slice(0, 4));
      } catch (error) {
        console.error("Error loading recent expenses:", error);
      } finally {
        setLoading(false);
      }
    }

    loadExpenses();
  }, []);

  function formatDate(date?: string) {
    if (!date) return "Date unavailable";

    const parsedDate = new Date(date);

    if (isNaN(parsedDate.getTime())) return "Date unavailable";

    return parsedDate.toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  }

  function getStatusVariant(status?: string) {
    const value = (status || "").toLowerCase();

    if (value === "approved") return "default";
    if (value === "rejected") return "destructive";

    return "secondary";
  }

  return (
    <Card className="h-full">
      <CardHeader className="flex flex-row items-center justify-between">
        <div>
          <CardTitle className="text-base">
            Recent Expenses
          </CardTitle>
          <p className="mt-1 text-sm text-gray-500">
            Your latest reimbursement requests
          </p>
        </div>

        <button className="flex items-center gap-1 text-sm font-medium text-gray-600 transition hover:text-gray-900">
          View all
          <ArrowRight className="h-4 w-4" />
        </button>
      </CardHeader>

      <CardContent>
        {loading ? (
          <p className="py-6 text-center text-sm text-gray-500">
            Loading expenses...
          </p>
        ) : expenses.length === 0 ? (
          <p className="py-6 text-center text-sm text-gray-500">
            You haven't submitted any expenses yet.
          </p>
        ) : (
          <div className="divide-y">
            {expenses.map((expense) => (
              <div
                key={expense.id}
                className="flex items-center justify-between py-4"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-gray-900">
                    {expense.title || "Untitled Expense"}
                  </p>

                  <p className="mt-1 text-xs text-gray-500">
                    {expense.category || "Other"} · {formatDate(expense.date)}
                  </p>
                </div>

                <div className="ml-4 flex flex-col items-end gap-2">
                  <p className="text-sm font-semibold text-gray-900">
                    ₹{Number(expense.amount || 0).toLocaleString("en-IN")}
                  </p>

                  <Badge variant={getStatusVariant(expense.status)}>
                    {expense.status || "Pending"}
                  </Badge>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export default RecentExpenses;