
import { useState } from "react";
import { deleteUser } from "firebase/auth";
import { Building2 } from "lucide-react";

import { registerUser } from "@/services/firebase/auth";
import {
  createCompany,
  createUserProfile,
} from "@/services/firebase/firestore";

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";

function RegisterCompanyPage() {
  const [companyName, setCompanyName] = useState("");
  const [adminName, setAdminName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleRegister = async (
    event: React.FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();
    setError("");
    setLoading(true);

    let createdUser: Awaited<ReturnType<typeof registerUser>> | null = null;
    let companyCreated = false;

    try {
      createdUser = await registerUser(email.trim(), password);

      const companyId = createdUser.uid;

      await createCompany(companyId, {
        name: companyName.trim(),
        createdBy: createdUser.uid,
      });

      companyCreated = true;

      await createUserProfile(createdUser.uid, {
        name: adminName.trim(),
        email: email.trim(),
        role: "admin",
        companyId,
      });

      window.location.replace("/dashboard");
    } catch (err: any) {
      console.error("Registration error:", err);

      // Clean up only the account created during this attempt.
      if (createdUser) {
        if (companyCreated) {
          try {
            const { deleteDoc, doc } = await import("firebase/firestore");
            const { db } = await import("@/services/firebase/config");

            await deleteDoc(doc(db, "companies", createdUser.uid));
          } catch (cleanupError) {
            console.error("Company cleanup error:", cleanupError);
          }
        }

        try {
          await deleteUser(createdUser);
        } catch (cleanupError) {
          console.error("Account cleanup error:", cleanupError);
        }
      }

      if (err.code === "auth/email-already-in-use") {
        setError(
          "This email is already registered. Please log in or use a different email address."
        );
      } else if (err.code === "auth/weak-password") {
        setError("Password should be at least 6 characters.");
      } else if (err.code === "auth/invalid-email") {
        setError("Please enter a valid email address.");
      } else {
        setError(err.message || "Registration failed. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-50 px-4">
      <Card className="w-full max-w-md">
        <CardHeader className="space-y-4 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-gray-900 text-white">
            <Building2 className="h-6 w-6" />
          </div>

          <div>
            <CardTitle className="text-2xl">Create your company</CardTitle>
            <p className="mt-2 text-sm text-gray-500">
              Set up your Claimora workspace.
            </p>
          </div>
        </CardHeader>

        <CardContent>
          <form onSubmit={handleRegister} className="space-y-5">
            <div className="space-y-2">
              <Label htmlFor="companyName">Company Name</Label>
              <Input
                id="companyName"
                placeholder="Acme Technologies"
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="adminName">Your Name</Label>
              <Input
                id="adminName"
                placeholder="John Doe"
                value={adminName}
                onChange={(e) => setAdminName(e.target.value)}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                placeholder="you@company.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                placeholder="At least 6 characters"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={6}
              />
            </div>

            {error && (
              <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-600">
                {error}
              </div>
            )}

            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? "Creating company..." : "Create Company"}
            </Button>

            <p className="text-center text-sm text-gray-500">
              Already have an account?{" "}
              <a href="/login" className="font-medium text-gray-900 underline">
                Log in
              </a>
            </p>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}

export default RegisterCompanyPage;
