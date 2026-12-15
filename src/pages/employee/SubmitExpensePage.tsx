
import { useState, type FormEvent } from "react";
import {
  ArrowLeft,
  CheckCircle2,
  Clock3,
  FileText,
  ScanLine,
  ShieldAlert,
  Sparkles,
} from "lucide-react";

import { auth } from "@/services/firebase/config";
import { getUserProfile, addExpense } from "@/services/firebase/firestore";

import AppLayout from "@/components/layout/AppLayout";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type SubmissionResult = {
  expenseId: string;
  amount: number;
  anomalyStatus: string;
  analysisMessage: string;
  notificationsCreated: number;
};

function SubmitExpensePage() {
  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState("");
  const [date, setDate] = useState("");
  const [description, setDescription] = useState("");

  const [receiptFile, setReceiptFile] = useState<File | null>(null);
  const [scanning, setScanning] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [ocrMessage, setOcrMessage] = useState("");
  const [submission, setSubmission] = useState<SubmissionResult | null>(null);

  const readFileAsDataURL = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();

      reader.onload = () => {
        if (typeof reader.result === "string") {
          resolve(reader.result);
        } else {
          reject(new Error("Unable to read receipt file."));
        }
      };

      reader.onerror = () => reject(new Error("Could not read receipt file."));
      reader.readAsDataURL(file);
    });
  };

  const mapCategory = (value: string): string => {
    const text = value.toLowerCase();

    if (
      text.includes("travel") ||
      text.includes("airline") ||
      text.includes("transport") ||
      text.includes("taxi")
    ) return "Travel";

    if (
      text.includes("meal") ||
      text.includes("restaurant") ||
      text.includes("food") ||
      text.includes("coffee")
    ) return "Meals";

    if (
      text.includes("hotel") ||
      text.includes("lodging") ||
      text.includes("accommodation")
    ) return "Accommodation";

    if (
      text.includes("office") ||
      text.includes("stationery") ||
      text.includes("supplies")
    ) return "Office";

    if (
      text.includes("software") ||
      text.includes("subscription")
    ) return "Software";

    return "Other";
  };

  const handleReceiptUpload = async (file: File) => {
    setReceiptFile(file);
    setScanning(true);
    setOcrMessage("Scanning your receipt with AI...");

    try {
      if (file.size === 0 || file.size > 20 * 1024 * 1024) {
        throw new Error("Please select a valid file smaller than 20 MB.");
      }

      const fileData = await readFileAsDataURL(file);

      const response = await fetch("/api/scan-receipt", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          file_data: fileData,
          file_name: file.name,
        }),
      });

      const responseText = await response.text();
      let result;

      try {
        result = JSON.parse(responseText);
      } catch {
        throw new Error(
          `API returned an invalid response. Status: ${response.status}.`
        );
      }

      if (!response.ok) {
        throw new Error(result.error || "Receipt scanning failed.");
      }

      const data = result.data;

      const vendorName =
        data.vendor?.name ||
        data.vendor?.raw_name ||
        data.vendor_name ||
        "";

      const total = data.total ?? data.total_amount;

      const expenseDate =
        data.date ||
        data.transaction_date ||
        data.created_date ||
        "";

      const detectedCategory =
        data.category ||
        data.vendor?.category ||
        "";

      if (vendorName) setTitle(vendorName);

      if (total !== undefined && total !== null) {
        setAmount(String(total));
      }

      if (expenseDate) {
        const dateValue = String(expenseDate).slice(0, 10);

        if (/^\d{4}-\d{2}-\d{2}$/.test(dateValue)) {
          setDate(dateValue);
        }
      }

      if (detectedCategory) {
        setCategory(mapCategory(String(detectedCategory)));
      }

      setOcrMessage(
        "Receipt scanned successfully! Please verify the extracted details."
      );
    } catch (error) {
      console.error("Veryfi scanning error:", error);

      setOcrMessage(
        error instanceof Error
          ? error.message
          : "Unable to scan receipt. Please try again."
      );
    } finally {
      setScanning(false);
    }
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (submitting) return;

    setSubmitting(true);

    try {
      const user = auth.currentUser;

      if (!user) {
        throw new Error("User is not logged in.");
      }

      const profile = await getUserProfile(user.uid);

      if (!profile) {
        throw new Error("User profile not found.");
      }

      if (!profile.groupId) {
        throw new Error(
          "You are not assigned to an employee group. Please contact your admin."
        );
      }

      // Save the expense first.
      const expenseId = await addExpense({
        title,
        amount: Number(amount),
        category,
        date,
        description,
        companyId: profile.companyId,
        userId: user.uid,
        userName: profile.name,
        groupId: profile.groupId,
      });

      console.log("Expense saved to Firestore:", expenseId);

      // Run anomaly analysis separately.
      let anomalyStatus = "unavailable";
      let analysisMessage =
        "Your expense was saved, but AI analysis could not be completed.";
      let notificationsCreated = 0;

      try {
        const idToken = await user.getIdToken();

        const analysisResponse = await fetch("/api/analyze-expense", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${idToken}`,
          },
          body: JSON.stringify({ expenseId }),
        });

        const analysisResult = await analysisResponse.json();

        if (!analysisResponse.ok) {
          throw new Error(
            analysisResult.error || "Anomaly analysis failed."
          );
        }

        anomalyStatus = analysisResult.anomaly?.status || "unavailable";
        notificationsCreated =
          analysisResult.notificationsCreated || 0;

        if (anomalyStatus === "flagged") {
          analysisMessage =
            "Unusual spending patterns were detected. Your expense has been submitted for human review.";
        } else if (anomalyStatus === "insufficient_data") {
          analysisMessage =
            "Your expense was saved. More historical data is needed for reliable anomaly analysis.";
        } else if (anomalyStatus === "normal") {
          analysisMessage =
            "Your expense was saved and AI analysis was completed.";
        }

        console.log("Anomaly analysis:", analysisResult);
      } catch (analysisError) {
        console.error("Anomaly analysis failed:", analysisError);
      }

      // Show the confirmation screen.
      setSubmission({
        expenseId,
        amount: Number(amount),
        anomalyStatus,
        analysisMessage,
        notificationsCreated,
      });
    } catch (error) {
      console.error("Error saving expense:", error);

      alert(
        error instanceof Error
          ? error.message
          : "Unable to submit expense."
      );
    } finally {
      setSubmitting(false);
    }
  };

  // SUCCESS CONFIRMATION SCREEN
  if (submission) {
    return (
      <AppLayout>
        <div className="flex min-h-[75vh] items-center justify-center p-5">
          <Card className="w-full max-w-xl overflow-hidden rounded-3xl border-0 shadow-xl">
            <div className="bg-[#173b43] px-8 py-10 text-center text-white">
              <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-white/15">
                <CheckCircle2 size={43} className="text-[#a8e5c6]" />
              </div>

              <p className="mt-5 text-xs font-semibold uppercase tracking-[0.2em] text-[#a8e5c6]">
                Submission complete
              </p>

              <h1 className="mt-3 text-3xl font-semibold">
                Expense submitted!
              </h1>

              <p className="mt-3 text-sm text-white/70">
                Your reimbursement request has been recorded successfully.
              </p>
            </div>

            <CardContent className="space-y-6 p-7 sm:p-9">
              <div className="rounded-2xl border bg-slate-50 p-5">
                <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
                  Expense reference
                </p>
                <p className="mt-2 break-all font-mono text-sm font-semibold text-[#173b43]">
                  {submission.expenseId}
                </p>

                <div className="mt-5 flex items-center justify-between border-t pt-4">
                  <span className="text-sm text-slate-500">
                    Submitted amount
                  </span>
                  <span className="text-2xl font-bold text-[#173b43]">
                    ₹{submission.amount.toLocaleString("en-IN")}
                  </span>
                </div>
              </div>

              <div className="flex items-start gap-3 rounded-2xl bg-[#eef7f1] p-4">
                <Clock3 className="mt-0.5 shrink-0 text-[#168a78]" size={21} />
                <div>
                  <p className="font-semibold text-[#173b43]">
                    Approval workflow
                  </p>
                  <p className="mt-1 text-sm leading-6 text-slate-600">
                    Your request is pending review. You can track its progress
                    from your employee dashboard.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 rounded-2xl border p-4">
                {submission.anomalyStatus === "flagged" ? (
                  <ShieldAlert className="mt-0.5 shrink-0 text-amber-600" size={21}/>
                ) : (
                  <Sparkles className="mt-0.5 shrink-0 text-[#168a78]" size={21}/>
                )}

                <div>
                  <p className="font-semibold text-[#173b43]">
                    AI expense analysis
                  </p>
                  <p className="mt-1 text-sm leading-6 text-slate-600">
                    {submission.analysisMessage}
                  </p>
                  {submission.anomalyStatus === "flagged" && (
                    <p className="mt-2 text-xs font-medium text-amber-700">
                      Notifications created: {submission.notificationsCreated}
                    </p>
                  )}
                </div>
              </div>

              <Button
                className="h-12 w-full rounded-xl bg-[#173b43] hover:bg-[#159b86]"
                onClick={() => {
                  window.location.href = "/dashboard";
                }}
              >
                Go to my dashboard
              </Button>

              <button
                type="button"
                onClick={() => {
                  setSubmission(null);
                  setTitle("");
                  setAmount("");
                  setCategory("");
                  setDate("");
                  setDescription("");
                  setReceiptFile(null);
                  setOcrMessage("");
                }}
                className="w-full text-sm font-medium text-slate-500 transition hover:text-[#159b86]"
              >
                Submit another expense
              </button>
            </CardContent>
          </Card>
        </div>
      </AppLayout>
    );
  }

  // EXPENSE FORM
  return (
    <AppLayout>
      <div className="mx-auto max-w-3xl space-y-6 p-5 sm:p-8">
        <div className="flex items-center gap-4">
          <Button
            variant="ghost"
            size="icon"
            type="button"
            onClick={() => {
              window.location.href = "/dashboard";
            }}
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>

          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-gray-900">
              Submit Expense
            </h1>
            <p className="mt-1 text-sm text-gray-500">
              Submit a reimbursement request for an expense.
            </p>
          </div>
        </div>

        <Card className="rounded-2xl">
          <CardHeader>
            <CardTitle>Expense Details</CardTitle>
          </CardHeader>

          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="title">Expense Title</Label>
                <Input
                  id="title"
                  placeholder="e.g. Client Lunch"
                  value={title}
                  onChange={(event) => setTitle(event.target.value)}
                  required
                />
              </div>

              <div className="grid gap-5 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="amount">Amount (₹)</Label>
                  <Input
                    id="amount"
                    type="number"
                    min="0.01"
                    step="0.01"
                    placeholder="e.g. 1850"
                    value={amount}
                    onChange={(event) => setAmount(event.target.value)}
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="date">Expense Date</Label>
                  <Input
                    id="date"
                    type="date"
                    value={date}
                    onChange={(event) => setDate(event.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="category">Category</Label>
                <select
                  id="category"
                  value={category}
                  onChange={(event) => setCategory(event.target.value)}
                  required
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
                >
                  <option value="">Select a category</option>
                  <option value="Travel">Travel</option>
                  <option value="Meals">Meals</option>
                  <option value="Accommodation">Accommodation</option>
                  <option value="Office">Office Supplies</option>
                  <option value="Software">Software</option>
                  <option value="Other">Other</option>
                </select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="description">Description</Label>
                <textarea
                  id="description"
                  placeholder="Add some details about this expense..."
                  value={description}
                  onChange={(event) => setDescription(event.target.value)}
                  rows={4}
                  className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm outline-none placeholder:text-muted-foreground focus:ring-2 focus:ring-ring"
                />
              </div>

              <div className="space-y-3">
                <Label htmlFor="receipt">Receipt / Bill</Label>

                <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-5">
                  <div className="flex items-center gap-3">
                    <ScanLine className="text-[#159b86]" size={25}/>
                    <div>
                      <p className="text-sm font-semibold">AI receipt scanning</p>
                      <p className="text-xs text-slate-500">
                        Upload an image or PDF to extract expense details.
                      </p>
                    </div>
                  </div>

                  <input
                    id="receipt"
                    type="file"
                    accept="image/*,.pdf"
                    disabled={scanning || submitting}
                    className="mt-4 w-full rounded-lg border bg-white p-3 text-sm"
                    onChange={(event) => {
                      const file = event.target.files?.[0];
                      if (file) {
                        void handleReceiptUpload(file);
                      }
                    }}
                  />
                </div>

                {scanning && (
                  <p className="text-sm text-blue-600">
                    AI is scanning your receipt...
                  </p>
                )}

                {ocrMessage && (
                  <p className="text-sm text-gray-600">{ocrMessage}</p>
                )}

                {receiptFile && (
                  <p className="flex items-center gap-2 text-xs text-gray-500">
                    <FileText size={15}/>
                    Selected: {receiptFile.name}
                  </p>
                )}
              </div>

              <div className="flex justify-end gap-3 border-t pt-6">
                <Button
                  type="button"
                  variant="outline"
                  disabled={submitting || scanning}
                  onClick={() => {
                    setTitle("");
                    setAmount("");
                    setCategory("");
                    setDate("");
                    setDescription("");
                    setReceiptFile(null);
                    setOcrMessage("");
                  }}
                >
                  Clear
                </Button>

                <Button
                  type="submit"
                  disabled={scanning || submitting}
                  className="bg-[#173b43] hover:bg-[#159b86]"
                >
                  {submitting ? "Submitting..." : "Submit Expense"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  );
}

export default SubmitExpensePage;
