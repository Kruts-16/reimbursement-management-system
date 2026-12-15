
import { adminDb, adminAuth } from "../api/lib/firebaseAdmin.js";
import { Timestamp } from "firebase-admin/firestore";
import { writeFileSync, existsSync, readFileSync, appendFileSync } from "node:fs";
import { resolve } from "node:path";

const COMPANY_ID = "xF1SJGc8BlZ9zGGx8zFUjWdrwvt1";
const DEMO_PASSWORD = "ClaimoraDemo@2026";
const CREDENTIALS_PATH = resolve("demo-credentials.json");

const managers = [
  { name: "Aarav Mehta", email: "demo.manager1@claimora.demo", group: "Marketing Team Demo" },
  { name: "Ananya Shah", email: "demo.manager2@claimora.demo", group: "Development Team Demo" },
];

const employees = [
  { name: "Riya Sharma", email: "demo.employee1@claimora.demo", manager: 0 },
  { name: "Kabir Patel", email: "demo.employee2@claimora.demo", manager: 0 },
  { name: "Isha Desai", email: "demo.employee3@claimora.demo", manager: 0 },
  { name: "Arjun Rao", email: "demo.employee4@claimora.demo", manager: 1 },
  { name: "Meera Joshi", email: "demo.employee5@claimora.demo", manager: 1 },
  { name: "Vivaan Kulkarni", email: "demo.employee6@claimora.demo", manager: 1 },
];

const categories = [
  "Travel",
  "Food",
  "Office Supplies",
  "Transport",
  "Accommodation",
  "Software",
];

function makeDate(daysAgo) {
  const date = new Date();
  date.setDate(date.getDate() - daysAgo);
  return date.toISOString().slice(0, 10);
}

async function createOrReuseAuthUser(person) {
  let userRecord;

  try {
    userRecord = await adminAuth.getUserByEmail(person.email);

    // These addresses are reserved exclusively for this demo.
    userRecord = await adminAuth.updateUser(userRecord.uid, {
      password: DEMO_PASSWORD,
      displayName: person.name,
      disabled: false,
    });
  } catch (error) {
    if (error.code !== "auth/user-not-found") {
      throw error;
    }

    userRecord = await adminAuth.createUser({
      email: person.email,
      password: DEMO_PASSWORD,
      displayName: person.name,
      emailVerified: true,
    });
  }

  return userRecord.uid;
}

async function main() {
  console.log("Starting Claimora demo data setup...");

  const credentials = [];

  // 1. Create manager authentication accounts and profiles.
  const managerIds = [];

  for (const manager of managers) {
    const uid = await createOrReuseAuthUser(manager);
    managerIds.push(uid);

    await adminDb.collection("users").doc(uid).set({
      name: manager.name,
      email: manager.email,
      role: "manager",
      companyId: COMPANY_ID,
      createdAt: Timestamp.now(),
      isDemoData: true,
    }, { merge: true });

    credentials.push({
      name: manager.name,
      role: "Manager",
      email: manager.email,
      password: DEMO_PASSWORD,
    });

    console.log(`Manager ready: ${manager.email}`);
  }

  // 2. Create groups and assign their managers.
  const groupIds = [
    "claimora_demo_marketing",
    "claimora_demo_development",
  ];

  for (let i = 0; i < managers.length; i++) {
    await adminDb.collection("groups").doc(groupIds[i]).set({
      name: managers[i].group,
      companyId: COMPANY_ID,
      managerId: managerIds[i],
      createdAt: Timestamp.now(),
      isDemoData: true,
    }, { merge: true });

    console.log(`Group ready: ${managers[i].group}`);
  }

  // 3. Create employee accounts and profiles.
  const employeeIds = [];

  for (const employee of employees) {
    const uid = await createOrReuseAuthUser(employee);
    employeeIds.push(uid);

    const groupId = groupIds[employee.manager];

    await adminDb.collection("users").doc(uid).set({
      name: employee.name,
      email: employee.email,
      role: "employee",
      companyId: COMPANY_ID,
      groupId,
      createdAt: Timestamp.now(),
      isDemoData: true,
    }, { merge: true });

    credentials.push({
      name: employee.name,
      role: "Employee",
      email: employee.email,
      password: DEMO_PASSWORD,
    });

    console.log(`Employee ready: ${employee.email}`);
  }

  // 4. Generate 10 historical expenses per employee.
  const expensesRef = adminDb.collection("expenses");
  let createdExpenses = 0;
  let skippedExpenses = 0;

  for (let employeeIndex = 0; employeeIndex < employees.length; employeeIndex++) {
    const employee = employees[employeeIndex];
    const groupIndex = employee.manager;
    const groupId = groupIds[groupIndex];
    const managerId = managerIds[groupIndex];

    for (let expenseIndex = 0; expenseIndex < 10; expenseIndex++) {
      const expenseId = `claimora_demo_exp_${employeeIndex + 1}_${expenseIndex + 1}`;
      const expenseRef = expensesRef.doc(expenseId);
      const existingExpense = await expenseRef.get();

      if (existingExpense.exists) {
        skippedExpenses++;
        continue;
      }

      // Repeatable, realistic demo amounts with some variation.
      const amount = 350 +
        ((employeeIndex * 317 + expenseIndex * 193) % 2650);

      const category = categories[
        (employeeIndex + expenseIndex) % categories.length
      ];

      const daysAgo = 5 + employeeIndex * 3 + expenseIndex * 4;

      await expenseRef.set({
        title: `${category} expense ${expenseIndex + 1}`,
        amount,
        category,
        date: makeDate(daysAgo),
        description: `Synthetic historical demo expense for ${employee.name}.`,
        companyId: COMPANY_ID,
        userId: employeeIds[employeeIndex],
        userName: employee.name,
        groupId,
        assignedManagerId: managerId,
        status: "approved",
        approvalLevel: amount >= 5000 ? 2 : 1,
        totalApprovalLevels: amount >= 5000 ? 2 : 1,
        currentApproverRole: "manager",
        submittedAt: Timestamp.fromDate(
          new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000)
        ),
        isDemoData: true,
        source: "demo_seed",
      });

      createdExpenses++;
    }
  }

  // 5. Save login credentials locally.
  writeFileSync(
    CREDENTIALS_PATH,
    JSON.stringify({
      companyId: COMPANY_ID,
      temporaryPassword: DEMO_PASSWORD,
      accounts: credentials,
    }, null, 2),
    "utf8"
  );

  console.log("\nDemo setup completed!");
  console.log(`Managers: ${managers.length}`);
  console.log(`Employees: ${employees.length}`);
  console.log(`Groups: ${groupIds.length}`);
  console.log(`Historical expenses created: ${createdExpenses}`);
  console.log(`Existing demo expenses skipped: ${skippedExpenses}`);
  console.log(`Credentials saved to: ${CREDENTIALS_PATH}`);
}

main().catch((error) => {
  console.error("\nDemo setup failed:", error);
  process.exitCode = 1;
});
