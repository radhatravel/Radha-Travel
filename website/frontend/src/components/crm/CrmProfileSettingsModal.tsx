import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import {
  Camera,
  Check,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  ShieldCheck,
  Trash2,
  User,
  X,
} from "lucide-react";
import {
  ROLE_META,
  type CrmRoleId,
  type CrmStaffMember,
} from "../../data/crmStore";
import { StyledSelect } from "./StyledSelect";

interface CrmProfileSettingsModalProps {
  open: boolean;
  activeUser: CrmStaffMember;
  staff: CrmStaffMember[];
  onClose: () => void;
  onSaveProfile: (payload: {
    targetStaffId: string;
    name: string;
    avatarUrl?: string;
    role: CrmRoleId;
    newPassword?: string;
  }) => void;
}

const ROLE_OPTIONS: { value: CrmRoleId; label: string }[] = (
  Object.keys(ROLE_META) as CrmRoleId[]
).map((roleId) => ({
  value: roleId,
  label: ROLE_META[roleId].label,
}));

function getInitials(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "RT";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

async function compressAvatarFile(file: File): Promise<string> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(new Error("Could not read selected image."));
    reader.readAsDataURL(file);
  });

  return await new Promise<string>((resolve) => {
    const img = new Image();
    img.onload = () => {
      const size = 256;
      const canvas = document.createElement("canvas");
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        resolve(dataUrl);
        return;
      }
      const minSide = Math.min(img.width, img.height);
      const sx = (img.width - minSide) / 2;
      const sy = (img.height - minSide) / 2;
      ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
      resolve(canvas.toDataURL("image/jpeg", 0.85));
    };
    img.onerror = () => resolve(dataUrl);
    img.src = dataUrl;
  });
}

export function CrmProfileSettingsModal({
  open,
  activeUser,
  staff,
  onClose,
  onSaveProfile,
}: CrmProfileSettingsModalProps) {
  const isSuperAdmin = activeUser.role === "super_admin";
  const [selectedStaffId, setSelectedStaffId] = useState(activeUser.id);
  const targetMember =
    staff.find((s) => s.id === selectedStaffId) ?? activeUser;

  const [name, setName] = useState(targetMember.name);
  const [avatarUrl, setAvatarUrl] = useState<string | undefined>(
    targetMember.avatarUrl
  );
  const [role, setRole] = useState<CrmRoleId>(targetMember.role);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showCurrentPw, setShowCurrentPw] = useState(false);
  const [showNewPw, setShowNewPw] = useState(false);
  const [error, setError] = useState("");

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    setSelectedStaffId(activeUser.id);
    setName(activeUser.name);
    setAvatarUrl(activeUser.avatarUrl);
    setRole(activeUser.role);
    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
    setShowCurrentPw(false);
    setShowNewPw(false);
    setError("");
  }, [open, activeUser]);

  const handleSelectAccount = (nextId: string) => {
    const member = staff.find((s) => s.id === nextId);
    if (!member) return;
    setSelectedStaffId(member.id);
    setName(member.name);
    setAvatarUrl(member.avatarUrl);
    setRole(member.role);
    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
    setError("");
  };

  if (!open) return null;

  const handlePhotoUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressAvatarFile(file);
      setAvatarUrl(compressed);
      setError("");
    } catch {
      setError("Failed to process selected image. Try a JPG or PNG photo.");
    } finally {
      e.target.value = "";
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim();
    if (!cleanName) {
      setError("Profile name is required.");
      return;
    }

    const wantsPasswordChange =
      currentPassword.trim().length > 0 ||
      newPassword.trim().length > 0 ||
      confirmPassword.trim().length > 0;

    let validatedPassword: string | undefined;
    if (wantsPasswordChange) {
      const editingSelf = targetMember.id === activeUser.id;
      if (editingSelf && targetMember.password) {
        if (currentPassword.trim() !== targetMember.password) {
          setError("Current password does not match.");
          return;
        }
      }
      if (newPassword.trim().length < 4) {
        setError("New password must be at least 4 characters.");
        return;
      }
      if (newPassword.trim() !== confirmPassword.trim()) {
        setError("New password and confirm password do not match.");
        return;
      }
      validatedPassword = newPassword.trim();
    }

    onSaveProfile({
      targetStaffId: targetMember.id,
      name: cleanName,
      avatarUrl,
      role: isSuperAdmin ? role : targetMember.role,
      newPassword: validatedPassword,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#06214c]/45 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="profile-settings-title"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-[26px] bg-white border border-slate-200/80 shadow-2xl overflow-hidden max-h-[92vh] flex flex-col"
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between gap-3 bg-[#f4f7fb]/65">
          <div>
            <h2
              id="profile-settings-title"
              className="font-display text-base font-bold text-[#06214c]"
            >
              Profile Settings
            </h2>
            <p className="text-[11px] text-slate-500">
              Update profile photo, display name, role &amp; password
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close profile settings"
            className="h-8.5 w-8.5 rounded-full bg-white border border-slate-200 text-slate-500 hover:text-[#06214c] flex items-center justify-center cursor-pointer transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form
          onSubmit={handleSubmit}
          className="p-5 overflow-y-auto flex flex-col gap-4"
        >
          {/* Super Admin Account Selector */}
          {isSuperAdmin && staff.length > 1 && (
            <div className="flex flex-col gap-1.5">
              <label className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Staff Account
              </label>
              <StyledSelect
                value={targetMember.id}
                onChange={handleSelectAccount}
                ariaLabel="Select staff account"
                fullWidth
                options={staff.map((member) => ({
                  value: member.id,
                  label: `${member.name} (${ROLE_META[member.role].label})`,
                }))}
                triggerClassName="h-10.5 w-full rounded-2xl border border-slate-200/90 bg-[#f8fafd] px-3.5 text-xs font-semibold text-[#06214c]"
              />
            </div>
          )}

          {/* Profile Image */}
          <div className="rounded-2xl border border-slate-200/80 bg-[#f8fafd] p-3.5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              {avatarUrl ? (
                <img
                  src={avatarUrl}
                  alt={name || targetMember.name}
                  className="h-14 w-14 rounded-2xl object-cover border border-slate-200 shadow-2xs shrink-0"
                />
              ) : (
                <span className="h-14 w-14 rounded-2xl bg-[#fef7dc] border border-[#f5b700]/70 text-[#06214c] font-display text-base font-bold flex items-center justify-center shrink-0">
                  {getInitials(name || targetMember.name)}
                </span>
              )}
              <div className="min-w-0">
                <p className="text-xs font-bold text-[#06214c] truncate">
                  Profile Photo
                </p>
                <p className="text-[11px] text-slate-500 font-mono truncate">
                  {targetMember.email}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handlePhotoUpload}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="h-8.5 px-3 rounded-full bg-[#234d8c] hover:bg-[#1b3d70] text-white text-[11px] font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                <Camera className="h-3.5 w-3.5 text-[#f5b700]" />
                <span>{avatarUrl ? "Change" : "Upload"}</span>
              </button>
              {avatarUrl && (
                <button
                  type="button"
                  onClick={() => setAvatarUrl(undefined)}
                  aria-label="Remove profile photo"
                  title="Remove photo"
                  className="h-8.5 w-8.5 rounded-full bg-rose-50 hover:bg-rose-100 text-rose-600 inline-flex items-center justify-center cursor-pointer transition-colors"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Profile Name */}
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="profile-name-input"
              className="text-xs font-semibold text-[#06214c]"
            >
              Profile Name
            </label>
            <div className="relative">
              <User className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input
                id="profile-name-input"
                type="text"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  setError("");
                }}
                placeholder="Enter full name"
                className="h-10.5 w-full rounded-2xl border border-slate-200 bg-white pl-10 pr-3.5 text-xs font-medium text-[#06214c] outline-none focus:border-[#06214c]"
              />
            </div>
          </div>

          {/* Set Role */}
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-[#06214c]">
                Set Role
              </label>
              {!isSuperAdmin && (
                <span className="inline-flex items-center gap-1 text-[10.5px] font-medium text-slate-400">
                  <Lock className="h-3 w-3" />
                  Managed by Super Admin
                </span>
              )}
            </div>
            {isSuperAdmin ? (
              <StyledSelect
                value={role}
                onChange={(val) => setRole(val as CrmRoleId)}
                ariaLabel="Set staff role"
                fullWidth
                icon={<ShieldCheck className="h-4 w-4 text-[#c58800]" />}
                options={ROLE_OPTIONS}
                triggerClassName="h-10.5 w-full rounded-2xl border border-slate-200 bg-white px-3.5 text-xs font-semibold text-[#06214c]"
              />
            ) : (
              <div className="h-10.5 w-full rounded-2xl border border-slate-200/80 bg-[#f8fafd] px-3.5 flex items-center gap-2 text-xs font-semibold text-slate-600">
                <ShieldCheck className="h-4 w-4 text-[#c58800]" />
                <span>{ROLE_META[targetMember.role].label}</span>
              </div>
            )}
          </div>

          {/* Change Password */}
          <div className="rounded-2xl border border-slate-200/80 bg-[#f8fafd] p-3.5 flex flex-col gap-2.5">
            <div className="flex items-center gap-1.5 text-xs font-bold text-[#06214c]">
              <KeyRound className="h-3.5 w-3.5 text-[#c58800]" />
              <span>Change Password (Optional)</span>
            </div>

            {targetMember.id === activeUser.id && (
              <div className="relative">
                <input
                  type={showCurrentPw ? "text" : "password"}
                  value={currentPassword}
                  onChange={(e) => {
                    setCurrentPassword(e.target.value);
                    setError("");
                  }}
                  placeholder="Current password"
                  autoComplete="current-password"
                  className="h-9.5 w-full rounded-xl border border-slate-200 bg-white pl-3 pr-9 text-xs text-[#06214c] outline-none focus:border-[#06214c]"
                />
                <button
                  type="button"
                  onClick={() => setShowCurrentPw((p) => !p)}
                  aria-label="Toggle current password visibility"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#06214c] cursor-pointer"
                >
                  {showCurrentPw ? (
                    <EyeOff className="h-3.5 w-3.5" />
                  ) : (
                    <Eye className="h-3.5 w-3.5" />
                  )}
                </button>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <div className="relative">
                <input
                  type={showNewPw ? "text" : "password"}
                  value={newPassword}
                  onChange={(e) => {
                    setNewPassword(e.target.value);
                    setError("");
                  }}
                  placeholder="New password (min 4)"
                  autoComplete="new-password"
                  className="h-9.5 w-full rounded-xl border border-slate-200 bg-white pl-3 pr-8 text-xs text-[#06214c] outline-none focus:border-[#06214c]"
                />
                <button
                  type="button"
                  onClick={() => setShowNewPw((p) => !p)}
                  aria-label="Toggle new password visibility"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#06214c] cursor-pointer"
                >
                  {showNewPw ? (
                    <EyeOff className="h-3.5 w-3.5" />
                  ) : (
                    <Eye className="h-3.5 w-3.5" />
                  )}
                </button>
              </div>
              <input
                type={showNewPw ? "text" : "password"}
                value={confirmPassword}
                onChange={(e) => {
                  setConfirmPassword(e.target.value);
                  setError("");
                }}
                placeholder="Confirm new password"
                autoComplete="new-password"
                className="h-9.5 w-full rounded-xl border border-slate-200 bg-white px-3 text-xs text-[#06214c] outline-none focus:border-[#06214c]"
              />
            </div>
          </div>

          {error && (
            <p className="rounded-xl bg-rose-50 border border-rose-200 px-3 py-2 text-xs font-semibold text-rose-600">
              {error}
            </p>
          )}

          {/* Footer Actions */}
          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="h-10 px-4 rounded-full border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-600 cursor-pointer transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="h-10 px-5 rounded-full bg-[#234d8c] hover:bg-[#1b3d70] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer shadow-xs transition-colors"
            >
              <Check className="h-3.5 w-3.5 text-[#f5b700]" />
              <span>Save Settings</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
