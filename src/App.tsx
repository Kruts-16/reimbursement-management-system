
import { useEffect, useState } from "react";
import { onAuthStateChanged, signOut } from "firebase/auth";

import { auth } from "@/services/firebase/config";
import { getUserProfile } from "@/services/firebase/firestore";

import LandingPage from "@/pages/shared/LandingPage";
import LoginPage from "@/pages/auth/LoginPage";
import RegisterCompanyPage from "@/pages/auth/RegisterCompanyPage";
import EmployeeSignupPage from "@/pages/auth/EmployeeSignupPage";
import ManagerSignupPage from "@/pages/auth/ManagerSignupPage";

import EmployeeDashboard from "@/pages/employee/EmployeeDashboard";
import SubmitExpensePage from "@/pages/employee/SubmitExpensePage";

import AdminDashboard from "@/pages/admin/AdminDashboard";
import EmployeesPage from "@/pages/admin/EmployeesPage";
import ExpensesPage from "@/pages/admin/ExpensesPage";
import ApprovalsPage from "@/pages/admin/ApprovalsPage";

import AppLayout from "@/components/layout/AppLayout";

function App() {
  const [loading, setLoading] = useState(true);
  const [role, setRole] = useState<string | null>(null);

  const path = window.location.pathname;

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (!user) {
        setRole(null);
        setLoading(false);
        return;
      }

      try {
        const profile = await getUserProfile(user.uid);
        setRole(profile?.role || null);
      } catch (error) {
        console.error("Error loading user profile:", error);
        setRole(null);
      } finally {
        setLoading(false);
      }
    });

    return () => unsubscribe();
  }, []);

  // Public authentication routes
  if (path === "/login") return <LoginPage />;
  if (path === "/register") return <RegisterCompanyPage />;
  if (path === "/manager-signup") return <ManagerSignupPage />;
  if (path === "/employee-signup") return <EmployeeSignupPage />;

  // Wait for Firebase authentication
  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f7f7f2]">
        <p className="text-sm text-gray-500">
          Preparing your Claimora workspace...
        </p>
      </div>
    );
  }

  // Public homepage after logout
  if (!auth.currentUser) {
    return <LandingPage />;
  }

  // Manager waiting for admin approval
  if (role === "pending_manager") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f7f7f2] p-6">
        <div className="w-full max-w-md rounded-3xl border border-gray-100 bg-white p-9 text-center shadow-xl">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#e7f5ee] text-3xl text-[#159b86]">
            ✓
          </div>

          <h1 className="mt-6 text-2xl font-semibold text-[#173b43]">
            Registration submitted!
          </h1>

          <p className="mt-3 leading-7 text-gray-500">
            Your manager account is awaiting admin approval. You can access
            your manager workspace once your request is approved.
          </p>

          <button
            onClick={async () => {
              try {
                await signOut(auth);
                window.location.replace("/");
              } catch (error) {
                console.error("Logout error:", error);
              }
            }}
            className="mt-7 rounded-full bg-[#173b43] px-7 py-3 text-sm font-semibold text-white"
          >
            Back to home
          </button>
        </div>
      </div>
    );
  }

  // Dashboard
  if (path === "/" || path === "/dashboard") {
    if (role === "admin") return <AdminDashboard />;
    if (role === "manager") return <ApprovalsPage />;
    return <EmployeeDashboard />;
  }

  // Admin employees
  if (path === "/employees" && role === "admin") {
    return <EmployeesPage />;
  }

  // Expenses
  if (path === "/expenses") {
    if (role === "admin") return <ExpensesPage />;
    if (role === "manager") return <ApprovalsPage />;
    return <SubmitExpensePage />;
  }

  // Approvals
  if (path === "/approvals" && (role === "admin" || role === "manager")) {
    return <ApprovalsPage />;
  }

  // Reports
  if (path === "/reports") {
    return (
      <AppLayout>
        <div className="p-8">
          <h1 className="text-3xl font-semibold text-gray-900">
            Reports
          </h1>
          <p className="mt-2 text-gray-500">
            Reimbursement reports will appear here.
          </p>
        </div>
      </AppLayout>
    );
  }

  // Fallback dashboard
  if (role === "admin") return <AdminDashboard />;
  if (role === "manager") return <ApprovalsPage />;

  return <EmployeeDashboard />;
}

export default App;
