import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";

const API_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5000/api";

function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [recoverySecret, setRecoverySecret] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [showSecret, setShowSecret] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setSuccessMessage("");

    if (!email.trim()) {
      setError("Please enter your registered email address.");
      return;
    }

    if (recoverySecret.trim().length < 4) {
      setError("Recovery secret must be at least 4 characters long.");
      return;
    }

    if (newPassword.length < 8) {
      setError("New password must be at least 8 characters long.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    try {
      setLoading(true);

      const response = await fetch(`${API_URL}/auth/forgot-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim(),
          recoverySecret: recoverySecret.trim(),
          newPassword,
          confirmPassword,
        }),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Unable to reset password.");
      }

      setSuccessMessage(
        result.message || "Password reset successful. You can now sign in."
      );
      setRecoverySecret("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to reset password."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="flex min-h-[75vh] items-center justify-center bg-stone-50 px-4 py-12">
      <div className="w-full max-w-md rounded-2xl bg-white p-7 shadow-sm sm:p-10">
        <div className="mb-8 text-center">
          <Link
            to="/"
            className="text-3xl font-bold tracking-[0.2em] text-stone-900"
          >
            BONGORA
          </Link>

          <p className="mt-2 text-xs uppercase tracking-[0.25em] text-stone-500">
            Account Recovery
          </p>

          <h1 className="mt-7 text-2xl font-semibold text-stone-900">
            Reset Your Password
          </h1>

          <p className="mt-2 text-sm text-stone-500">
            Enter your registered email and recovery secret to set a new
            password. Works for Customer, Seller, and Admin accounts.
          </p>
        </div>

        {error && (
          <div
            role="alert"
            className="mb-5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
          >
            {error}
          </div>
        )}

        {successMessage && (
          <div
            role="status"
            className="mb-5 rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700"
          >
            <p>{successMessage}</p>
            <Link
              to="/login"
              className="mt-2 inline-block font-semibold underline underline-offset-4"
            >
              Go to Sign In →
            </Link>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label
              htmlFor="recovery-email"
              className="mb-2 block text-sm font-medium text-stone-700"
            >
              Registered Email
            </label>
            <input
              id="recovery-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter your email"
              autoComplete="email"
              required
              className="w-full rounded-lg border border-stone-300 px-4 py-3 text-sm outline-none transition focus:border-stone-900"
            />
          </div>

          <div>
            <div className="mb-2 flex items-center justify-between">
              <label
                htmlFor="recovery-secret"
                className="block text-sm font-medium text-stone-700"
              >
                Recovery Secret
              </label>
              <button
                type="button"
                onClick={() => setShowSecret((prev) => !prev)}
                className="text-xs font-medium text-stone-500 hover:text-stone-900"
              >
                {showSecret ? "Hide" : "Show"}
              </button>
            </div>
            <input
              id="recovery-secret"
              type={showSecret ? "text" : "password"}
              value={recoverySecret}
              onChange={(e) => setRecoverySecret(e.target.value)}
              placeholder="Enter your recovery phrase"
              minLength={4}
              required
              className="w-full rounded-lg border border-stone-300 px-4 py-3 text-sm outline-none transition focus:border-stone-900"
            />
          </div>

          <div>
            <div className="mb-2 flex items-center justify-between">
              <label
                htmlFor="new-password"
                className="block text-sm font-medium text-stone-700"
              >
                New Password
              </label>
              <button
                type="button"
                onClick={() => setShowNewPassword((prev) => !prev)}
                className="text-xs font-medium text-stone-500 hover:text-stone-900"
              >
                {showNewPassword ? "Hide" : "Show"}
              </button>
            </div>
            <input
              id="new-password"
              type={showNewPassword ? "text" : "password"}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Minimum 8 characters"
              autoComplete="new-password"
              minLength={8}
              required
              className="w-full rounded-lg border border-stone-300 px-4 py-3 text-sm outline-none transition focus:border-stone-900"
            />
          </div>

          <div>
            <div className="mb-2 flex items-center justify-between">
              <label
                htmlFor="confirm-new-password"
                className="block text-sm font-medium text-stone-700"
              >
                Confirm New Password
              </label>
              <button
                type="button"
                onClick={() => setShowConfirmPassword((prev) => !prev)}
                className="text-xs font-medium text-stone-500 hover:text-stone-900"
              >
                {showConfirmPassword ? "Hide" : "Show"}
              </button>
            </div>
            <input
              id="confirm-new-password"
              type={showConfirmPassword ? "text" : "password"}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Confirm your new password"
              autoComplete="new-password"
              minLength={8}
              required
              className="w-full rounded-lg border border-stone-300 px-4 py-3 text-sm outline-none transition focus:border-stone-900"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-full bg-stone-900 px-5 py-3 text-sm font-semibold text-white transition hover:bg-stone-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? "Resetting Password..." : "Reset Password"}
          </button>
        </form>

        <p className="mt-7 text-center text-sm text-stone-600">
          Remembered your password?{" "}
          <Link
            to="/login"
            className="font-semibold text-stone-900 underline underline-offset-4"
          >
            Back to Sign In
          </Link>
        </p>
      </div>
    </section>
  );
}

export default ForgotPasswordPage;
