
import { useState } from "react";
import { createUserWithEmailAndPassword } from "firebase/auth";
import { auth } from "@/services/firebase/config";

import {
  createUserProfile,
  createJoinRequest,
  getCompanyBySignupCode,
} from "@/services/firebase/firestore";

export default function EmployeeSignupPage() {
  const [stage, setStage] = useState<"request" | "signup">("request");

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [companyCode, setCompanyCode] = useState("");

  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function handleRequest(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError("");
    setMessage("");

    try {
      await createJoinRequest({ name, email, phone });

      setMessage(
        "Your access request has been submitted. The company admin will contact you with an invitation."
      );
    } catch (err) {
      console.error("Request error:", err);
      setError(
        err instanceof Error ? err.message : "Could not submit request."
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleSignup(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError("");
    setMessage("");

    try {
      // Validate the company code before creating an Auth account.
      const company = await getCompanyBySignupCode(companyCode);

      if (!company) {
        throw new Error("Invalid company signup code.");
      }

      const credential = await createUserWithEmailAndPassword(
        auth,
        email.trim(),
        password
      );

      await createUserProfile(credential.user.uid, {
        name: name.trim(),
        email: email.trim().toLowerCase(),
        role: "employee",
        companyId: company.id,
      });

      window.location.replace("/dashboard");
    } catch (err: any) {
      console.error("Employee signup error:", err);

      if (err.code === "auth/email-already-in-use") {
        setError("This email is already registered. Please log in.");
      } else if (err.code === "auth/weak-password") {
        setError("Password should be at least 6 characters.");
      } else if (err.code === "auth/invalid-email") {
        setError("Please enter a valid email address.");
      } else {
        setError(
          err instanceof Error ? err.message : "Signup failed. Please try again."
        );
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-50 p-4">
      <div className="w-full max-w-md space-y-5 rounded-2xl border bg-white p-8 shadow-sm">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">
            Join Claimora
          </h1>
          <p className="mt-2 text-sm text-gray-500">
            {stage === "request"
              ? "Request access to your company's workspace."
              : "Complete your employee account registration."}
          </p>
        </div>

        <div className="flex rounded-lg bg-gray-100 p-1">
          <button
            type="button"
            onClick={() => {
              setStage("request");
              setError("");
              setMessage("");
            }}
            className={`flex-1 rounded-md py-2 text-sm font-medium ${
              stage === "request"
                ? "bg-white shadow-sm"
                : "text-gray-500"
            }`}
          >
            Request Access
          </button>

          <button
            type="button"
            onClick={() => {
              setStage("signup");
              setError("");
              setMessage("");
            }}
            className={`flex-1 rounded-md py-2 text-sm font-medium ${
              stage === "signup"
                ? "bg-white shadow-sm"
                : "text-gray-500"
            }`}
          >
            Complete Signup
          </button>
        </div>

        {stage === "request" ? (
          <form onSubmit={handleRequest} className="space-y-4">
            <div className="space-y-1">
              <label className="text-sm font-medium">Full name</label>
              <input
                className="w-full rounded-lg border p-3"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>

            <div className="space-y-1">
              <label className="text-sm font-medium">Email</label>
              <input
                className="w-full rounded-lg border p-3"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <div className="space-y-1">
              <label className="text-sm font-medium">Phone number</label>
              <input
                className="w-full rounded-lg border p-3"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="Enter phone number with country code"
                required
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-lg bg-black p-3 font-medium text-white disabled:opacity-50"
            >
              {loading ? "Submitting..." : "Request Access"}
            </button>
          </form>
        ) : (
          <form onSubmit={handleSignup} className="space-y-4">
            <div className="space-y-1">
              <label className="text-sm font-medium">Full name</label>
              <input
                className="w-full rounded-lg border p-3"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>

            <div className="space-y-1">
              <label className="text-sm font-medium">Email</label>
              <input
                className="w-full rounded-lg border p-3"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <div className="space-y-1">
              <label className="text-sm font-medium">Password</label>
              <input
                className="w-full rounded-lg border p-3"
                type="password"
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>

            <div className="space-y-1">
              <label className="text-sm font-medium">Company signup code</label>
              <input
                className="w-full rounded-lg border p-3 uppercase"
                value={companyCode}
                onChange={(e) => setCompanyCode(e.target.value.toUpperCase())}
                placeholder="CLM-XXXXXX"
                required
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-lg bg-black p-3 font-medium text-white disabled:opacity-50"
            >
              {loading ? "Creating account..." : "Create Employee Account"}
            </button>
          </form>
        )}

        {message && (
          <p className="rounded-lg bg-green-50 p-3 text-sm text-green-700">
            {message}
          </p>
        )}

        {error && (
          <p className="rounded-lg bg-red-50 p-3 text-sm text-red-600">
            {error}
          </p>
        )}

        <p className="text-center text-sm text-gray-500">
          Already registered?{" "}
          <a className="font-medium text-black underline" href="/login">
            Log in
          </a>
        </p>
      </div>
    </div>
  );
}
