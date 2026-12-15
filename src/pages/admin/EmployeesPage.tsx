import { useEffect, useState } from "react";
import { Plus, Users, CheckCircle, MessageCircle } from "lucide-react";

import AppLayout from "@/components/layout/AppLayout";
import { auth } from "@/services/firebase/config";

import {
  getOrCreateCompanyCode,
  createEmployee,
  getUserProfile,
  getCompanyEmployees,
  createGroup,
  getCompanyGroups,
  assignEmployeeToGroup,
  approveManagerRequest,
  getJoinRequests,
  updateJoinRequestStatus,
  reassignGroupManager,
} from "@/services/firebase/firestore";

import type { JoinRequest } from "@/services/firebase/firestore";

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";

interface Employee {
  id: string;
  name: string;
  email: string;
  role: string;
  groupId?: string;
  accountStatus?: string;
}

interface EmployeeGroup {
  id: string;
  name: string;
  managerId: string;
}

function EmployeesPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("employee");

  const [groupName, setGroupName] = useState("");
  const [managerId, setManagerId] = useState("");
  const [selectedEmployee, setSelectedEmployee] = useState("");
  const [selectedGroup, setSelectedGroup] = useState("");

  const [companyId, setCompanyId] = useState("");
  const [companyCode, setCompanyCode] = useState("");

  const [employees, setEmployees] = useState<Employee[]>([]);
  const [groups, setGroups] = useState<EmployeeGroup[]>([]);
  const [joinRequests, setJoinRequests] = useState<JoinRequest[]>([]);

  const [selectedManagers, setSelectedManagers] = useState<
    Record<string, string>
  >({});

  const [loading, setLoading] = useState(false);
  const [loadingEmployees, setLoadingEmployees] = useState(true);
  const [message, setMessage] = useState("");

  async function loadEmployees() {
    try {
      const user = auth.currentUser;

      if (!user) return;

      const profile = await getUserProfile(user.uid);

      if (!profile) return;

      setCompanyId(profile.companyId);

      const employeeData = await getCompanyEmployees(profile.companyId);
      setEmployees(employeeData as Employee[]);

      try {
        const groupData = await getCompanyGroups(profile.companyId);
        setGroups(groupData as EmployeeGroup[]);
      } catch (error) {
        console.error("Error loading groups:", error);
        setGroups([]);
      }

      try {
        const code = await getOrCreateCompanyCode(profile.companyId);
        setCompanyCode(code);
      } catch (error) {
        console.error("Error loading company code:", error);
      }

      try {
        const requests = await getJoinRequests();

        setJoinRequests(
          requests.sort((a, b) => {
            const dateA = a.createdAt?.seconds || 0;
            const dateB = b.createdAt?.seconds || 0;
            return dateB - dateA;
          })
        );
      } catch (error) {
        console.error("Error loading employee requests:", error);
        setJoinRequests([]);
      }
    } catch (error) {
      console.error("Error loading employees:", error);
    } finally {
      setLoadingEmployees(false);
    }
  }

  useEffect(() => {
    loadEmployees();
  }, []);

  const pendingManagers = employees.filter(
    (employee) => employee.role === "pending_manager"
  );

  const managers = employees.filter(
    (employee) => employee.role === "manager"
  );

  const availableManagers = managers.filter(
    (manager) =>
      !groups.some((group) => group.managerId === manager.id)
  );

  const availableEmployees = employees.filter(
    (employee) =>
      employee.role === "employee" && !employee.groupId
  );

  async function handleSendInvitation(request: JoinRequest) {
    try {
      if (!companyCode) {
        throw new Error("Company signup code is not available.");
      }

      const phone = request.phone.replace(/\D/g, "");

      if (!phone || phone.length < 10) {
        throw new Error(
          "Invalid phone number. Include the country code, for example 919876543210."
        );
      }

      const invitationMessage = `Hello ${request.name},

Your request to join Claimora has been received!

Your company signup code is: ${companyCode}

Complete your registration here:
https://claimora-xi.vercel.app/employee-signup

Please use this code while creating your employee account.`;

      const whatsappUrl = `https://wa.me/${phone}?text=${encodeURIComponent(
        invitationMessage
      )}`;

      window.open(whatsappUrl, "_blank");

      await updateJoinRequestStatus(request.id, "invited");

      setMessage(
        "WhatsApp invitation prepared for " + request.name + "."
      );

      await loadEmployees();
    } catch (error) {
      console.error("Invitation error:", error);

      setMessage(
        error instanceof Error
          ? error.message
          : "Could not prepare WhatsApp invitation."
      );
    }
  }

  async function handleApproveManager(managerId: string) {
    try {
      setLoading(true);
      setMessage("");

      await approveManagerRequest(managerId);

      setMessage("Manager approved successfully!");

      await loadEmployees();
    } catch (error) {
      console.error("Manager approval error:", error);

      setMessage(
        error instanceof Error
          ? error.message
          : "Could not approve manager."
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleCreateEmployee(
    event: React.FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    setLoading(true);
    setMessage("");

    try {
      if (!companyId) {
        throw new Error("Company not found.");
      }

      await createEmployee({
        name,
        email,
        role,
        companyId,
      });

      setMessage("Employee added successfully!");

      setName("");
      setEmail("");
      setRole("employee");

      await loadEmployees();
    } catch (error) {
      console.error(error);
      setMessage("Could not add employee. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function handleCreateGroup(
    event: React.FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    setLoading(true);
    setMessage("");

    try {
      if (!managerId) {
        throw new Error("Please select a manager.");
      }

      await createGroup(groupName, companyId, managerId);

      setGroupName("");
      setManagerId("");
      setMessage("Group created successfully!");

      await loadEmployees();
    } catch (error) {
      console.error(error);
      setMessage("Could not create group. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function handleAssignEmployee(
    event: React.FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    setLoading(true);
    setMessage("");

    try {
      if (!selectedEmployee || !selectedGroup) {
        throw new Error("Please select an employee and group.");
      }

      await assignEmployeeToGroup(selectedEmployee, selectedGroup);

      setSelectedEmployee("");
      setSelectedGroup("");
      setMessage("Employee assigned successfully!");

      await loadEmployees();
    } catch (error) {
      console.error(error);
      setMessage("Could not assign employee. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function handleReassignManager(groupId: string) {
    const newManagerId = selectedManagers[groupId];

    if (!newManagerId) {
      setMessage("Please select a manager.");
      return;
    }

    try {
      setLoading(true);
      setMessage("");

      await reassignGroupManager(groupId, newManagerId);

      setMessage("Group manager reassigned successfully!");

      setSelectedManagers((previous) => ({
        ...previous,
        [groupId]: "",
      }));

      await loadEmployees();
    } catch (error) {
      console.error(error);
      setMessage("Could not reassign manager. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  function getManagerName(managerId: string) {
    return (
      employees.find((employee) => employee.id === managerId)?.name ||
      "Manager not found"
    );
  }

  return (
    <AppLayout>
      <div className="space-y-6 p-8">

        {/* Signup Code */}
        <div className="rounded-xl border bg-white p-5">
          <h2 className="font-semibold">Employee Signup Code</h2>

          <p className="mt-1 text-sm text-gray-500">
            Share this code with employees so they can join your company.
          </p>

          <div className="mt-3 flex items-center gap-3">
            <span className="font-mono text-lg font-bold">
              {companyCode || "Loading..."}
            </span>

            <button
              className="rounded-lg border px-3 py-2 text-sm"
              onClick={() => navigator.clipboard.writeText(companyCode)}
              disabled={!companyCode}
            >
              Copy Code
            </button>
          </div>
        </div>

        {/* Header */}
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">
            Employees & Groups
          </h1>

          <p className="mt-1 text-sm text-gray-500">
            Manage employees, managers and employee groups.
          </p>
        </div>

        {/* Employee Login Requests */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <MessageCircle className="h-5 w-5" />
              Employee Login Requests

              <span className="rounded-full bg-amber-100 px-2 py-1 text-xs text-amber-700">
                {joinRequests.filter((r) => r.status === "pending").length} Pending
              </span>
            </CardTitle>
          </CardHeader>

          <CardContent>
            {joinRequests.length === 0 ? (
              <p className="py-6 text-center text-sm text-gray-500">
                No employee access requests yet.
              </p>
            ) : (
              <div className="space-y-3">
                {joinRequests.map((request) => (
                  <div
                    key={request.id}
                    className="flex flex-col gap-3 rounded-lg border p-4 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div>
                      <p className="font-semibold text-gray-900">
                        {request.name}
                      </p>

                      <p className="text-sm text-gray-500">
                        {request.email}
                      </p>

                      <p className="text-sm text-gray-500">
                        Phone: {request.phone}
                      </p>

                      <span
                        className={`mt-2 inline-block rounded-full px-3 py-1 text-xs font-medium ${
                          request.status === "completed"
                            ? "bg-green-100 text-green-700"
                            : request.status === "invited"
                            ? "bg-blue-100 text-blue-700"
                            : "bg-yellow-100 text-yellow-700"
                        }`}
                      >
                        {request.status === "completed"
                          ? "Completed"
                          : request.status === "invited"
                          ? "Invitation prepared"
                          : "Pending"}
                      </span>
                    </div>

                    {request.status !== "completed" && (
                      <Button
                        disabled={loading || !companyCode}
                        onClick={() => handleSendInvitation(request)}
                      >
                        <MessageCircle className="mr-2 h-4 w-4" />

                        {request.status === "invited"
                          ? "Send Again"
                          : "Send WhatsApp Invitation"}
                      </Button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Pending Manager Requests */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CheckCircle className="h-5 w-5" />
              Pending Manager Requests
            </CardTitle>
          </CardHeader>

          <CardContent>
            {pendingManagers.length === 0 ? (
              <p className="py-6 text-center text-sm text-gray-500">
                No pending manager requests.
              </p>
            ) : (
              <div className="space-y-3">
                {pendingManagers.map((manager) => (
                  <div
                    key={manager.id}
                    className="flex flex-col gap-3 rounded-lg border p-4 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div>
                      <p className="font-semibold text-gray-900">
                        {manager.name}
                      </p>

                      <p className="text-sm text-gray-500">
                        {manager.email}
                      </p>

                      <span className="mt-2 inline-block rounded-full bg-yellow-100 px-3 py-1 text-xs font-medium text-yellow-700">
                        Awaiting approval
                      </span>
                    </div>

                    <Button
                      disabled={loading}
                      onClick={() => handleApproveManager(manager.id)}
                    >
                      {loading ? "Approving..." : "Approve Manager"}
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Add Employee */}
        <Card>
          <CardHeader>
            <CardTitle>Add Employee or Manager</CardTitle>
          </CardHeader>

          <CardContent>
            <form onSubmit={handleCreateEmployee} className="space-y-4">
              <div className="space-y-2">
                <Label>Full Name</Label>
                <Input
                  placeholder="Enter full name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label>Email</Label>
                <Input
                  type="email"
                  placeholder="employee@company.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label>Role</Label>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  className="h-10 w-full rounded-md border bg-background px-3 text-sm"
                >
                  <option value="employee">Employee</option>
                  <option value="manager">Manager</option>
                </select>
              </div>

              <Button type="submit" disabled={loading}>
                <Plus className="mr-2 h-4 w-4" />
                Add {role === "manager" ? "Manager" : "Employee"}
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Create Group */}
        <Card>
          <CardHeader>
            <CardTitle>Create Employee Group</CardTitle>
          </CardHeader>

          <CardContent>
            <form onSubmit={handleCreateGroup} className="space-y-4">
              <div className="space-y-2">
                <Label>Group Name</Label>
                <Input
                  placeholder="Example: Marketing Team"
                  value={groupName}
                  onChange={(e) => setGroupName(e.target.value)}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label>Assign Manager</Label>
                <select
                  value={managerId}
                  onChange={(e) => setManagerId(e.target.value)}
                  required
                  className="h-10 w-full rounded-md border bg-background px-3 text-sm"
                >
                  <option value="">Select Manager</option>

                  {availableManagers.map((manager) => (
                    <option key={manager.id} value={manager.id}>
                      {manager.name}
                    </option>
                  ))}
                </select>

                {availableManagers.length === 0 && (
                  <p className="text-xs text-gray-500">
                    No unassigned managers available.
                  </p>
                )}
              </div>

              <Button
                type="submit"
                disabled={loading || availableManagers.length === 0}
              >
                Create Group
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Assign Employee */}
        <Card>
          <CardHeader>
            <CardTitle>Assign Employee to Group</CardTitle>
          </CardHeader>

          <CardContent>
            <form onSubmit={handleAssignEmployee} className="space-y-4">
              <div className="space-y-2">
                <Label>Select Employee</Label>
                <select
                  value={selectedEmployee}
                  onChange={(e) => setSelectedEmployee(e.target.value)}
                  required
                  className="h-10 w-full rounded-md border bg-background px-3 text-sm"
                >
                  <option value="">Select Employee</option>

                  {availableEmployees.map((employee) => (
                    <option key={employee.id} value={employee.id}>
                      {employee.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-2">
                <Label>Select Group</Label>
                <select
                  value={selectedGroup}
                  onChange={(e) => setSelectedGroup(e.target.value)}
                  required
                  className="h-10 w-full rounded-md border bg-background px-3 text-sm"
                >
                  <option value="">Select Group</option>

                  {groups.map((group) => (
                    <option key={group.id} value={group.id}>
                      {group.name}
                    </option>
                  ))}
                </select>
              </div>

              <Button
                type="submit"
                disabled={
                  loading ||
                  availableEmployees.length === 0 ||
                  groups.length === 0
                }
              >
                Assign Employee
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Messages */}
        {message && (
          <div className="rounded-lg border bg-gray-50 p-3 text-sm text-gray-700">
            {message}
          </div>
        )}

        {/* Groups List */}
        <Card>
          <CardHeader>
            <CardTitle>Employee Groups</CardTitle>
          </CardHeader>

          <CardContent>
            {groups.length === 0 ? (
              <p className="py-6 text-center text-sm text-gray-500">
                No groups created yet.
              </p>
            ) : (
              <div className="space-y-3">
                {groups.map((group) => (
                  <div key={group.id} className="rounded-lg border p-4">
                    <h3 className="font-semibold">{group.name}</h3>

                    <p className="mt-1 text-sm text-gray-500">
                      Manager: {getManagerName(group.managerId)}
                    </p>

                    <p className="mt-2 text-sm text-gray-600">
                      Employees:{" "}
                      {employees
                        .filter((employee) => employee.groupId === group.id)
                        .map((employee) => employee.name)
                        .join(", ") || "No employees assigned"}
                    </p>

                    <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                      <select
                        value={selectedManagers[group.id] || ""}
                        onChange={(e) =>
                          setSelectedManagers((previous) => ({
                            ...previous,
                            [group.id]: e.target.value,
                          }))
                        }
                        className="h-10 w-full rounded-md border bg-background px-3 text-sm"
                      >
                        <option value="">Select new manager</option>

                        {managers
                          .filter(
                            (manager) => manager.id !== group.managerId
                          )
                          .map((manager) => (
                            <option key={manager.id} value={manager.id}>
                              {manager.name}
                            </option>
                          ))}
                      </select>

                      <Button
                        type="button"
                        variant="outline"
                        disabled={
                          loading || !selectedManagers[group.id]
                        }
                        onClick={() => handleReassignManager(group.id)}
                      >
                        Reassign Manager
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Employee List */}
        <Card>
          <CardHeader>
            <CardTitle>Company Employees</CardTitle>
          </CardHeader>

          <CardContent>
            {loadingEmployees ? (
              <p className="py-8 text-center text-sm text-gray-500">
                Loading employees...
              </p>
            ) : employees.length === 0 ? (
              <div className="flex flex-col items-center py-12 text-center">
                <Users className="mb-3 h-8 w-8 text-gray-400" />
                <p className="text-sm text-gray-500">No employees yet.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b text-left">
                      <th className="px-4 py-3">Name</th>
                      <th className="px-4 py-3">Email</th>
                      <th className="px-4 py-3">Role</th>
                      <th className="px-4 py-3">Group</th>
                    </tr>
                  </thead>

                  <tbody>
                    {employees.map((employee) => (
                      <tr
                        key={employee.id}
                        className="border-b last:border-0"
                      >
                        <td className="px-4 py-4 font-medium">
                          {employee.name}
                        </td>

                        <td className="px-4 py-4 text-gray-600">
                          {employee.email}
                        </td>

                        <td className="px-4 py-4 capitalize">
                          {employee.role}
                        </td>

                        <td className="px-4 py-4 text-gray-600">
                          {groups.find(
                            (group) => group.id === employee.groupId
                          )?.name || "Not assigned"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>

      </div>
    </AppLayout>
  );
}

export default EmployeesPage;