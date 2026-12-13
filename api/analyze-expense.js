
import { adminDb, adminAuth } from "./lib/firebaseAdmin.js";
import { analyzeExpense } from "./lib/isolationForest.js";
import {
  FieldValue,
  Timestamp,
} from "firebase-admin/firestore";

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed." });
  }

  try {
    // Verify Firebase login token.
    const authHeader = req.headers.authorization || "";
    const token = authHeader.startsWith("Bearer ")
      ? authHeader.slice(7)
      : null;

    if (!token) {
      return res.status(401).json({ error: "Authentication required." });
    }

    const decodedToken = await adminAuth.verifyIdToken(token);
    const userId = decodedToken.uid;

    const { expenseId } = req.body || {};

    if (!expenseId || typeof expenseId !== "string") {
      return res.status(400).json({ error: "Expense ID is required." });
    }

    // Fetch the newly submitted expense.
    const expenseRef = adminDb.collection("expenses").doc(expenseId);
    const expenseSnap = await expenseRef.get();

    if (!expenseSnap.exists) {
      return res.status(404).json({ error: "Expense not found." });
    }

    const candidate = {
      id: expenseSnap.id,
      ...expenseSnap.data(),
    };

    // Employees can only analyse their own expenses.
    if (candidate.userId !== userId) {
      return res.status(403).json({ error: "Not authorized for this expense." });
    }

    const companyId = candidate.companyId;

    if (!companyId || !candidate.assignedManagerId) {
      return res.status(400).json({
        error: "Expense is missing company or manager information.",
      });
    }

    // Fetch historical company expenses.
    const historySnap = await adminDb
      .collection("expenses")
      .where("companyId", "==", companyId)
      .get();

    const history = historySnap.docs
      .filter((doc) => doc.id !== expenseId)
      .map((doc) => ({
        id: doc.id,
        ...doc.data(),
      }));

    // Run company-wide and employee-specific analysis.
    const result = analyzeExpense(candidate, history);

    // Save analysis without changing approval fields.
    await expenseRef.update({
      anomaly: {
        ...result,
        analyzedAt: FieldValue.serverTimestamp(),
      },
    });

    // Notify manager and admin only when flagged.
    if (result.status === "flagged") {
      const recipients = new Set([candidate.assignedManagerId]);

      // Find company administrators.
      const adminsSnap = await adminDb
        .collection("users")
        .where("companyId", "==", companyId)
        .where("role", "==", "admin")
        .get();

      adminsSnap.docs.forEach((adminDoc) => {
        recipients.add(adminDoc.id);
      });

      const batch = adminDb.batch();

      recipients.forEach((recipientId) => {
        // Deterministic ID prevents duplicate alerts for this expense.
        const notificationId = `${expenseId}_${recipientId}`;
        const notificationRef = adminDb
          .collection("notifications")
          .doc(notificationId);

        batch.set(
          notificationRef,
          {
            recipientId,
            companyId,
            expenseId,
            type: "expense_anomaly",
            title: "Unusual expense detected",
            message: `${candidate.userName || "An employee"} submitted an expense that needs review.`,
            anomalyScore: result.score,
            reasons: result.reasons,
            read: false,
            createdAt: Timestamp.now(),
          },
          { merge: true }
        );
      });

      await batch.commit();
    }

    return res.status(200).json({
      success: true,
      anomaly: result,
    });
  } catch (error) {
    console.error("Expense analysis error:", error);

    return res.status(500).json({
      error: "Unable to analyse this expense.",
    });
  }
}
