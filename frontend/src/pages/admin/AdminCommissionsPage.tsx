import { useCallback, useEffect, useState, type FormEvent } from "react";
import AdminNav from "../../components/layout/AdminNav";

const API_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5000/api";

interface AdminCommissionRecord {
  _id: string;
  seller?: { name?: string; email?: string };
  commissionBase: number;
  commissionRate: number;
  commissionAmount: number;
  sellerEarning: number;
  status: string;
}

function AdminCommissionsPage() {
  const [rateInput, setRateInput] = useState("10");
  const [summary, setSummary] = useState({
    totalCommission: 0,
    totalSellerEarning: 0,
    totalRecords: 0,
  });
  const [commissions, setCommissions] = useState<AdminCommissionRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const fetchAll = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const [settingsRes, summaryRes, listRes] = await Promise.all([
        fetch(`${API_URL}/admin/commissions/settings`, {
          credentials: "include",
        }),
        fetch(`${API_URL}/admin/commissions/summary`, {
          credentials: "include",
        }),
        fetch(`${API_URL}/admin/commissions?limit=25`, {
          credentials: "include",
        }),
      ]);

      const settingsData = await settingsRes.json();
      const summaryData = await summaryRes.json();
      const listData = await listRes.json();

      if (settingsRes.ok && settingsData.success) {
        setRateInput(String(settingsData.data?.commissionRate ?? 10));
      }
      if (summaryRes.ok && summaryData.success) {
        setSummary(summaryData.data);
      }
      if (listRes.ok && listData.success) {
        setCommissions(listData.data.commissions || []);
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load commission data."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchAll();
  }, [fetchAll]);

  const handleUpdateRate = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    setMessage("");
    try {
      setSaving(true);
      const response = await fetch(`${API_URL}/admin/commissions/settings`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ commissionRate: Number(rateInput) }),
      });
      const result = await response.json();
      if (!response.ok || !result.success) {
        throw new Error(result.message || "Failed to update rate.");
      }
      setMessage("Global commission rate updated.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update rate.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <main className="min-h-screen bg-[#faf9f7] pb-12">
      <AdminNav />
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <h1 className="mb-6 text-2xl font-bold text-[#28231f]">
          Commission Settings & Records
        </h1>

        {error && (
          <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}
        {message && (
          <div className="mb-4 rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">
            {message}
          </div>
        )}

        <div className="mb-8 grid gap-6 lg:grid-cols-3">
          <form
            onSubmit={handleUpdateRate}
            className="rounded-2xl bg-white p-6 shadow-sm"
          >
            <h2 className="text-base font-bold text-[#28231f]">
              Global Commission Rate (%)
            </h2>
            <div className="mt-4 flex gap-3">
              <input
                type="number"
                min={0}
                max={100}
                step="0.5"
                value={rateInput}
                onChange={(e) => setRateInput(e.target.value)}
                className="w-full rounded-lg border border-gray-300 px-3.5 py-2 text-sm"
              />
              <button
                type="submit"
                disabled={saving}
                className="rounded-lg bg-[#28231f] px-4 py-2 text-sm font-semibold text-white"
              >
                {saving ? "Saving..." : "Save"}
              </button>
            </div>
          </form>

          <div className="rounded-2xl bg-[#28231f] p-6 text-white shadow-sm">
            <p className="text-xs uppercase text-gray-300">
              Total Platform Commission
            </p>
            <p className="mt-2 text-3xl font-bold">
              ৳{summary.totalCommission.toLocaleString("en-BD")}
            </p>
          </div>

          <div className="rounded-2xl bg-white p-6 shadow-sm">
            <p className="text-xs uppercase text-gray-500">
              Total Seller Earnings
            </p>
            <p className="mt-2 text-3xl font-bold text-[#28231f]">
              ৳{summary.totalSellerEarning.toLocaleString("en-BD")}
            </p>
          </div>
        </div>

        <div className="overflow-hidden rounded-2xl bg-white shadow-sm">
          {loading ? (
            <div className="p-10 text-center text-sm text-gray-500">
              Loading commissions...
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[700px] text-left text-sm">
                <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                  <tr>
                    <th className="px-6 py-3">Seller</th>
                    <th className="px-6 py-3">Base</th>
                    <th className="px-6 py-3">Rate</th>
                    <th className="px-6 py-3">Commission</th>
                    <th className="px-6 py-3">Seller Earning</th>
                    <th className="px-6 py-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {commissions.map((c) => (
                    <tr key={c._id}>
                      <td className="px-6 py-4 font-semibold">
                        {c.seller?.name || "Seller"}
                      </td>
                      <td className="px-6 py-4">
                        ৳{c.commissionBase.toLocaleString("en-BD")}
                      </td>
                      <td className="px-6 py-4">{c.commissionRate}%</td>
                      <td className="px-6 py-4">
                        ৳{c.commissionAmount.toLocaleString("en-BD")}
                      </td>
                      <td className="px-6 py-4 font-semibold text-green-700">
                        ৳{c.sellerEarning.toLocaleString("en-BD")}
                      </td>
                      <td className="px-6 py-4 capitalize">{c.status}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}

export default AdminCommissionsPage;
