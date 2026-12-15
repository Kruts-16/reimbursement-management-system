
import { useEffect, useState } from "react";
import {
  Check,
  X,
  ClipboardCheck,
  AlertTriangle,
  Clock3,
} from "lucide-react";

import AppLayout from "@/components/layout/AppLayout";
import { auth } from "@/services/firebase/config";

import {
  getUserProfile,
  getCompanyExpenses,
  getManagerExpenses,
  updateExpenseStatus,
} from "@/services/firebase/firestore";

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

import { Button } from "@/components/ui/button";

interface Expense {
  id: string;
  title: string;
  amount: number;
  category: string;
  date: string;
  description: string;
  status: string;
  userName?: string;
  approvalLevel?: number;
  totalApprovalLevels?: number;
  currentApproverRole?: string;
  assignedManagerId?: string;
  anomaly?: {
    status?: string;
    score?: number;
    reasons?: string[];
  };
}

function ApprovalsPage() {
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [role, setRole] = useState("");

  async function loadExpenses() {
    try {
      const user = auth.currentUser;

      if (!user) return;

      const profile = await getUserProfile(user.uid);

      if (!profile) return;

      setRole(profile.role);

      let data: any[];

      if (profile.role === "manager") {
        data = await getManagerExpenses(user.uid);
      } else if (profile.role === "admin") {
        data = await getCompanyExpenses(profile.companyId);
      } else {
        setExpenses([]);
        return;
      }

      const pendingExpenses = (data as Expense[]).filter((expense) => {
        if (expense.status !== "pending") return false;

        if (profile.role === "manager") {
          return (
            expense.currentApproverRole === "manager" &&
            expense.assignedManagerId === user.uid
          );
        }

        if (profile.role === "admin") {
          return expense.currentApproverRole === "admin";
        }

        return false;
      });

      setExpenses(pendingExpenses);
    } catch (error) {
      console.error("Error loading approvals:", error);
      setMessage("Could not load approval requests.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadExpenses();
  }, []);

  async function handleStatusUpdate(
    expenseId: string,
    status: string
  ) {
    try {
      setUpdatingId(expenseId);
      setMessage("");

      await updateExpenseStatus(expenseId, status);
      await loadExpenses();

      setMessage(
        status === "approved"
          ? "Expense approval updated successfully!"
          : "Expense rejected successfully."
      );
    } catch (error) {
      console.error("Error updating expense:", error);

      setMessage(
        error instanceof Error
          ? error.message
          : "Could not update expense."
      );
    } finally {
      setUpdatingId(null);
    }
  }

  const flaggedCount = expenses.filter(
    (expense) => expense.anomaly?.status === "flagged"
  ).length;

  return (
    <AppLayout>
      <div className="space-y-6 p-5 sm:p-8">
        <div>
          <p className="text-sm font-medium uppercase tracking-wider text-[#159b86]">
            {role === "admin" ? "Company review" : "Team review"}
          </p>

          <h1 className="mt-2 text-3xl font-semibold text-gray-900">
            {role === "admin" ? "Admin Approvals" : "Manager Approvals"}
          </h1>

          <p className="mt-2 text-gray-500">
            {role === "admin"
              ? "Review expenses approved by managers that require final approval."
              : "Review reimbursement requests submitted by employees in your assigned groups."}
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-2xl border bg-white p-5">
            <div className="flex items-center justify-between">
              <p className="text-sm text-gray-500">Pending approvals</p>
              <Clock3 className="text-amber-600" size={21} />
            </div>
            <p className="mt-3 text-3xl font-semibold">{expenses.length}</p>
          </div>

          <div className="rounded-2xl border bg-white p-5">
            <div className="flex items-center justify-between">
              <p className="text-sm text-gray-500">Flagged expenses</p>
              <AlertTriangle className="text-red-600" size={21} />
            </div>
            <p className="mt-3 text-3xl font-semibold">{flaggedCount}</p>
          </div>
        </div>

        {message && (
          <div className="rounded-lg border bg-gray-50 p-3 text-sm">
            {message}
          </div>
        )}

        <Card className="rounded-2xl">
          <CardHeader>
            <CardTitle>
              {role === "admin"
                ? "Awaiting Admin Decision"
                : "Requests Assigned to You"}
            </CardTitle>
          </CardHeader>

          <CardContent>
            {loading ? (
              <p className="py-8 text-center text-sm text-gray-500">
                Loading requests...
              </p>
            ) : expenses.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-center">
                <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-gray-100">
                  <ClipboardCheck className="h-6 w-6 text-gray-500" />
                </div>

                <h3 className="text-sm font-medium text-gray-900">
                  No pending requests
                </h3>

                <p className="mt-1 text-sm text-gray-500">
                  New requests awaiting your approval will appear here.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {expenses.map((expense) => (
                  <div
                    key={expense.id}
                    className="rounded-xl border p-5 transition hover:shadow-sm"
                  >
                    <div className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
                      <div className="space-y-2">
                        <div>
                          <h3 className="font-semibold text-gray-900">
                            {expense.title}
                          </h3>

                          <p className="text-sm text-gray-500">
                            Submitted by {expense.userName || "Unknown user"}
                          </p>
                        </div>

                        <div className="flex flex-wrap gap-3 text-sm text-gray-500">
                          <span>{expense.category}</span>
                          <span>{expense.date}</span>
                        </div>

                        {expense.description && (
                          <p className="text-sm text-gray-600">
                            {expense.description}
                          </p>
                        )}

                        <p className="text-sm font-medium text-blue-600">
                          {Number(expense.amount) > 5000
                            ? "Manager + Admin approval"
                            : "Manager approval only"}
                        </p>

                        <div>
                          <span
                            className={`inline-flex rounded-full px-3 py-1 text-xs font-medium ${
                              expense.anomaly?.status === "flagged"
                                ? "bg-red-100 text-red-700"
                                : expense.anomaly?.status === "normal"
                                ? "bg-green-100 text-green-700"
                                : "bg-gray-100 text-gray-600"
                            }`}
                          >
                            {expense.anomaly?.status === "flagged"
                              ? "Needs review"
                              : expense.anomaly?.status === "normal"
                              ? "AI: Normal"
                              : "AI: Not analysed"}
                          </span>
                        </div>

                        {expense.anomaly?.status === "flagged" &&
                          expense.anomaly.reasons &&
                          expense.anomaly.reasons.length > 0 && (
                            <div className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
                              <p className="mb-1 flex items-center gap-2 font-semibold">
                                <AlertTriangle size={15} />
                                Unusual spending detected
                              </p>
                              {expense.anomaly.reasons.map((reason, index) => (
                                <p key={index}>• {reason}</p>
                              ))}
                            </div>
                          )}
                      </div>

                      <div className="flex flex-col items-start gap-3 md:items-end">
                        <p className="text-xl font-semibold text-gray-900">
                          ₹{Number(expense.amount).toLocaleString("en-IN")}
                        </p>

                        <div className="flex gap-2">
                          <Button
                            variant="outline"
                            disabled={updatingId === expense.id}
                            onClick={() =>
                              handleStatusUpdate(expense.id, "rejected")
                            }
                          >
                            <X className="mr-2 h-4 w-4" />
                            Reject
                          </Button>

                          <Button
                            disabled={updatingId === expense.id}
                            onClick={() =>
                              handleStatusUpdate(expense.id, "approved")
                            }
                            className="bg-[#173b43] hover:bg-[#159b86]"
                          >
                            <Check className="mr-2 h-4 w-4" />
                            {updatingId === expense.id
                              ? "Updating..."
                              : "Approve"}
                          </Button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  );
}

export default ApprovalsPage;
