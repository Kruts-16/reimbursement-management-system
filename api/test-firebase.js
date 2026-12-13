
import { adminDb } from "./lib/firebaseAdmin.js";

export default async function handler(req, res) {
  try {
    await adminDb.collection("_connection_test").limit(1).get();

    return res.status(200).json({
      success: true,
      message: "Firebase Admin connected successfully!",
    });
  } catch (error) {
    console.error("Firebase Admin error:", error);

    return res.status(500).json({
      success: false,
      error: "Firebase Admin connection failed.",
    });
  }
}
