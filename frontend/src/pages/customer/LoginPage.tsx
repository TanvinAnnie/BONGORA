import { useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth, type AuthUser } from "../../context/AuthContext";
import loginVisual from "../../assets/login-bangla-fashion.jpg";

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
  const [showPassword, setShowPassword] = useState(false);
  const [visualError, setVisualError] = useState(false);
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
    <section className="min-h-[82vh] bg-[#faf6f0] px-4 py-8 sm:px-6 sm:py-12 lg:flex lg:items-center lg:justify-center lg:px-8">
      <div className="mx-auto grid w-full max-w-5xl overflow-hidden rounded-2xl border border-[#eee5d8] bg-white shadow-sm lg:grid-cols-2">
        {/* Left Side — Fashion Visual Section */}
        <div className="relative hidden min-h-[580px] flex-col justify-between overflow-hidden bg-[#f4ebe0] p-10 lg:flex">
          {!visualError && (
            <img
              src={loginVisual}
              alt="Curated Bangladeshi handloom Jamdani saree, Panjabi, and boutique textiles"
              onError={() => setVisualError(true)}
              className="absolute inset-0 h-full w-full object-cover object-center"
            />
          )}

          <div className="absolute inset-0 bg-gradient-to-t from-[#24211e]/85 via-[#24211e]/40 to-[#24211e]/25" />

          <div className="relative z-10">
            <Link
              to="/"
              className="inline-block text-2xl font-black tracking-[0.22em] text-white"
            >
              BONGORA
            </Link>
            <p className="mt-1 text-[10px] font-medium uppercase tracking-[0.3em] text-white/80">
              Fashion Marketplace
            </p>
          </div>

          <div className="relative z-10 max-w-sm">
            <span className="inline-block border-b-2 border-[#c96a2b] pb-1.5 text-[11px] font-semibold uppercase tracking-[0.22em] text-[#f3c6a5]">
              Curated Apparel &amp; Stores
            </span>

            <h2 className="mt-5 font-serif text-4xl leading-tight text-white">
              Discover Your Style.
            </h2>

            <p className="mt-3 text-sm leading-6 text-white/85">
              Explore fashion, find your favorites, and shop from trusted
              stores.
            </p>
          </div>
        </div>

        {/* Right Side — Login Form */}
        <div className="flex flex-col justify-center p-7 sm:p-10 lg:p-12">
          <div className="mb-8 text-center lg:text-left">
            <Link
              to="/"
              className="text-2xl font-black tracking-[0.22em] text-[#24211e] lg:hidden"
            >
              BONGORA
            </Link>
            <p className="mt-1 text-[10px] font-medium uppercase tracking-[0.28em] text-[#9a4d1a] lg:hidden">
              Fashion Marketplace
            </p>

            <h1 className="mt-6 font-serif text-3xl font-normal text-[#24211e] lg:mt-0">
              Welcome Back
            </h1>

            <p className="mt-2 text-sm text-[#6c6259]">
              Sign in to continue your fashion journey.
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
                className="mb-2 block text-sm font-medium text-[#24211e]"
              >
                Email Address
              </label>

              <input
                id="email"
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="you@example.com"
                autoComplete="email"
                required
                className="w-full rounded-lg border border-[#dfd5c7] bg-[#fdfbf8] px-4 py-3 text-sm text-[#24211e] outline-none transition placeholder:text-gray-400 focus:border-[#c96a2b] focus:bg-white focus:ring-2 focus:ring-[#c96a2b]/15"
              />
            </div>

            <div>
              <div className="mb-2 flex items-center justify-between">
                <label
                  htmlFor="password"
                  className="block text-sm font-medium text-[#24211e]"
                >
                  Password
                </label>
                <Link
                  to="/forgot-password"
                  className="text-xs font-semibold text-[#9a4d1a] underline underline-offset-4 transition hover:text-[#c96a2b]"
                >
                  Forgot Password?
                </Link>
              </div>

              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="Enter your password"
                  autoComplete="current-password"
                  required
                  className="w-full rounded-lg border border-[#dfd5c7] bg-[#fdfbf8] px-4 py-3 pr-16 text-sm text-[#24211e] outline-none transition placeholder:text-gray-400 focus:border-[#c96a2b] focus:bg-white focus:ring-2 focus:ring-[#c96a2b]/15"
                />

                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-3 top-1/2 -translate-y-1/2 px-1.5 py-1 text-xs font-semibold text-[#6c6259] transition hover:text-[#24211e]"
                >
                  {showPassword ? "Hide" : "Show"}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-lg bg-[#c96a2b] px-5 py-3.5 text-sm font-semibold tracking-wide text-white shadow-xs transition duration-200 hover:bg-[#b2581d] focus:outline-none focus:ring-2 focus:ring-[#c96a2b]/40 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? "Signing In..." : "Sign In"}
            </button>
          </form>

          <p className="mt-7 text-center text-sm text-[#6c6259] lg:text-left">
            Don't have an account?{" "}
            <Link
              to="/register"
              className="font-semibold text-[#9a4d1a] underline underline-offset-4 transition hover:text-[#c96a2b]"
            >
              Create one.
            </Link>
          </p>
        </div>
      </div>
    </section>
  );
}

export default LoginPage;
