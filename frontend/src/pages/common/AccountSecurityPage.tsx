import { useState, type FormEvent } from "react";
import { useAuth } from "../../context/AuthContext";

const API_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5000/api";

function AccountSecurityPage() {
  const { user } = useAuth();

  const [secretCurrentPassword, setSecretCurrentPassword] = useState("");
  const [recoverySecret, setRecoverySecret] = useState("");
  const [savingSecret, setSavingSecret] = useState(false);
  const [secretMsg, setSecretMsg] = useState("");
  const [secretErr, setSecretErr] = useState("");

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [savingPassword, setSavingPassword] = useState(false);
  const [passwordMsg, setPasswordMsg] = useState("");
  const [passwordErr, setPasswordErr] = useState("");

  const handleSetSecret = async (e: FormEvent) => {
    e.preventDefault();
    setSecretMsg("");
    setSecretErr("");

    if (recoverySecret.trim().length < 4) {
      setSecretErr("Recovery secret must be at least 4 characters.");
      return;
    }

    try {
      setSavingSecret(true);
      const response = await fetch(`${API_URL}/auth/recovery-secret`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          currentPassword: secretCurrentPassword,
          recoverySecret: recoverySecret.trim(),
        }),
      });
      const result = await response.json();
      if (!response.ok || !result.success) {
        throw new Error(result.message || "Failed to update recovery secret.");
      }
      setSecretMsg(result.message || "Recovery secret updated.");
      setSecretCurrentPassword("");
      setRecoverySecret("");
    } catch (err) {
      setSecretErr(
        err instanceof Error ? err.message : "Failed to update recovery secret."
      );
    } finally {
      setSavingSecret(false);
    }
  };

  const handleChangePassword = async (e: FormEvent) => {
    e.preventDefault();
    setPasswordMsg("");
    setPasswordErr("");

    if (newPassword.length < 8) {
      setPasswordErr("New password must be at least 8 characters.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordErr("Passwords do not match.");
      return;
    }

    try {
      setSavingPassword(true);
      const response = await fetch(`${API_URL}/auth/change-password`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          currentPassword,
          newPassword,
          confirmPassword,
        }),
      });
      const result = await response.json();
      if (!response.ok || !result.success) {
        throw new Error(result.message || "Failed to change password.");
      }
      setPasswordMsg(result.message || "Password changed successfully.");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err) {
      setPasswordErr(
        err instanceof Error ? err.message : "Failed to change password."
      );
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <main className="min-h-screen bg-[#faf9f7] px-4 py-10 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-4xl space-y-8">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#92765f]">
            ACCOUNT SECURITY ({user?.role?.toUpperCase()})
          </p>
          <h1 className="mt-2 text-2xl font-bold text-[#28231f] sm:text-3xl">
            Password & Recovery Settings
          </h1>
        </div>

        <div className="grid gap-8 md:grid-cols-2">
          <form
            onSubmit={handleSetSecret}
            className="space-y-4 rounded-2xl border border-gray-100 bg-white p-6 shadow-sm"
          >
            <h2 className="text-lg font-bold text-[#28231f]">
              Set / Update Recovery Secret
            </h2>
            <p className="text-xs text-gray-500">
              Used to reset your password via Forgot Password without OTP or email
              links. Stored securely as a hash.
            </p>

            {secretErr && (
              <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                {secretErr}
              </div>
            )}
            {secretMsg && (
              <div className="rounded-lg border border-green-200 bg-green-50 px-3 py-2 text-xs text-green-700">
                {secretMsg}
              </div>
            )}

            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">
                Current Password
              </label>
              <input
                type="password"
                value={secretCurrentPassword}
                onChange={(e) => setSecretCurrentPassword(e.target.value)}
                required
                className="w-full rounded-lg border border-gray-300 px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">
                New Recovery Secret
              </label>
              <input
                type="password"
                value={recoverySecret}
                onChange={(e) => setRecoverySecret(e.target.value)}
                required
                minLength={4}
                placeholder="Min 4 characters"
                className="w-full rounded-lg border border-gray-300 px-3.5 py-2.5 text-sm"
              />
            </div>

            <button
              type="submit"
              disabled={savingSecret}
              className="rounded-lg bg-[#28231f] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#44382f] disabled:opacity-60"
            >
              {savingSecret ? "Saving..." : "Save Recovery Secret"}
            </button>
          </form>

          <form
            onSubmit={handleChangePassword}
            className="space-y-4 rounded-2xl border border-gray-100 bg-white p-6 shadow-sm"
          >
            <h2 className="text-lg font-bold text-[#28231f]">Change Password</h2>

            {passwordErr && (
              <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                {passwordErr}
              </div>
            )}
            {passwordMsg && (
              <div className="rounded-lg border border-green-200 bg-green-50 px-3 py-2 text-xs text-green-700">
                {passwordMsg}
              </div>
            )}

            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">
                Current Password
              </label>
              <input
                type="password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                required
                className="w-full rounded-lg border border-gray-300 px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">
                New Password
              </label>
              <input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                required
                minLength={8}
                className="w-full rounded-lg border border-gray-300 px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">
                Confirm New Password
              </label>
              <input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
                minLength={8}
                className="w-full rounded-lg border border-gray-300 px-3.5 py-2.5 text-sm"
              />
            </div>

            <button
              type="submit"
              disabled={savingPassword}
              className="rounded-lg bg-[#92765f] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#725b49] disabled:opacity-60"
            >
              {savingPassword ? "Updating..." : "Update Password"}
            </button>
          </form>
        </div>
      </div>
    </main>
  );
}

export default AccountSecurityPage;
