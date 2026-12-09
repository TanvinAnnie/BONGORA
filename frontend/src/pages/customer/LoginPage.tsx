
import { useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth, type AuthUser } from "../../context/AuthContext";

const API_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5000/api";

interface LoginResponse {
  success: boolean;
  message: string;
  data?: AuthUser;
}

function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { refreshUser } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleLogin = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    try {
      setLoading(true);
      setError("");

      const response = await fetch(`${API_URL}/auth/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify({
          email: email.trim(),
          password,
        }),
      });

      const result: LoginResponse = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Login failed");
      }

      const authenticatedUser = (await refreshUser()) ?? result.data;
      window.dispatchEvent(new Event("bongora:customer-data-changed"));

      const from = (location.state as { from?: string } | null)?.from;

      if (authenticatedUser?.role === "admin") {
        navigate("/admin/dashboard");
      } else if (authenticatedUser?.role === "seller") {
        navigate("/seller/dashboard");
      } else if (from && from !== "/login" && from !== "/register") {
        navigate(from);
      } else {
        navigate("/dashboard");
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="flex min-h-[70vh] items-center justify-center bg-stone-50 px-4 py-12">
      <div className="w-full max-w-md rounded-2xl bg-white p-7 shadow-sm sm:p-10">
        <div className="mb-8 text-center">
          <Link
            to="/"
            className="text-3xl font-bold tracking-[0.2em] text-stone-900"
          >
            BONGORA
          </Link>

          <p className="mt-2 text-xs uppercase tracking-[0.25em] text-stone-500">
            Fashion Marketplace
          </p>

          <h1 className="mt-8 text-2xl font-semibold text-stone-900">
            Welcome Back
          </h1>

          <p className="mt-2 text-sm text-stone-500">
            Sign in to continue shopping with BONGORA.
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

        <form onSubmit={handleLogin} className="space-y-5">
          <div>
            <label
              htmlFor="email"
              className="mb-2 block text-sm font-medium text-stone-700"
            >
              Email Address
            </label>

            <input
              id="email"
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="Enter your email"
              autoComplete="email"
              required
              className="w-full rounded-lg border border-stone-300 px-4 py-3 text-sm outline-none transition focus:border-stone-900"
            />
          </div>

          <div>
            <label
              htmlFor="password"
              className="mb-2 block text-sm font-medium text-stone-700"
            >
              Password
            </label>

            <input
              id="password"
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="Enter your password"
              autoComplete="current-password"
              required
              className="w-full rounded-lg border border-stone-300 px-4 py-3 text-sm outline-none transition focus:border-stone-900"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-full bg-stone-900 px-5 py-3 text-sm font-semibold text-white transition hover:bg-stone-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? "Signing In..." : "Sign In"}
          </button>
        </form>

        <p className="mt-7 text-center text-sm text-stone-600">
          Don't have an account?{" "}
          <Link
            to="/register"
            className="font-semibold text-stone-900 underline underline-offset-4"
          >
            Create Account
          </Link>
        </p>
      </div>
    </section>
  );
}

export default LoginPage;
