import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";

const API_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5000/api";

interface SellerApplication {
  _id: string;
  storeName: string;
  storeDescription: string;
  contactPhone: string;
  businessAddress: string;
  status: "pending" | "approved" | "rejected";
  rejectionReason?: string;
  createdAt: string;
}

function CustomerDashboardPage() {
  const { user, refreshUser } = useAuth();

  // Profile edit state
  const [name, setName] = useState(user?.name || "");
  const [phone, setPhone] = useState(user?.phone || "");
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileMessage, setProfileMessage] = useState("");
  const [profileError, setProfileError] = useState("");

  // Seller applications state
  const [applications, setApplications] = useState<SellerApplication[]>([]);
  const [appsLoading, setAppsLoading] = useState(true);
  const [storeName, setStoreName] = useState("");
  const [storeDescription, setStoreDescription] = useState("");
  const [contactPhone, setContactPhone] = useState("");
  const [businessAddress, setBusinessAddress] = useState("");
  const [submittingApp, setSubmittingApp] = useState(false);
  const [appMessage, setAppMessage] = useState("");
  const [appError, setAppError] = useState("");

  useEffect(() => {
    if (user) {
      setName(user.name);
      setPhone(user.phone);
    }
  }, [user]);

  const fetchApplications = useCallback(async () => {
    try {
      setAppsLoading(true);
      const response = await fetch(`${API_URL}/seller/my-applications`, {
        credentials: "include",
      });
      if (response.ok) {
        const result = await response.json();
        setApplications(result.data || []);
      }
    } finally {
      setAppsLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchApplications();
  }, [fetchApplications]);

  const handleProfileUpdate = async (event: FormEvent) => {
    event.preventDefault();
    setProfileMessage("");
    setProfileError("");

    try {
      setSavingProfile(true);
      const response = await fetch(`${API_URL}/auth/me`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          name: name.trim(),
          phone: phone.trim(),
        }),
      });

      const result = await response.json();
      if (!response.ok || !result.success) {
        throw new Error(result.message || "Failed to update profile.");
      }

      await refreshUser();
      setProfileMessage("Profile updated successfully.");
    } catch (err) {
      setProfileError(
        err instanceof Error ? err.message : "Failed to update profile."
      );
    } finally {
      setSavingProfile(false);
    }
  };

  const handleSellerApply = async (event: FormEvent) => {
    event.preventDefault();
    setAppMessage("");
    setAppError("");

    try {
      setSubmittingApp(true);
      const response = await fetch(`${API_URL}/seller/apply`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          storeName: storeName.trim(),
          storeDescription: storeDescription.trim(),
          contactPhone: contactPhone.trim(),
          businessAddress: businessAddress.trim(),
        }),
      });

      const result = await response.json();
      if (!response.ok || !result.success) {
        throw new Error(result.message || "Failed to submit application.");
      }

      setStoreName("");
      setStoreDescription("");
      setContactPhone("");
      setBusinessAddress("");
      setAppMessage("Seller application submitted! Awaiting admin review.");
      await fetchApplications();
    } catch (err) {
      setAppError(
        err instanceof Error ? err.message : "Failed to submit application."
      );
    } finally {
      setSubmittingApp(false);
    }
  };

  const hasPendingApplication = applications.some(
    (app) => app.status === "pending"
  );

  const quickLinks = [
    { title: "My Orders", desc: "Track and manage your purchases", to: "/orders" },
    { title: "Shopping Cart", desc: "Review items ready for checkout", to: "/cart" },
    { title: "My Wishlist", desc: "Saved clothing & fashion items", to: "/wishlist" },
    { title: "Saved Addresses", desc: "Manage delivery locations", to: "/addresses" },
    { title: "My Returns", desc: "Track return & refund requests", to: "/returns" },
    { title: "Notifications", desc: "Order & account alerts", to: "/notifications" },
    { title: "Account Security", desc: "Update password & recovery secret", to: "/account-security" },
  ];

  return (
    <main className="min-h-screen bg-[#faf9f7] px-4 py-10 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-6xl space-y-8">
        {/* Header */}
        <div className="rounded-2xl bg-[#28231f] p-6 text-white shadow-sm sm:p-8">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#d6c3b1]">
            CUSTOMER DASHBOARD
          </p>
          <h1 className="mt-2 text-2xl font-bold sm:text-3xl">
            Welcome, {user?.name}
          </h1>
          <p className="mt-1 text-sm text-gray-300">{user?.email}</p>
        </div>

        {/* Quick Links */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {quickLinks.map((link) => (
            <Link
              key={link.to}
              to={link.to}
              className="rounded-xl border border-gray-100 bg-white p-5 shadow-sm transition hover:border-[#92765f]/50 hover:shadow-md"
            >
              <h2 className="text-base font-bold text-[#28231f]">{link.title}</h2>
              <p className="mt-1 text-sm text-gray-500">{link.desc}</p>
            </Link>
          ))}
        </div>

        <div className="grid gap-8 lg:grid-cols-2">
          {/* Profile Settings */}
          <section className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-bold text-[#28231f]">Profile Details</h2>
            <p className="mt-1 text-sm text-gray-500">
              Update your account name and contact phone number.
            </p>

            {profileError && (
              <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-700">
                {profileError}
              </div>
            )}
            {profileMessage && (
              <div className="mt-4 rounded-lg border border-green-200 bg-green-50 px-4 py-2.5 text-sm text-green-700">
                {profileMessage}
              </div>
            )}

            <form onSubmit={handleProfileUpdate} className="mt-5 space-y-4">
              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700">
                  Full Name
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  minLength={2}
                  className="w-full rounded-lg border border-gray-300 px-3.5 py-2.5 text-sm outline-none focus:border-[#28231f]"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700">
                  Phone Number
                </label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  required
                  className="w-full rounded-lg border border-gray-300 px-3.5 py-2.5 text-sm outline-none focus:border-[#28231f]"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700">
                  Email Address
                </label>
                <input
                  type="email"
                  value={user?.email || ""}
                  disabled
                  className="w-full rounded-lg border border-gray-200 bg-gray-50 px-3.5 py-2.5 text-sm text-gray-500"
                />
              </div>

              <button
                type="submit"
                disabled={savingProfile}
                className="rounded-lg bg-[#28231f] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#44382f] disabled:opacity-60"
              >
                {savingProfile ? "Saving..." : "Save Profile"}
              </button>
            </form>
          </section>

          {/* Become a Seller */}
          <section className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-bold text-[#28231f]">
              Become a Seller on BONGORA
            </h2>
            <p className="mt-1 text-sm text-gray-500">
              Apply to open your own clothing store on the marketplace.
            </p>

            {user?.role === "customer" && !hasPendingApplication && (
              <form onSubmit={handleSellerApply} className="mt-5 space-y-4">
                {appError && (
                  <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-700">
                    {appError}
                  </div>
                )}
                {appMessage && (
                  <div className="rounded-lg border border-green-200 bg-green-50 px-4 py-2.5 text-sm text-green-700">
                    {appMessage}
                  </div>
                )}

                <div>
                  <label className="mb-1.5 block text-sm font-medium text-gray-700">
                    Store Name
                  </label>
                  <input
                    type="text"
                    value={storeName}
                    onChange={(e) => setStoreName(e.target.value)}
                    required
                    minLength={2}
                    placeholder="e.g. Dhaka Loom Studio"
                    className="w-full rounded-lg border border-gray-300 px-3.5 py-2.5 text-sm outline-none focus:border-[#28231f]"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-medium text-gray-700">
                    Store Description
                  </label>
                  <textarea
                    rows={3}
                    value={storeDescription}
                    onChange={(e) => setStoreDescription(e.target.value)}
                    required
                    minLength={10}
                    placeholder="Describe your clothing brand and products..."
                    className="w-full rounded-lg border border-gray-300 px-3.5 py-2.5 text-sm outline-none focus:border-[#28231f]"
                  />
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-sm font-medium text-gray-700">
                      Contact Phone
                    </label>
                    <input
                      type="tel"
                      value={contactPhone}
                      onChange={(e) => setContactPhone(e.target.value)}
                      required
                      placeholder="01XXXXXXXXX"
                      className="w-full rounded-lg border border-gray-300 px-3.5 py-2.5 text-sm outline-none focus:border-[#28231f]"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-sm font-medium text-gray-700">
                      Business Address
                    </label>
                    <input
                      type="text"
                      value={businessAddress}
                      onChange={(e) => setBusinessAddress(e.target.value)}
                      required
                      minLength={5}
                      placeholder="Mirpur, Dhaka"
                      className="w-full rounded-lg border border-gray-300 px-3.5 py-2.5 text-sm outline-none focus:border-[#28231f]"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submittingApp}
                  className="rounded-lg bg-[#92765f] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#725b49] disabled:opacity-60"
                >
                  {submittingApp ? "Submitting..." : "Submit Seller Application"}
                </button>
              </form>
            )}

            {/* Application History */}
            <div className="mt-6 border-t border-gray-100 pt-5">
              <h3 className="text-sm font-bold text-[#28231f]">
                Your Seller Applications
              </h3>

              {appsLoading ? (
                <p className="mt-3 text-sm text-gray-500">Loading applications...</p>
              ) : applications.length === 0 ? (
                <p className="mt-3 text-sm text-gray-500">
                  No seller applications submitted yet.
                </p>
              ) : (
                <div className="mt-3 space-y-3">
                  {applications.map((app) => (
                    <div
                      key={app._id}
                      className="rounded-xl border border-gray-100 bg-[#faf9f7] p-4"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="font-semibold text-[#28231f]">
                          {app.storeName}
                        </p>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
                            app.status === "approved"
                              ? "bg-green-100 text-green-700"
                              : app.status === "rejected"
                              ? "bg-red-100 text-red-700"
                              : "bg-yellow-100 text-yellow-700"
                          }`}
                        >
                          {app.status}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-gray-500">
                        Submitted on {new Date(app.createdAt).toLocaleDateString("en-BD")}
                      </p>
                      {app.rejectionReason && (
                        <p className="mt-2 text-xs text-red-600">
                          Rejection reason: {app.rejectionReason}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}

export default CustomerDashboardPage;
