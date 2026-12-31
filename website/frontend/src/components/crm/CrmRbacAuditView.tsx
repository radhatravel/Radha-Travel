import { useRef, useState, type FormEvent } from "react";
import {
  Calendar,
  Check,
  Download,
  Eye,
  EyeOff,
  KeyRound,
  Layers,
  Plus,
  RotateCcw,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  UserCog,
  X,
} from "lucide-react";
import { StyledSelect } from "./StyledSelect";
import {
  MODULE_AVAILABLE_ACTIONS,
  ROLE_META,
  getMemberModuleActions,
  hasPermission,
  loadRolePermissions,
  resetRolePermissions,
  saveRolePermissions,
  type CrmAction,
  type CrmAuditLog,
  type CrmModule,
  type CrmRoleId,
  type CrmStaffMember,
  type RolePermissionMap,
} from "../../data/crmStore";

interface CrmRbacViewProps {
  staff: CrmStaffMember[];
  activeStaffId: string;
  onSwitchStaff: (member: CrmStaffMember) => void;
  onSaveStaff: (
    next: CrmStaffMember[],
    action: string,
    target: string,
    details: string
  ) => void;
  onAuditOnly?: (action: string, target: string, details: string) => void;
}

const ALL_MODULES: { id: CrmModule; label: string }[] = [
  { id: "overview", label: "Dashboard" },
  { id: "packages", label: "Packages" },
  { id: "vehicles", label: "Vehicles" },
  { id: "offers", label: "Offers" },
  { id: "blogs", label: "Blogs" },
  { id: "gallery", label: "Gallery" },
  { id: "bookings", label: "Bookings" },
  { id: "customers", label: "Customers" },
  { id: "invoices", label: "Invoices" },
  { id: "whatsapp", label: "Calls & WA" },
  { id: "reports", label: "Reports" },
  { id: "reviews", label: "Reviews & AI" },
  { id: "rbac", label: "Role Access" },
  { id: "audit", label: "Audit Logs" },
];

export function CrmRbacView({
  staff,
  activeStaffId,
  onSwitchStaff,
  onSaveStaff,
  onAuditOnly,
}: CrmRbacViewProps) {
  const activeMember =
    staff.find((s) => s.id === activeStaffId) ?? staff[0];
  const isSuperAdmin = activeMember.role === "super_admin";
  const canManageRbac =
    isSuperAdmin && hasPermission(activeMember.role, "rbac", "manage");

  const [newName, setNewName] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [newRole, setNewRole] = useState<CrmRoleId>("booking_manager");
  const [editingPwId, setEditingPwId] = useState<string | null>(null);
  const [pwDraft, setPwDraft] = useState("");
  const [editingPermsId, setEditingPermsId] = useState<string | null>(null);
  const [roleMatrix, setRoleMatrix] =
    useState<RolePermissionMap>(loadRolePermissions);

  const toggleActionInList = (
    current: CrmAction[],
    action: CrmAction
  ): CrmAction[] => {
    const exists = current.includes(action);
    if (exists) {
      if (action === "view") return [];
      return current.filter((a) => a !== action);
    }
    const next = new Set<CrmAction>(current);
    next.add(action);
    next.add("view");
    return Array.from(next);
  };

  const handleToggleUserPermission = (
    member: CrmStaffMember,
    module: CrmModule,
    action: CrmAction
  ) => {
    if (!canManageRbac || member.role === "super_admin") return;
    const currentActions = getMemberModuleActions(member, module);
    const updatedActions = toggleActionInList(currentActions, action);
    const nextCustom = {
      ...(member.customPermissions ?? {}),
      [module]: updatedActions,
    };
    const next = staff.map((s) =>
      s.id === member.id ? { ...s, customPermissions: nextCustom } : s
    );
    onSaveStaff(
      next,
      "USER_PERMISSION_UPDATED",
      member.name,
      `Set ${member.name} permissions on ${module}: ${updatedActions.length > 0 ? updatedActions.join(", ") : "none"}.`
    );
  };

  const handleResetUserPermissions = (member: CrmStaffMember) => {
    if (!canManageRbac) return;
    const next = staff.map((s) => {
      if (s.id !== member.id) return s;
      const { customPermissions: _removed, ...rest } = s;
      return rest;
    });
    onSaveStaff(
      next,
      "USER_PERMISSION_RESET",
      member.name,
      `Reset ${member.name} to ${ROLE_META[member.role].label} default permissions.`
    );
  };

  const handleToggleRoleMatrixAction = (
    roleKey: CrmRoleId,
    module: CrmModule,
    action: CrmAction
  ) => {
    if (!canManageRbac || roleKey === "super_admin") return;
    const current = roleMatrix[roleKey]?.[module] ?? [];
    const updated = toggleActionInList(current, action);
    const nextMatrix: RolePermissionMap = {
      ...roleMatrix,
      [roleKey]: {
        ...roleMatrix[roleKey],
        [module]: updated,
      },
    };
    setRoleMatrix(nextMatrix);
    saveRolePermissions(nextMatrix);
    onAuditOnly?.(
      "ROLE_MATRIX_UPDATED",
      ROLE_META[roleKey].label,
      `Updated ${ROLE_META[roleKey].label} -> ${module}: ${updated.length > 0 ? updated.join(", ") : "none"}.`
    );
  };

  const handleResetRoleMatrix = () => {
    if (!canManageRbac) return;
    const reset = resetRolePermissions();
    setRoleMatrix(reset);
    onAuditOnly?.(
      "ROLE_MATRIX_RESET",
      "All Roles",
      "Restored default role-based permission matrix."
    );
  };

  const handleRoleChange = (member: CrmStaffMember, role: CrmRoleId) => {
    if (!canManageRbac) return;
    const next = staff.map((s) => (s.id === member.id ? { ...s, role } : s));
    onSaveStaff(
      next,
      "RBAC_ROLE_CHANGED",
      member.name,
      `Changed ${member.name} role from ${ROLE_META[member.role].label} to ${ROLE_META[role].label}.`
    );
  };

  const handleToggleActive = (member: CrmStaffMember) => {
    if (!canManageRbac || member.id === activeMember.id) return;
    const next = staff.map((s) =>
      s.id === member.id ? { ...s, active: !s.active } : s
    );
    onSaveStaff(
      next,
      "STAFF_STATUS_TOGGLED",
      member.name,
      `${!member.active ? "Activated" : "Suspended"} access for ${member.name}.`
    );
  };

  const handleAddStaff = (event: FormEvent) => {
    event.preventDefault();
    if (
      !canManageRbac ||
      !newName.trim() ||
      !newEmail.trim() ||
      !newPassword.trim()
    ) {
      return;
    }
    const created: CrmStaffMember = {
      id: `staff-${Date.now()}`,
      name: newName.trim(),
      email: newEmail.trim().toLowerCase(),
      phone: "+91 90110 58046",
      password: newPassword.trim(),
      role: newRole,
      active: true,
      lastActive: "Just added",
    };
    onSaveStaff(
      [...staff, created],
      "STAFF_ADDED",
      created.name,
      `Provisioned ${ROLE_META[created.role].label} account (${created.email}) with separate login credentials.`
    );
    setNewName("");
    setNewEmail("");
    setNewPassword("");
  };

  const handleSaveStaffPassword = (member: CrmStaffMember) => {
    if (!canManageRbac || !pwDraft.trim()) return;
    const next = staff.map((s) =>
      s.id === member.id ? { ...s, password: pwDraft.trim() } : s
    );
    onSaveStaff(
      next,
      "STAFF_PASSWORD_UPDATED",
      member.name,
      `Updated login password for ${member.email}.`
    );
    setEditingPwId(null);
    setPwDraft("");
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Staff Directory & Active Session Switcher */}
        <div className="lg:col-span-7 rounded-2xl border border-[#dfd6c7] bg-white p-5 sm:p-6 shadow-2xs flex flex-col gap-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-lg font-semibold text-[#06214c] flex items-center gap-2">
                <UserCog className="h-4.5 w-4.5 text-[#c58800]" />
                Team Roster &amp; User Permissions
              </h2>
              <p className="text-xs text-[#5a6270] mt-0.5">
                {isSuperAdmin
                  ? "Configure each user's role, password, and per-module permissions."
                  : "Team directory and assigned operational roles."}
              </p>
            </div>
          </div>

          <div className="flex flex-col gap-2.5">
            {staff.map((member) => {
              const isCurrent = member.id === activeMember.id;
              const customCount = member.customPermissions
                ? Object.keys(member.customPermissions).length
                : 0;
              const isPermsOpen = editingPermsId === member.id;
              return (
                <div
                  key={member.id}
                  className={`rounded-xl border p-3.5 flex flex-col gap-3 ${
                    isCurrent
                      ? "border-[#06214c] bg-[#fef7dc]/55"
                      : "border-[#efe7da] bg-[#faf7f2]/70"
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-semibold text-sm text-[#06214c]">
                          {member.name}
                        </p>
                        {isCurrent && (
                          <span className="rounded-full bg-[#e8f0fc] border border-[#c8dbf7] px-2 py-0.5 text-[10px] font-bold text-[#1f4987]">
                            Active Session
                          </span>
                        )}
                        {customCount > 0 && member.role !== "super_admin" && (
                          <span className="rounded-full bg-[#fef7dc] border border-[#f5b700]/70 px-2 py-0.5 text-[10px] font-bold text-[#06214c]">
                            Custom Perms ({customCount})
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-[#5a6270]">
                        Login ID:{" "}
                        <span className="font-semibold text-[#06214c]">
                          {member.email}
                        </span>{" "}
                        · {member.lastActive}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {canManageRbac && editingPwId === member.id ? (
                        <div className="inline-flex items-center gap-1">
                          <input
                            type="text"
                            value={pwDraft}
                            onChange={(e) => setPwDraft(e.target.value)}
                            placeholder="New password"
                            className="h-8 w-28 rounded-lg border border-[#06214c] bg-white px-2 text-[11px] outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => handleSaveStaffPassword(member)}
                            className="h-8 px-2.5 rounded-lg bg-[#06214c] text-white text-[11px] font-semibold cursor-pointer"
                          >
                            Save
                          </button>
                        </div>
                      ) : (
                        canManageRbac && (
                          <button
                            type="button"
                            onClick={() => {
                              setEditingPwId(member.id);
                              setPwDraft(member.password ?? "");
                            }}
                            title="Set or change staff login password"
                            className="h-8 px-2.5 rounded-lg border border-[#dfd6c7] bg-white hover:border-[#06214c] text-[#06214c] text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <KeyRound className="h-3 w-3 text-[#c58800]" />
                            Password
                          </button>
                        )
                      )}

                      {canManageRbac && member.role !== "super_admin" && (
                        <button
                          type="button"
                          onClick={() =>
                            setEditingPermsId(isPermsOpen ? null : member.id)
                          }
                          className={`h-8 px-2.5 rounded-lg border text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer ${
                            isPermsOpen
                              ? "border-[#234d8c] bg-[#234d8c] text-white"
                              : "border-[#dfd6c7] bg-white hover:border-[#234d8c] text-[#06214c]"
                          }`}
                        >
                          <SlidersHorizontal className="h-3 w-3" />
                          Permissions
                        </button>
                      )}

                      <select
                        disabled={!canManageRbac}
                        value={member.role}
                        onChange={(e) =>
                          handleRoleChange(member, e.target.value as CrmRoleId)
                        }
                        aria-label={`Role for ${member.name}`}
                        className="h-8 rounded-lg border border-[#dfd6c7] bg-white px-2 text-xs font-semibold text-[#06214c] outline-none disabled:opacity-60"
                      >
                        {(Object.keys(ROLE_META) as CrmRoleId[]).map((r) => (
                          <option key={r} value={r}>
                            {ROLE_META[r].label}
                          </option>
                        ))}
                      </select>

                      {isSuperAdmin && !isCurrent && member.active && (
                        <button
                          type="button"
                          onClick={() => onSwitchStaff(member)}
                          className="h-8 px-3 rounded-lg bg-[#234d8c] hover:bg-[#1b3d70] text-white text-[11px] font-semibold cursor-pointer transition-colors"
                        >
                          Act As User
                        </button>
                      )}

                      {canManageRbac && !isCurrent && (
                        <button
                          type="button"
                          onClick={() => handleToggleActive(member)}
                          className={`h-8 px-2.5 rounded-lg border text-[11px] font-semibold cursor-pointer ${
                            member.active
                              ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                              : "border-rose-200 bg-rose-50 text-rose-700"
                          }`}
                        >
                          {member.active ? "Active" : "Suspended"}
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Admin Per-User Custom Permission Designer */}
                  {canManageRbac &&
                    isPermsOpen &&
                    member.role !== "super_admin" && (
                      <div className="rounded-xl border border-[#dfd6c7] bg-white p-3.5 flex flex-col gap-2.5">
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#efe7da] pb-2">
                          <div>
                            <p className="text-xs font-bold text-[#06214c]">
                              Custom Permissions for {member.name}
                            </p>
                            <p className="text-[10.5px] text-[#5a6270]">
                              Tap actions to allow or restrict modules for this
                              user.
                            </p>
                          </div>
                          {customCount > 0 && (
                            <button
                              type="button"
                              onClick={() =>
                                handleResetUserPermissions(member)
                              }
                              className="h-7 px-2.5 rounded-lg border border-[#dfd6c7] bg-[#faf7f2] hover:border-[#06214c] text-[#06214c] text-[10.5px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                            >
                              <RotateCcw className="h-3 w-3 text-[#c58800]" />
                              Reset Role Default
                            </button>
                          )}
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {ALL_MODULES.map((m) => {
                            const allowedActions = getMemberModuleActions(
                              member,
                              m.id
                            );
                            const available = MODULE_AVAILABLE_ACTIONS[m.id];
                            return (
                              <div
                                key={m.id}
                                className="rounded-lg border border-[#efe7da] bg-[#faf7f2]/60 px-2.5 py-2 flex items-center justify-between gap-2"
                              >
                                <span className="text-[11px] font-bold text-[#06214c] truncate">
                                  {m.label}
                                </span>
                                <div className="flex flex-wrap items-center gap-1">
                                  {available.map((act) => {
                                    const active = allowedActions.includes(act);
                                    return (
                                      <button
                                        key={act}
                                        type="button"
                                        onClick={() =>
                                          handleToggleUserPermission(
                                            member,
                                            m.id,
                                            act
                                          )
                                        }
                                        className={`h-6 px-2 rounded-md text-[10px] font-bold capitalize inline-flex items-center gap-0.5 cursor-pointer transition-colors ${
                                          active
                                            ? "bg-[#06214c] text-[#f5b700]"
                                            : "bg-white border border-[#dfd6c7] text-[#64748b] hover:border-[#06214c]"
                                        }`}
                                      >
                                        {active && (
                                          <Check className="h-2.5 w-2.5" />
                                        )}
                                        {act}
                                      </button>
                                    );
                                  })}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Add Staff Account (Super Admin Only) */}
        <form
          onSubmit={handleAddStaff}
          className="lg:col-span-5 rounded-2xl border border-[#dfd6c7] bg-white p-5 sm:p-6 shadow-2xs flex flex-col gap-3.5"
        >
          <h2 className="font-display text-lg font-semibold text-[#06214c]">
            Add Staff Account
          </h2>
          <p className="text-xs text-[#5a6270]">
            {canManageRbac
              ? "Assign least-privilege operational roles for team members."
              : "Only Super Admin can add or modify staff role assignments."}
          </p>

          <input
            type="text"
            required
            disabled={!canManageRbac}
            placeholder="Staff Full Name"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            className="h-10 rounded-xl border border-[#dfd6c7] bg-[#faf7f2] px-3 text-xs outline-none focus:border-[#06214c] disabled:opacity-50"
          />
          <input
            type="email"
            required
            disabled={!canManageRbac}
            placeholder="Login ID / Email (e.g. ops@radhatravel.in)"
            value={newEmail}
            onChange={(e) => setNewEmail(e.target.value)}
            className="h-10 rounded-xl border border-[#dfd6c7] bg-[#faf7f2] px-3 text-xs outline-none focus:border-[#06214c] disabled:opacity-50"
          />
          <div className="relative">
            <input
              type={showNewPassword ? "text" : "password"}
              required
              minLength={4}
              disabled={!canManageRbac}
              placeholder="Login Password (min 4 chars)"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="h-10 w-full rounded-xl border border-[#dfd6c7] bg-[#faf7f2] pl-3 pr-9 text-xs outline-none focus:border-[#06214c] disabled:opacity-50"
            />
            <button
              type="button"
              onClick={() => setShowNewPassword((p) => !p)}
              aria-label={showNewPassword ? "Hide password" : "Show password"}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#5a6270] hover:text-[#06214c] cursor-pointer"
            >
              {showNewPassword ? (
                <EyeOff className="h-4 w-4" />
              ) : (
                <Eye className="h-4 w-4" />
              )}
            </button>
          </div>
          <select
            disabled={!canManageRbac}
            value={newRole}
            onChange={(e) => setNewRole(e.target.value as CrmRoleId)}
            className="h-10 rounded-xl border border-[#dfd6c7] bg-[#faf7f2] px-3 text-xs font-semibold text-[#06214c] outline-none disabled:opacity-50"
          >
            {(Object.keys(ROLE_META) as CrmRoleId[]).map((r) => (
              <option key={r} value={r}>
                {ROLE_META[r].label}
              </option>
            ))}
          </select>

          <button
            type="submit"
            disabled={!canManageRbac}
            className="h-10 rounded-xl bg-[#06214c] hover:bg-[#041633] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
          >
            <Plus className="h-3.5 w-3.5 text-[#f5b700]" />
            Create Staff Member
          </button>
        </form>
      </div>

      {/* RBAC Permission Matrix: Editable by Super Admin */}
      <div className="rounded-2xl border border-[#dfd6c7] bg-white p-4 sm:p-6 shadow-2xs flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-base sm:text-lg font-semibold text-[#06214c] flex items-center gap-2">
              <ShieldCheck className="h-4.5 w-4.5 text-[#c58800]" />
              Role-Based Permission Matrix
            </h2>
            <p className="text-xs text-[#5a6270] mt-0.5">
              {canManageRbac
                ? "Click any permission badge below to toggle role defaults, or use Permissions on a user above for individual overrides."
                : "Default permission matrix enforced across the CRM."}
            </p>
          </div>

          {canManageRbac && (
            <button
              type="button"
              onClick={handleResetRoleMatrix}
              className="h-8 px-3 rounded-lg border border-[#dfd6c7] bg-[#faf7f2] hover:border-[#06214c] text-[#06214c] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5 text-[#c58800]" />
              Reset Role Defaults
            </button>
          )}
        </div>

        <div className="md:hidden grid grid-cols-1 gap-2.5">
          {(Object.keys(ROLE_META) as CrmRoleId[]).map((roleKey) => {
            const lockedRole = !canManageRbac || roleKey === "super_admin";
            return (
              <div
                key={roleKey}
                className="rounded-xl border border-[#efe7da] bg-[#faf7f2]/70 p-3 flex flex-col gap-2"
              >
                <p className="text-xs font-bold text-[#06214c]">
                  {ROLE_META[roleKey].label}
                </p>
                <div className="flex flex-col gap-1.5">
                  {ALL_MODULES.map((m) => {
                    const perms = roleMatrix[roleKey]?.[m.id] ?? [];
                    const available = MODULE_AVAILABLE_ACTIONS[m.id];
                    if (lockedRole && perms.length === 0) return null;
                    return (
                      <div
                        key={m.id}
                        className="rounded-lg bg-white border border-[#efe7da] px-2.5 py-1.5 flex items-center justify-between gap-2"
                      >
                        <span className="text-[11px] font-semibold text-[#06214c]">
                          {m.label}
                        </span>
                        <div className="flex flex-wrap items-center gap-1">
                          {lockedRole ? (
                            <span className="text-[10.5px] font-semibold text-[#c58800]">
                              {perms.join(", ")}
                            </span>
                          ) : (
                            available.map((act) => {
                              const active = perms.includes(act);
                              return (
                                <button
                                  key={act}
                                  type="button"
                                  onClick={() =>
                                    handleToggleRoleMatrixAction(
                                      roleKey,
                                      m.id,
                                      act
                                    )
                                  }
                                  className={`h-5 px-1.5 rounded text-[9.5px] font-bold capitalize cursor-pointer ${
                                    active
                                      ? "bg-[#06214c] text-[#f5b700]"
                                      : "bg-slate-100 text-slate-400"
                                  }`}
                                >
                                  {act}
                                </button>
                              );
                            })
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>

        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#faf7f2] border-b border-[#dfd6c7] text-[11px] font-bold uppercase tracking-wider text-[#5a6270]">
                <th className="px-3 py-2.5">Role</th>
                {ALL_MODULES.map((m) => (
                  <th key={m.id} className="px-2.5 py-2.5">
                    {m.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#efe7da]">
              {(Object.keys(ROLE_META) as CrmRoleId[]).map((roleKey) => {
                const lockedRole = !canManageRbac || roleKey === "super_admin";
                return (
                  <tr key={roleKey}>
                    <td className="px-3 py-2.5 font-semibold text-[#06214c] whitespace-nowrap">
                      {ROLE_META[roleKey].label}
                    </td>
                    {ALL_MODULES.map((m) => {
                      const perms = roleMatrix[roleKey]?.[m.id] ?? [];
                      const available = MODULE_AVAILABLE_ACTIONS[m.id];
                      return (
                        <td key={m.id} className="px-2 py-2 align-top">
                          {lockedRole ? (
                            perms.length > 0 ? (
                              <span className="rounded-md bg-[#fef7dc] px-2 py-0.5 text-[10.5px] font-semibold text-[#06214c] whitespace-nowrap">
                                {perms.join(", ")}
                              </span>
                            ) : (
                              <span className="text-[11px] text-[#94a3b8]">
                                —
                              </span>
                            )
                          ) : (
                            <div className="flex flex-wrap gap-1 min-w-[78px]">
                              {available.map((act) => {
                                const active = perms.includes(act);
                                return (
                                  <button
                                    key={act}
                                    type="button"
                                    onClick={() =>
                                      handleToggleRoleMatrixAction(
                                        roleKey,
                                        m.id,
                                        act
                                      )
                                    }
                                    className={`h-5 px-1.5 rounded text-[9.5px] font-bold capitalize cursor-pointer transition-colors ${
                                      active
                                        ? "bg-[#06214c] text-[#f5b700]"
                                        : "bg-slate-100 text-slate-400 hover:bg-slate-200 hover:text-[#06214c]"
                                    }`}
                                  >
                                    {act}
                                  </button>
                                );
                              })}
                            </div>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

interface CrmAuditViewProps {
  auditLogs: CrmAuditLog[];
  role: CrmRoleId;
}

function toLocalDateKey(dateInput: Date | string): string {
  const d = typeof dateInput === "string" ? new Date(dateInput) : dateInput;
  if (Number.isNaN(d.getTime())) return "";
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

function formatReadableAuditDate(dateKey: string): string {
  const parts = dateKey.split("-").map(Number);
  if (parts.length !== 3) return dateKey;
  const d = new Date(parts[0], parts[1] - 1, parts[2]);
  return d.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function CrmAuditView({ auditLogs, role }: CrmAuditViewProps) {
  const canExport = hasPermission(role, "audit", "manage");
  const dateInputRef = useRef<HTMLInputElement>(null);

  const todayKey = toLocalDateKey(new Date());
  const yesterdayDate = new Date();
  yesterdayDate.setDate(yesterdayDate.getDate() - 1);
  const yesterdayKey = toLocalDateKey(yesterdayDate);

  const [dateMode, setDateMode] = useState<
    "today" | "yesterday" | "custom" | "all"
  >("today");
  const [customDate, setCustomDate] = useState<string>(todayKey);
  const [moduleFilter, setModuleFilter] = useState<"all" | CrmModule>("all");
  const [search, setSearch] = useState("");

  const activeDateKey =
    dateMode === "today"
      ? todayKey
      : dateMode === "yesterday"
        ? yesterdayKey
        : dateMode === "custom"
          ? customDate
          : "";

  const filtered = auditLogs.filter((log) => {
    if (dateMode !== "all" && toLocalDateKey(log.timestamp) !== activeDateKey) {
      return false;
    }
    if (moduleFilter !== "all" && log.module !== moduleFilter) return false;
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      log.action.toLowerCase().includes(q) ||
      log.target.toLowerCase().includes(q) ||
      log.actorName.toLowerCase().includes(q) ||
      log.details.toLowerCase().includes(q)
    );
  });

  const activeHeading =
    dateMode === "today"
      ? "Today's Activity"
      : dateMode === "yesterday"
        ? "Yesterday's Activity"
        : dateMode === "custom"
          ? `Activity · ${formatReadableAuditDate(customDate)}`
          : "All Audit Activity";

  const openDatePicker = () => {
    const el = dateInputRef.current;
    if (!el) return;
    el.focus();
    const withPicker = el as HTMLInputElement & { showPicker?: () => void };
    try {
      withPicker.showPicker?.();
    } catch {
      // Native click target fallback
    }
  };

  const handleExportCsv = () => {
    if (!canExport) return;
    const header = [
      "Timestamp",
      "Actor",
      "Role",
      "Module",
      "Action",
      "Target",
      "Details",
    ];
    const rows = filtered.map((l) => [
      l.timestamp,
      l.actorName,
      l.actorRole,
      l.module,
      l.action,
      l.target,
      `"${l.details.replace(/"/g, '""')}"`,
    ]);
    const csv = [header.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `radha-travel-audit-${activeDateKey || "all"}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex flex-col gap-4">
      {/* Date-Wise Header Bar: Active Date Summary (Left) + Yesterday / Calendar Controls (Upper Right) */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-2">
          <h2 className="font-display text-sm sm:text-base font-bold text-[#06214c]">
            {activeHeading}
          </h2>
          <span className="rounded-full bg-[#eef3fb] px-2.5 py-0.5 text-[11px] font-bold text-[#06214c]">
            {filtered.length}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setDateMode("today")}
            className={`h-8.5 px-3 rounded-full text-[11px] font-semibold transition-all cursor-pointer ${
              dateMode === "today"
                ? "bg-[#234d8c] text-white shadow-xs"
                : "bg-white border border-slate-200/90 text-slate-600 hover:border-[#234d8c]/40 hover:text-[#1f4987]"
            }`}
          >
            Today
          </button>
          <button
            type="button"
            onClick={() => setDateMode("yesterday")}
            className={`h-8.5 px-3 rounded-full text-[11px] font-semibold transition-all cursor-pointer ${
              dateMode === "yesterday"
                ? "bg-[#234d8c] text-white shadow-xs"
                : "bg-white border border-slate-200/90 text-slate-600 hover:border-[#234d8c]/40 hover:text-[#1f4987]"
            }`}
          >
            Yesterday
          </button>

          {/* Compact Calendar Date Picker */}
          <div
            onClick={openDatePicker}
            title="Pick a date from calendar"
            className={`relative h-8.5 px-3 rounded-full text-[11px] font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-all ${
              dateMode === "custom"
                ? "bg-[#234d8c] text-white shadow-xs"
                : "bg-white border border-slate-200/90 text-[#1f4987] hover:border-[#234d8c]/40"
            }`}
          >
            <Calendar
              className={`h-3.5 w-3.5 ${
                dateMode === "custom" ? "text-[#f5b700]" : "text-[#1f4987]"
              }`}
            />
            <span>
              {dateMode === "custom"
                ? formatReadableAuditDate(customDate)
                : "Calendar"}
            </span>
            <input
              ref={dateInputRef}
              type="date"
              aria-label="Filter audit logs by date"
              max={todayKey}
              value={customDate}
              onChange={(e) => {
                if (!e.target.value) return;
                setCustomDate(e.target.value);
                setDateMode("custom");
              }}
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer [&::-webkit-calendar-picker-indicator]:absolute [&::-webkit-calendar-picker-indicator]:inset-0 [&::-webkit-calendar-picker-indicator]:w-full [&::-webkit-calendar-picker-indicator]:h-full [&::-webkit-calendar-picker-indicator]:cursor-pointer"
            />
          </div>

          <button
            type="button"
            onClick={() => setDateMode("all")}
            className={`h-8.5 px-3 rounded-full text-[11px] font-semibold transition-all cursor-pointer ${
              dateMode === "all"
                ? "bg-[#234d8c] text-white shadow-xs"
                : "bg-white border border-slate-200/90 text-slate-600 hover:border-[#234d8c]/40 hover:text-[#1f4987]"
            }`}
          >
            All
          </button>
        </div>
      </div>

      {/* Search, Module Pill & Export CSV */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2 flex-1">
          <div className="relative flex-1 min-w-[200px] max-w-sm">
            <Search className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter audit action, actor, or booking..."
              className="h-10.5 w-full rounded-full border border-slate-200/80 bg-white pl-10 pr-9 text-xs text-[#06214c] placeholder:text-slate-400 shadow-[0_2px_10px_rgba(6,33,76,0.03)] outline-none focus:border-[#06214c]/40"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                aria-label="Clear audit search"
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#06214c] cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <div className="w-40">
            <StyledSelect
              value={moduleFilter}
              onChange={(val) => setModuleFilter(val as "all" | CrmModule)}
              ariaLabel="Filter module"
              icon={<Layers className="h-3.5 w-3.5 text-[#06214c]" />}
              options={[
                { value: "all", label: "All Modules" },
                ...ALL_MODULES.map((m) => ({ value: m.id, label: m.label })),
              ]}
              menuAlign="right"
              triggerClassName="h-10 rounded-full border border-slate-200/80 bg-white px-3.5 text-xs font-semibold text-[#06214c] shadow-[0_2px_10px_rgba(6,33,76,0.025)]"
            />
          </div>
        </div>

        {canExport && (
          <button
            type="button"
            onClick={handleExportCsv}
            className="h-10 px-4 rounded-full bg-[#234d8c] hover:bg-[#1b3d70] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer shadow-xs transition-colors"
          >
            <Download className="h-3.5 w-3.5 text-[#f5b700]" />
            Export Audit CSV
          </button>
        )}
      </div>

      {/* Empty Date State */}
      {filtered.length === 0 && (
        <div className="rounded-[24px] bg-white border border-slate-100 p-6 text-center shadow-[0_6px_24px_rgba(6,33,76,0.045)] flex flex-col items-center gap-2.5">
          <p className="text-xs font-semibold text-[#06214c]">
            No activity logs found for {activeHeading.toLowerCase()}.
          </p>
          <div className="flex items-center gap-2">
            {dateMode === "today" && (
              <button
                type="button"
                onClick={() => setDateMode("yesterday")}
                className="h-8.5 px-3.5 rounded-full bg-[#eef3fb] hover:bg-[#dce6f7] text-[#06214c] text-xs font-semibold cursor-pointer"
              >
                Check Yesterday
              </button>
            )}
            <button
              type="button"
              onClick={() => setDateMode("all")}
              className="h-8.5 px-3.5 rounded-full border border-slate-200 text-[#06214c] text-xs font-semibold cursor-pointer hover:border-[#06214c]"
            >
              View All Logs
            </button>
          </div>
        </div>
      )}

      {/* Mobile Compact Audit Cards */}
      {filtered.length > 0 && (
        <div className="md:hidden flex flex-col gap-3">
          {filtered.map((log) => (
            <div
              key={log.id}
              className="rounded-[22px] border border-slate-100 bg-white p-4 shadow-[0_6px_24px_rgba(6,33,76,0.045)] flex flex-col gap-2 text-xs"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 min-w-0">
                  <span className="rounded-full bg-[#fef7dc] px-2.5 py-0.5 text-[10px] font-bold uppercase text-[#06214c] shrink-0">
                    {log.module}
                  </span>
                  <span className="font-mono text-[11px] font-semibold tracking-tight text-[#06214c] truncate">
                    {log.action}
                  </span>
                </div>
                <span className="font-mono text-[10.5px] text-slate-400 shrink-0">
                  {new Date(log.timestamp).toLocaleTimeString("en-IN", {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </span>
              </div>
              <p className="text-xs text-slate-700 leading-relaxed">{log.details}</p>
              <div className="flex items-center justify-between gap-2 text-[10.5px] text-slate-500 border-t border-slate-100 pt-2">
                <span className="font-semibold text-[#06214c] truncate">
                  {log.actorName} (
                  {ROLE_META[log.actorRole]?.label ?? log.actorRole})
                </span>
                <span className="font-mono text-[10.5px] text-slate-400 truncate">
                  {log.target}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Desktop Audit Table */}
      {filtered.length > 0 && (
        <div className="hidden md:block rounded-[24px] border border-slate-100 bg-white overflow-hidden shadow-[0_6px_24px_rgba(6,33,76,0.045)]">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#f4f7fb] border-b border-slate-200/70 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="px-4 py-3">Timestamp</th>
                  <th className="px-4 py-3">Actor &amp; Role</th>
                  <th className="px-4 py-3">Module</th>
                  <th className="px-4 py-3">Action / Target</th>
                  <th className="px-4 py-3">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((log) => (
                  <tr key={log.id} className="hover:bg-[#f4f7fb]/60">
                    <td className="px-4 py-3 whitespace-nowrap font-mono text-[11px] text-slate-500">
                      {new Date(log.timestamp).toLocaleString("en-IN", {
                        dateStyle: "medium",
                        timeStyle: "short",
                      })}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <p className="font-semibold text-[#06214c]">
                        {log.actorName}
                      </p>
                      <p className="text-[10.5px] text-slate-500">
                        {ROLE_META[log.actorRole]?.label ?? log.actorRole}
                      </p>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span className="rounded-full bg-[#fef7dc] px-2.5 py-0.5 text-[10.5px] font-bold uppercase text-[#06214c]">
                        {log.module}
                      </span>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <p className="font-mono text-[11px] font-semibold text-[#06214c]">{log.action}</p>
                      <p className="font-mono text-[10.5px] text-slate-500">{log.target}</p>
                    </td>
                    <td className="px-4 py-3 text-slate-700 leading-relaxed">{log.details}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
