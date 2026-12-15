
import {
  addDoc,
  collection,
  serverTimestamp,
  setDoc,
  doc,
  getDoc,
  getDocs,
  query,
  where,
  updateDoc,
} from "firebase/firestore";

import { auth, db } from "./config";

interface ExpenseData {
  title: string;
  amount: number;
  category: string;
  date: string;
  description: string;
  companyId: string;
  userId: string;
  userName: string;
  groupId: string;
}

interface CompanyData {
  name: string;
  createdBy: string;
}

interface UserData {
  name: string;
  email: string;
  role: string;
  companyId: string;
}

// ------------------------------------
// EXPENSE SUBMISSION
// ------------------------------------

export async function addExpense(expense: ExpenseData) {
  const groupRef = doc(db, "groups", expense.groupId);
  const groupSnap = await getDoc(groupRef);

  if (!groupSnap.exists()) {
    throw new Error("Employee group not found.");
  }

  const group = groupSnap.data();

  if (group.companyId !== expense.companyId) {
    throw new Error("Invalid employee group.");
  }

  if (!group.managerId) {
    throw new Error("No manager assigned to this group.");
  }

  if (!Number.isFinite(expense.amount) || expense.amount <= 0) {
    throw new Error("Please enter a valid expense amount.");
  }

  // Only amounts ABOVE ₹5,000 require admin approval.
  const requiresAdminApproval = expense.amount > 5000;

  const expenseRef = await addDoc(collection(db, "expenses"), {
    title: expense.title,
    amount: expense.amount,
    category: expense.category,
    date: expense.date,
    description: expense.description,

    companyId: expense.companyId,
    userId: expense.userId,
    userName: expense.userName,

    groupId: expense.groupId,
    assignedManagerId: group.managerId,

    status: "pending",
    approvalLevel: 1,
    totalApprovalLevels: requiresAdminApproval ? 2 : 1,
    currentApproverRole: "manager",

    submittedAt: serverTimestamp(),
  });

  return expenseRef.id;
}

// ------------------------------------
// COMPANY MANAGEMENT
// ------------------------------------

export async function createCompany(
  companyId: string,
  company: CompanyData
) {
  await setDoc(doc(db, "companies", companyId), {
    name: company.name,
    createdBy: company.createdBy,
    createdAt: serverTimestamp(),
  });
}

// ------------------------------------
// USER MANAGEMENT
// ------------------------------------

export async function createUserProfile(
  userId: string,
  user: UserData
) {
  await setDoc(doc(db, "users", userId), {
    name: user.name,
    email: user.email,
    role: user.role,
    companyId: user.companyId,
    createdAt: serverTimestamp(),
  });
}

export async function getUserProfile(userId: string) {
  const userRef = doc(db, "users", userId);
  const userSnapshot = await getDoc(userRef);

  if (!userSnapshot.exists()) {
    return null;
  }

  return userSnapshot.data();
}

// ------------------------------------
// ADMIN COMPANY STATISTICS
// ------------------------------------

export async function getCompanyStats(companyId: string) {
  const usersSnapshot = await getDocs(
    query(
      collection(db, "users"),
      where("companyId", "==", companyId)
    )
  );

  const expensesSnapshot = await getDocs(
    query(
      collection(db, "expenses"),
      where("companyId", "==", companyId)
    )
  );

  let employees = 0;
  let managers = 0;
  let pendingExpenses = 0;
  let pendingAdminApprovals = 0;
  let totalReimbursements = 0;
  let totalExpenses = 0;
  let flaggedExpenses = 0;

  usersSnapshot.forEach((userDoc) => {
    const user = userDoc.data();

    if (user.role === "employee") employees++;
    if (user.role === "manager") managers++;
  });

  expensesSnapshot.forEach((expenseDoc) => {
    const expense = expenseDoc.data();

    totalExpenses++;

    if (expense.status === "pending") {
      pendingExpenses++;

      if (expense.currentApproverRole === "admin") {
        pendingAdminApprovals++;
      }
    }

    if (expense.status === "approved") {
      totalReimbursements += Number(expense.amount) || 0;
    }

    if (expense.anomaly?.status === "flagged") {
      flaggedExpenses++;
    }
  });

  return {
    employees,
    managers,
    pendingExpenses,
    pendingAdminApprovals,
    totalReimbursements,
    totalExpenses,
    flaggedExpenses,
  };
}

// ------------------------------------
// MANAGER STATISTICS
// ------------------------------------

export async function getManagerExpenses(managerId: string) {
  const expensesQuery = query(
    collection(db, "expenses"),
    where("assignedManagerId", "==", managerId)
  );

  const snapshot = await getDocs(expensesQuery);

  return snapshot.docs.map((expenseDoc) => ({
    id: expenseDoc.id,
    ...expenseDoc.data(),
  }));
}

export async function getManagerStats(managerId: string) {
  const expenses = await getManagerExpenses(managerId);

  let totalExpenses = 0;
  let pendingApprovals = 0;
  let approvedExpenses = 0;
  let rejectedExpenses = 0;
  let totalApprovedAmount = 0;
  let flaggedExpenses = 0;

  expenses.forEach((expense: any) => {
    totalExpenses++;

    if (
      expense.status === "pending" &&
      expense.currentApproverRole === "manager"
    ) {
      pendingApprovals++;
    }

    if (expense.status === "approved") {
      approvedExpenses++;
      totalApprovedAmount += Number(expense.amount) || 0;
    }

    if (expense.status === "rejected") {
      rejectedExpenses++;
    }

    if (expense.anomaly?.status === "flagged") {
      flaggedExpenses++;
    }
  });

  return {
    totalExpenses,
    pendingApprovals,
    approvedExpenses,
    rejectedExpenses,
    totalApprovedAmount,
    flaggedExpenses,
  };
}

// ------------------------------------
// EMPLOYEE STATISTICS
// ------------------------------------

export async function getEmployeeExpenses(userId: string) {
  const expensesQuery = query(
    collection(db, "expenses"),
    where("userId", "==", userId)
  );

  const snapshot = await getDocs(expensesQuery);

  return snapshot.docs.map((expenseDoc) => ({
    id: expenseDoc.id,
    ...expenseDoc.data(),
  }));
}

export async function getEmployeeStats(userId: string) {
  const expenses = await getEmployeeExpenses(userId);

  let totalExpenses = 0;
  let pendingExpenses = 0;
  let approvedExpenses = 0;
  let rejectedExpenses = 0;
  let totalApprovedAmount = 0;

  expenses.forEach((expense: any) => {
    totalExpenses++;

    if (expense.status === "pending") {
      pendingExpenses++;
    }

    if (expense.status === "approved") {
      approvedExpenses++;
      totalApprovedAmount += Number(expense.amount) || 0;
    }

    if (expense.status === "rejected") {
      rejectedExpenses++;
    }
  });

  return {
    totalExpenses,
    pendingExpenses,
    approvedExpenses,
    rejectedExpenses,
    totalApprovedAmount,
  };
}

// ------------------------------------
// COMPANY EXPENSE RETRIEVAL
// ------------------------------------

export async function getCompanyExpenses(companyId: string) {
  const expensesQuery = query(
    collection(db, "expenses"),
    where("companyId", "==", companyId)
  );

  const snapshot = await getDocs(expensesQuery);

  return snapshot.docs.map((expenseDoc) => ({
    id: expenseDoc.id,
    ...expenseDoc.data(),
  }));
}

// ------------------------------------
// EXPENSE APPROVAL AND REJECTION
// ------------------------------------

export async function updateExpenseStatus(
  expenseId: string,
  status: string
) {
  const user = auth.currentUser;

  if (!user) {
    throw new Error("Please log in first.");
  }

  const profile = await getUserProfile(user.uid);

  if (!profile) {
    throw new Error("User profile not found.");
  }

  const expenseRef = doc(db, "expenses", expenseId);
  const expenseSnap = await getDoc(expenseRef);

  if (!expenseSnap.exists()) {
    throw new Error("Expense not found.");
  }

  const expense = expenseSnap.data();

  if (expense.companyId !== profile.companyId) {
    throw new Error("You cannot access this expense.");
  }

  if (expense.status !== "pending") {
    throw new Error("This expense is no longer pending.");
  }

  const isManager = profile.role === "manager";
  const isAdmin = profile.role === "admin";

  // REJECTION
  if (status === "rejected") {
    if (isManager) {
      if (
        expense.currentApproverRole !== "manager" ||
        expense.assignedManagerId !== user.uid
      ) {
        throw new Error("This expense is not assigned to you.");
      }
    } else if (isAdmin) {
      if (expense.currentApproverRole !== "admin") {
        throw new Error(
          "This expense is not awaiting admin approval."
        );
      }
    } else {
      throw new Error("You are not authorized to reject expenses.");
    }

    await updateDoc(expenseRef, {
      status: "rejected",
      rejectedBy: user.uid,
      rejectedAt: serverTimestamp(),
      currentApproverRole: null,
    });

    return;
  }

  if (status !== "approved") {
    throw new Error("Invalid approval status.");
  }

  // MANAGER APPROVAL
  if (isManager) {
    if (
      expense.currentApproverRole !== "manager" ||
      expense.assignedManagerId !== user.uid
    ) {
      throw new Error("This expense is not assigned to you.");
    }

    // Above ₹5,000 goes to admin after manager approval.
    const requiresAdminApproval = Number(expense.amount) > 5000;

    if (requiresAdminApproval) {
      await updateDoc(expenseRef, {
        approvalLevel: 2,
        currentApproverRole: "admin",
        managerApprovedBy: user.uid,
        managerApprovedAt: serverTimestamp(),
      });
    } else {
      // ₹5,000 and below is completed by manager.
      await updateDoc(expenseRef, {
        status: "approved",
        approvalLevel: 1,
        currentApproverRole: null,
        managerApprovedBy: user.uid,
        managerApprovedAt: serverTimestamp(),
        approvedAt: serverTimestamp(),
      });
    }

    return;
  }

  // ADMIN FINAL APPROVAL
  if (isAdmin) {
    if (expense.currentApproverRole !== "admin") {
      throw new Error(
        "This expense is not awaiting admin approval."
      );
    }

    await updateDoc(expenseRef, {
      status: "approved",
      approvalLevel: 2,
      currentApproverRole: null,
      adminApprovedBy: user.uid,
      adminApprovedAt: serverTimestamp(),
      approvedAt: serverTimestamp(),
    });

    return;
  }

  throw new Error("You are not authorized to approve expenses.");
}

// ------------------------------------
// EMPLOYEE CREATION
// ------------------------------------

export async function createEmployee(employee: UserData) {
  const employeeRef = await addDoc(
    collection(db, "users"),
    {
      name: employee.name,
      email: employee.email,
      role: employee.role,
      companyId: employee.companyId,
      createdAt: serverTimestamp(),
    }
  );

  return employeeRef.id;
}

export async function getCompanyEmployees(companyId: string) {
  const employeesQuery = query(
    collection(db, "users"),
    where("companyId", "==", companyId)
  );

  const snapshot = await getDocs(employeesQuery);

  return snapshot.docs.map((employeeDoc) => ({
    id: employeeDoc.id,
    ...employeeDoc.data(),
  }));
}

// ------------------------------------
// COMPANY SIGNUP CODE
// ------------------------------------

export async function getOrCreateCompanyCode(companyId: string) {
  const companyRef = doc(db, "companies", companyId);
  const companySnap = await getDoc(companyRef);

  if (!companySnap.exists()) {
    throw new Error("Company not found");
  }

  const existingCode = companySnap.data().signupCode;

  if (existingCode) {
    return existingCode as string;
  }

  const signupCode =
    "CLM-" +
    Math.random().toString(36).substring(2, 8).toUpperCase();

  await updateDoc(companyRef, { signupCode });

  return signupCode;
}

export async function getCompanyBySignupCode(code: string) {
  const companyQuery = query(
    collection(db, "companies"),
    where("signupCode", "==", code.trim().toUpperCase())
  );

  const snapshot = await getDocs(companyQuery);

  if (snapshot.empty) {
    return null;
  }

  const companyDoc = snapshot.docs[0];

  return {
    id: companyDoc.id,
    ...companyDoc.data(),
  };
}

// ------------------------------------
// GROUP MANAGEMENT
// ------------------------------------

export async function createGroup(
  name: string,
  companyId: string,
  managerId: string
) {
  const groupRef = await addDoc(collection(db, "groups"), {
    name,
    companyId,
    managerId,
    createdAt: serverTimestamp(),
  });

  return groupRef.id;
}

export async function getCompanyGroups(companyId: string) {
  const groupsQuery = query(
    collection(db, "groups"),
    where("companyId", "==", companyId)
  );

  const snapshot = await getDocs(groupsQuery);

  return snapshot.docs.map((groupDoc) => ({
    id: groupDoc.id,
    ...groupDoc.data(),
  }));
}

export async function assignEmployeeToGroup(
  employeeId: string,
  groupId: string
) {
  await updateDoc(doc(db, "users", employeeId), {
    groupId,
  });
}

// ------------------------------------
// MANAGER SIGNUP AND APPROVAL
// ------------------------------------

export async function createManagerRequest(
  userId: string,
  user: {
    name: string;
    email: string;
    companyId: string;
  }
) {
  await setDoc(doc(db, "users", userId), {
    name: user.name,
    email: user.email,
    companyId: user.companyId,
    role: "pending_manager",
    requestedRole: "manager",
    accountStatus: "pending",
    createdAt: serverTimestamp(),
  });
}

export async function approveManagerRequest(managerId: string) {
  const managerRef = doc(db, "users", managerId);
  const managerSnap = await getDoc(managerRef);

  if (!managerSnap.exists()) {
    throw new Error("Manager request not found.");
  }

  const manager = managerSnap.data();

  if (manager.role !== "pending_manager") {
    throw new Error(
      "This account is not a pending manager request."
    );
  }

  await updateDoc(managerRef, {
    role: "manager",
    accountStatus: "approved",
    approvedAt: serverTimestamp(),
  });
}

// ------------------------------------
// REASSIGN GROUP MANAGER
// ------------------------------------

export async function reassignGroupManager(
  groupId: string,
  newManagerId: string
) {
  const user = auth.currentUser;

  if (!user) {
    throw new Error("Please log in first.");
  }

  const adminProfile = await getUserProfile(user.uid);

  if (!adminProfile || adminProfile.role !== "admin") {
    throw new Error("Only an admin can reassign a group manager.");
  }

  const groupRef = doc(db, "groups", groupId);
  const groupSnap = await getDoc(groupRef);

  if (!groupSnap.exists()) {
    throw new Error("Group not found.");
  }

  const group = groupSnap.data();

  if (group.companyId !== adminProfile.companyId) {
    throw new Error("This group does not belong to your company.");
  }

  const managerProfile = await getUserProfile(newManagerId);

  if (
    !managerProfile ||
    managerProfile.role !== "manager" ||
    managerProfile.companyId !== adminProfile.companyId
  ) {
    throw new Error(
      "Please select a valid manager from your company."
    );
  }

  await updateDoc(groupRef, {
    managerId: newManagerId,
    updatedAt: serverTimestamp(),
  });
}
// ------------------------------------
// EMPLOYEE JOIN REQUESTS
// ------------------------------------

export interface JoinRequest {
  id: string;
  name: string;
  email: string;
  phone: string;
  status: "pending" | "invited" | "completed";
  createdAt?: any;
}

export async function createJoinRequest(data: {
  name: string;
  email: string;
  phone: string;
}) {
  const requestRef = await addDoc(collection(db, "joinRequests"), {
    name: data.name.trim(),
    email: data.email.trim().toLowerCase(),
    phone: data.phone.replace(/\D/g, ""),
    status: "pending",
    createdAt: serverTimestamp(),
  });

  return requestRef.id;
}

export async function getJoinRequests() {
  const snapshot = await getDocs(collection(db, "joinRequests"));

  return snapshot.docs.map((requestDoc) => ({
    id: requestDoc.id,
    ...requestDoc.data(),
  })) as JoinRequest[];
}

export async function updateJoinRequestStatus(
  requestId: string,
  status: "invited" | "completed"
) {
  await updateDoc(doc(db, "joinRequests", requestId), {
    status,
    updatedAt: serverTimestamp(),
  });
}