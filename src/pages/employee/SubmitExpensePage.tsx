
import { ArrowLeft } from "lucide-react";
import { useState, type FormEvent } from "react";
import { auth } from "@/services/firebase/config";
import { getUserProfile, addExpense } from "@/services/firebase/firestore";

import AppLayout from "@/components/layout/AppLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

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

  // Submit expense first, then run anomaly analysis separately.
  const handleSubmit = async (
    event: FormEvent<HTMLFormElement>
  ) => {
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

      // Step 1: Save expense in Firestore.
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

      // Step 2: Run anomaly analysis.
      // Failure here must never undo or block the saved expense.
      let analysisMessage = "";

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

        if (analysisResult.anomaly?.status === "flagged") {
          analysisMessage =
            "\nAI has flagged this expense for manager and admin review.";
        } else if (
          analysisResult.anomaly?.status === "insufficient_data"
        ) {
          analysisMessage =
            "\nAI analysis needs more historical expense data.";
        } else {
          analysisMessage = "\nAI analysis completed.";
        }

        console.log("Anomaly analysis:", analysisResult.anomaly);
      } catch (analysisError) {
        console.error("Anomaly analysis failed:", analysisError);

        analysisMessage =
          "\nExpense saved successfully, but AI analysis could not be completed.";
      }

      alert("Expense submitted successfully!" + analysisMessage);

      // Clear form after successful submission.
      setTitle("");
      setAmount("");
      setCategory("");
      setDate("");
      setDescription("");
      setReceiptFile(null);
      setOcrMessage("");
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

  return (
    <AppLayout>
      <div className="mx-auto max-w-3xl space-y-6 p-8">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" type="button">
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

        <Card>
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
                  <Label htmlFor="amount">Amount</Label>

                  <Input
                    id="amount"
                    type="number"
                    min="0"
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
                <label className="block text-sm font-medium">
                  Receipt / Bill
                </label>

                <input
                  type="file"
                  accept="image/*,.pdf"
                  disabled={scanning || submitting}
                  className="w-full rounded-lg border p-3 text-sm"
                  onChange={(event) => {
                    const file = event.target.files?.[0];

                    if (file) {
                      void handleReceiptUpload(file);
                    }
                  }}
                />

                {scanning && (
                  <p className="text-sm text-blue-600">
                    AI is scanning your receipt...
                  </p>
                )}

                {ocrMessage && (
                  <p className="text-sm text-gray-600">
                    {ocrMessage}
                  </p>
                )}

                {receiptFile && (
                  <p className="text-xs text-gray-500">
                    Selected: {receiptFile.name}
                  </p>
                )}
              </div>

              <div className="flex justify-end gap-3 border-t pt-6">
                <Button
                  type="button"
                  variant="outline"
                  disabled={submitting}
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
                  Cancel
                </Button>

                <Button
                  type="submit"
                  disabled={scanning || submitting}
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