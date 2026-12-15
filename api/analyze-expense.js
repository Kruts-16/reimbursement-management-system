
import { adminDb, adminAuth } from "./lib/firebaseAdmin.js";
import { analyzeExpense } from "./lib/isolationForest.js";
import {
  FieldValue,
  Timestamp,
} from "firebase-admin/firestore";

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({
      error: "Method not allowed.",
    });
  }

  try {
    // 1. Verify Firebase authentication.
    const authHeader = req.headers.authorization || "";
    const token = authHeader.startsWith("Bearer ")
      ? authHeader.slice(7)
      : null;

    if (!token) {
      return res.status(401).json({
        error: "Authentication required.",
      });
    }

    const decodedToken = await adminAuth.verifyIdToken(token);
    const userId = decodedToken.uid;

    // 2. Validate expense ID.
    const { expenseId } = req.body || {};

    if (!expenseId || typeof expenseId !== "string") {
      return res.status(400).json({
        error: "Expense ID is required.",
      });
    }

    // 3. Fetch submitted expense.
    const expenseRef = adminDb.collection("expenses").doc(expenseId);
    const expenseSnap = await expenseRef.get();

    if (!expenseSnap.exists) {
      return res.status(404).json({
        error: "Expense not found.",
      });
    }

    const candidate = {
      id: expenseSnap.id,
      ...expenseSnap.data(),
    };

    // 4. Allow employees to analyse only their own expenses.
    if (candidate.userId !== userId) {
      return res.status(403).json({
        error: "Not authorized for this expense.",
      });
    }

    const companyId = candidate.companyId;

    if (!companyId || !candidate.assignedManagerId) {
      return res.status(400).json({
        error: "Expense is missing company or manager information.",
      });
    }

    // 5. Fetch company historical expenses.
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

    // 6. Run Isolation Forest and amount comparison.
    const result = analyzeExpense(candidate, history);

    // 7. Save anomaly result without changing approval status.
    await expenseRef.update({
      anomaly: {
        ...result,
        analyzedAt: FieldValue.serverTimestamp(),
      },
    });

    // 8. Create notifications when an expense is flagged.
    let notificationsCreated = 0;
    let notificationRecipients = [];

    if (result.status === "flagged") {
      const recipients = new Set();

      // Assigned manager.
      recipients.add(candidate.assignedManagerId);

      // Company administrators.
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
            reasons: result.reasons || [],
            read: false,
            createdAt: Timestamp.now(),
          },
          { merge: true }
        );

        notificationsCreated++;
        notificationRecipients.push(recipientId);
      });

      // Commit notification documents.
      if (notificationsCreated > 0) {
        await batch.commit();
      }
    }

    // 9. Return analysis and notification details.
    return res.status(200).json({
      success: true,
      anomaly: result,
      notificationsCreated,
      notificationRecipients,
      message:
        result.status === "flagged"
          ? "Unusual expense detected. Notifications sent for review."
          : "Expense analysis completed.",
    });

  } catch (error) {
    console.error("Expense analysis error:", error);

    return res.status(500).json({
      error: "Unable to analyse this expense.",
      details: error.message,
    });
  }
}
