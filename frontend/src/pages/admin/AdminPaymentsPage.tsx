import { useCallback, useEffect, useState } from "react";
import AdminNav from "../../components/layout/AdminNav";

const API_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5000/api";

interface AdminPaymentItem {
  _id: string;
  paymentMethod: "cod" | "simulated";
  amount: number;
  status: string;
  transactionId?: string;
  order?: { orderNumber?: string; status?: string };
  customer?: { name?: string; email?: string };
}

function AdminPaymentsPage() {
  const [payments, setPayments] = useState<AdminPaymentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actingId, setActingId] = useState<string | null>(null);

  const fetchPayments = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const response = await fetch(`${API_URL}/admin/payments?limit=25`, {
        credentials: "include",
      });
      const result = await response.json();
      if (!response.ok || !result.success) {
        throw new Error(result.message || "Failed to load payments.");
      }
      setPayments(result.data.payments || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load payments.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchPayments();
  }, [fetchPayments]);

  const verifyCod = async (paymentId: string) => {
    try {
      setActingId(paymentId);
      setError("");
      const response = await fetch(
        `${API_URL}/admin/payments/${paymentId}/verify-cod`,
        { method: "PATCH", credentials: "include" }
      );
      const result = await response.json();
      if (!response.ok || !result.success) {
        throw new Error(result.message || "COD verification failed.");
      }
      await fetchPayments();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Verification failed.");
    } finally {
      setActingId(null);
    }
  };

  return (
    <main className="min-h-screen bg-[#faf9f7] pb-12">
      <AdminNav />
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <h1 className="mb-6 text-2xl font-bold text-[#28231f]">
          Payment Management
        </h1>

        {error && (
          <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        <div className="overflow-hidden rounded-2xl bg-white shadow-sm">
          {loading ? (
            <div className="p-10 text-center text-sm text-gray-500">
              Loading payments...
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[750px] text-left text-sm">
                <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                  <tr>
                    <th className="px-6 py-3">Order</th>
                    <th className="px-6 py-3">Customer</th>
                    <th className="px-6 py-3">Method</th>
                    <th className="px-6 py-3">Amount</th>
                    <th className="px-6 py-3">Status</th>
                    <th className="px-6 py-3">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {payments.map((p) => (
                    <tr key={p._id}>
                      <td className="px-6 py-4 font-semibold">
                        {p.order?.orderNumber || "—"}
                      </td>
                      <td className="px-6 py-4 text-gray-600">
                        {p.customer?.name || "Customer"}
                      </td>
                      <td className="px-6 py-4 uppercase">{p.paymentMethod}</td>
                      <td className="px-6 py-4 font-semibold">
                        ৳{p.amount.toLocaleString("en-BD")}
                      </td>
                      <td className="px-6 py-4 capitalize">{p.status}</td>
                      <td className="px-6 py-4">
                        {p.paymentMethod === "cod" && p.status === "pending" && (
                          <button
                            type="button"
                            disabled={actingId === p._id}
                            onClick={() => void verifyCod(p._id)}
                            className="rounded-lg bg-green-600 px-3 py-1.5 text-xs font-semibold text-white"
                          >
                            Verify COD Paid
                          </button>
                        )}
                      </td>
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

export default AdminPaymentsPage;
