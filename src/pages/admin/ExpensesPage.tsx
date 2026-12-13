
import { useEffect, useState } from "react";

import AppLayout from "@/components/layout/AppLayout";
import { auth } from "@/services/firebase/config";

import {
  getCompanyExpenses,
  getUserProfile,
} from "@/services/firebase/firestore";

import { detectCompanyAnomalies } from "@/lib/isolationForest";

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

interface Expense {
  id: string;
  title: string;
  amount: number;
  category: string;
  date: string;
  description: string;
  status: string;
  userId?: string;
  userName?: string;
}

function ExpensesPage() {
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadExpenses() {
      try {
        const user = auth.currentUser;

        if (!user) return;

        const profile = await getUserProfile(user.uid);

        if (!profile) return;

        const data = await getCompanyExpenses(profile.companyId);

        const records = data as Expense[];

        const anomalyResults = detectCompanyAnomalies(records);

        const updatedExpenses = records.map((expense, index) => ({
          ...expense,
          anomaly: anomalyResults[index],
        }));

        setExpenses(updatedExpenses);
      } catch (error) {
        console.error("Error loading expenses:", error);
      } finally {
        setLoading(false);
      }
    }

    loadExpenses();
  }, []);

  return (
    <AppLayout>
      <div className="space-y-6 p-8">
        <div>
          <h1 className="text-3xl font-semibold text-gray-900">
            Expenses
          </h1>
          <p className="mt-2 text-gray-500">
            View reimbursement requests and AI-based spending analysis.
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Expense Requests & Anomaly Detection</CardTitle>
          </CardHeader>

          <CardContent>
            {loading ? (
              <p className="py-8 text-center text-sm text-gray-500">
                Loading expenses...
              </p>
            ) : expenses.length === 0 ? (
              <div className="py-10 text-center">
                <p className="font-medium text-gray-900">
                  No expenses yet
                </p>
                <p className="mt-1 text-sm text-gray-500">
                  Submitted expenses will appear here.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b text-left">
                      <th className="px-4 py-3">Expense</th>
                      <th className="px-4 py-3">Employee</th>
                      <th className="px-4 py-3">Category</th>
                      <th className="px-4 py-3">Amount</th>
                      <th className="px-4 py-3">Date</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3">AI Analysis</th>
                    </tr>
                  </thead>

                  <tbody>
                    {expenses.map((expense) => {
                      const anomaly = (expense as any).anomaly;

                      return (
                        <tr key={expense.id} className="border-b">
                          <td className="px-4 py-4">
                            <p className="font-medium">
                              {expense.title}
                            </p>
                            <p className="mt-1 text-xs text-gray-500">
                              {expense.description}
                            </p>
                          </td>

                          <td className="px-4 py-4">
                            {expense.userName || "Unknown"}
                          </td>

                          <td className="px-4 py-4">
                            {expense.category}
                          </td>

                          <td className="px-4 py-4 font-medium">
                            ₹{expense.amount}
                          </td>

                          <td className="px-4 py-4">
                            {expense.date}
                          </td>

                          <td className="px-4 py-4">
                            <span className={`rounded-full px-3 py-1 text-xs ${
                              expense.status === "approved"
                                ? "bg-green-100 text-green-700"
                                : expense.status === "rejected"
                                ? "bg-red-100 text-red-700"
                                : "bg-yellow-100 text-yellow-700"
                            }`}>
                              {expense.status}
                            </span>
                          </td>

                          <td className="px-4 py-4">
                            {anomaly?.status === "flagged" ? (
                              <div className="space-y-1">
                                <span className="rounded-full bg-red-100 px-3 py-1 text-xs font-medium text-red-700">
                                  Anomaly detected
                                </span>
                                <p className="text-xs text-gray-600">
                                  Score: {anomaly.score}
                                </p>
                                {anomaly.reasons.map((reason: string, index: number) => (
                                  <p key={index} className="text-xs text-gray-500">
                                    • {reason}
                                  </p>
                                ))}
                              </div>
                            ) : anomaly?.status === "normal" ? (
                              <span className="rounded-full bg-green-100 px-3 py-1 text-xs font-medium text-green-700">
                                Normal
                              </span>
                            ) : (
                              <span className="rounded-full bg-gray-100 px-3 py-1 text-xs text-gray-600">
                                Insufficient data
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  );
}

export default ExpensesPage;
