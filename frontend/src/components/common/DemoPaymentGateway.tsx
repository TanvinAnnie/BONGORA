import { useState } from "react";
import { Link } from "react-router-dom";

const API_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5000/api";

type ProviderOption = "bkash" | "nagad" | "card";

interface DemoPaymentGatewayProps {
  orderId: string;
  orderNumber?: string;
  amount: number;
  initialPaymentId: string;
  initialPaymentStatus?: string;
  onPaymentSuccess?: (transactionId?: string) => void;
  backToOrderUrl?: string;
}

const formatPrice = (amount: number) =>
  `৳${amount.toLocaleString("en-BD")}`;

function BkashLogo() {
  return (
    <svg
      viewBox="0 0 40 40"
      className="h-9 w-9 shrink-0"
      aria-hidden="true"
    >
      <rect width="40" height="40" rx="10" fill="#E2136E" />
      <path
        d="M11 26L19 10L24 19L30 14L23 28L18 22L11 26Z"
        fill="#FFFFFF"
      />
    </svg>
  );
}

function NagadLogo() {
  return (
    <svg
      viewBox="0 0 40 40"
      className="h-9 w-9 shrink-0"
      aria-hidden="true"
    >
      <rect width="40" height="40" rx="10" fill="#F26522" />
      <circle cx="20" cy="20" r="10" fill="#FDB913" />
      <path
        d="M20 12C24 16 25 22 20 28C16 23 16 17 20 12Z"
        fill="#ED1C24"
      />
    </svg>
  );
}

function CardLogo() {
  return (
    <svg
      viewBox="0 0 40 40"
      className="h-9 w-9 shrink-0"
      aria-hidden="true"
    >
      <rect width="40" height="40" rx="10" fill="#28231f" />
      <rect x="8" y="12" width="24" height="16" rx="2.5" fill="#faf9f7" />
      <rect x="8" y="15.5" width="24" height="3.5" fill="#c96a2b" />
      <rect x="11" y="22" width="7" height="2.5" rx="1" fill="#92765f" />
    </svg>
  );
}

function DemoPaymentGateway({
  orderId,
  orderNumber,
  amount,
  initialPaymentId,
  initialPaymentStatus = "pending",
  onPaymentSuccess,
  backToOrderUrl,
}: DemoPaymentGatewayProps) {
  const [selectedProvider, setSelectedProvider] =
    useState<ProviderOption | null>(null);
  const [currentPaymentId, setCurrentPaymentId] = useState(initialPaymentId);
  const [paymentStatus, setPaymentStatus] = useState(initialPaymentStatus);
  const [transactionId, setTransactionId] = useState("");

  // Fictional demo-only form fields (never real PIN/OTP/CVV)
  const [demoMobile, setDemoMobile] = useState("01700-000000");
  const [demoCardName, setDemoCardName] = useState("Demo Shopper");
  const [demoCardNumber, setDemoCardNumber] = useState("4242 4242 4242 4242");
  const [demoExpiry, setDemoExpiry] = useState("12/28");
  const [demoCvv, setDemoCvv] = useState("000");

  const [processing, setProcessing] = useState(false);
  const [retrying, setRetrying] = useState(false);
  const [error, setError] = useState("");

  const simulateOutcome = async (outcome: "success" | "failure") => {
    if (!currentPaymentId || processing) return;

    try {
      setProcessing(true);
      setError("");

      const response = await fetch(
        `${API_URL}/customer/payments/${currentPaymentId}/simulate`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({ outcome }),
        },
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Unable to process simulated payment.",
        );
      }

      const updatedStatus =
        result.data?.payment?.status ||
        (outcome === "success" ? "paid" : "failed");
      const txId = result.data?.payment?.transactionId || "";

      setPaymentStatus(updatedStatus);
      setTransactionId(txId);

      if (updatedStatus === "paid") {
        onPaymentSuccess?.(txId);
      } else {
        setError(
          "Simulated payment failed. You can create a new payment attempt below.",
        );
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to process simulated payment.",
      );
    } finally {
      setProcessing(false);
    }
  };

  const handleRetryPayment = async () => {
    if (!orderId || retrying) return;

    try {
      setRetrying(true);
      setError("");

      const response = await fetch(
        `${API_URL}/customer/payments/orders/${orderId}/retry`,
        {
          method: "POST",
          credentials: "include",
        },
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Unable to create a retry payment attempt.",
        );
      }

      const newPaymentId = result.data?._id;
      if (!newPaymentId) {
        throw new Error("Retry attempt did not return a payment ID.");
      }

      setCurrentPaymentId(newPaymentId);
      setPaymentStatus("pending");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to create a retry payment attempt.",
      );
    } finally {
      setRetrying(false);
    }
  };

  if (paymentStatus === "paid") {
    return (
      <div className="rounded-2xl border border-green-200 bg-green-50/70 p-6 text-left">
        <div className="flex items-center justify-between gap-2">
          <span className="rounded-full bg-green-100 px-3 py-1 text-xs font-bold uppercase tracking-wider text-green-800">
            Demo Payment Verified
          </span>
          <span className="text-xs font-semibold text-gray-500">
            {selectedProvider === "bkash"
              ? "bKash (Demo)"
              : selectedProvider === "nagad"
                ? "Nagad (Demo)"
                : selectedProvider === "card"
                  ? "Card (Demo)"
                  : "Simulated"}
          </span>
        </div>

        <h3 className="mt-4 text-xl font-bold text-[#24211e]">
          Payment Completed Successfully
        </h3>
        <p className="mt-1 text-sm text-gray-600">
          Your order payment of <strong>{formatPrice(amount)}</strong> has been
          verified by the backend.
        </p>

        {transactionId && (
          <p className="mt-3 rounded-lg bg-white px-3 py-2 text-xs text-gray-600">
            Demo Transaction ID:{" "}
            <strong className="text-[#24211e]">{transactionId}</strong>
          </p>
        )}
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-[#e7dfd6] bg-white p-5 text-left shadow-sm sm:p-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#eee9e3] pb-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-sm font-bold tracking-wider text-[#24211e]">
              BONGORA PAY
            </span>
            <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-800">
              Demo Gateway
            </span>
          </div>
          <p className="mt-1 text-xs text-gray-500">
            Order: <strong className="text-[#24211e]">{orderNumber || orderId}</strong>
          </p>
        </div>

        <div className="text-right">
          <p className="text-[11px] uppercase tracking-wider text-gray-400">
            Total Payable
          </p>
          <p className="text-xl font-bold text-[#c96a2b]">
            {formatPrice(amount)}
          </p>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700"
        >
          {error}
        </div>
      )}

      {/* Failed Payment Retry Banner */}
      {paymentStatus === "failed" ? (
        <div className="mt-5 rounded-xl border border-red-200 bg-[#fff8f7] p-5 text-center">
          <p className="text-sm font-bold text-red-700">
            Demo Payment Attempt Failed
          </p>
          <p className="mt-1 text-xs text-gray-600">
            No real money was charged. Click below to start a fresh payment
            attempt.
          </p>
          <button
            type="button"
            onClick={() => void handleRetryPayment()}
            disabled={retrying}
            className="mt-4 rounded-lg bg-[#28231f] px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-[#51463d] disabled:opacity-50"
          >
            {retrying ? "Creating New Attempt..." : "Retry Demo Payment"}
          </button>
        </div>
      ) : !selectedProvider ? (
        /* Step 1: Payment Method Selection */
        <div className="mt-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">
            Select a Demo Payment Channel
          </p>

          <div className="mt-3 grid gap-3 sm:grid-cols-3">
            <button
              type="button"
              onClick={() => setSelectedProvider("bkash")}
              className="flex items-center gap-3 rounded-xl border border-pink-200 bg-pink-50/40 p-4 text-left transition hover:border-[#E2136E] hover:bg-pink-50"
            >
              <BkashLogo />
              <div>
                <p className="text-sm font-bold text-[#24211e]">bKash</p>
                <p className="text-[11px] text-[#E2136E]">Demo Wallet</p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setSelectedProvider("nagad")}
              className="flex items-center gap-3 rounded-xl border border-orange-200 bg-orange-50/40 p-4 text-left transition hover:border-[#F26522] hover:bg-orange-50"
            >
              <NagadLogo />
              <div>
                <p className="text-sm font-bold text-[#24211e]">Nagad</p>
                <p className="text-[11px] text-[#F26522]">Demo Wallet</p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setSelectedProvider("card")}
              className="flex items-center gap-3 rounded-xl border border-gray-200 bg-[#faf9f7] p-4 text-left transition hover:border-[#28231f] hover:bg-gray-50"
            >
              <CardLogo />
              <div>
                <p className="text-sm font-bold text-[#24211e]">Card</p>
                <p className="text-[11px] text-gray-500">Demo Visa / MC</p>
              </div>
            </button>
          </div>
        </div>
      ) : (
        /* Step 2: Provider-Specific Demo Screen */
        <div className="mt-5">
          <div className="mb-4 flex items-center justify-between">
            <button
              type="button"
              onClick={() => {
                setSelectedProvider(null);
                setError("");
              }}
              className="text-xs font-semibold text-[#725b49] hover:underline"
            >
              ← Change Payment Method
            </button>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-gray-400">
              UI Simulation Only
            </span>
          </div>

          {selectedProvider === "bkash" && (
            <div className="overflow-hidden rounded-xl border border-pink-200">
              <div className="flex items-center justify-between bg-[#E2136E] px-5 py-4 text-white">
                <div className="flex items-center gap-3">
                  <BkashLogo />
                  <div>
                    <p className="text-sm font-bold">bKash Demo Checkout</p>
                    <p className="text-[11px] text-pink-100">
                      Merchant: BONGORA Fashion
                    </p>
                  </div>
                </div>
                <span className="text-lg font-bold">{formatPrice(amount)}</span>
              </div>

              <div className="space-y-4 bg-white p-5">
                <div>
                  <label
                    htmlFor="demo-bkash-number"
                    className="block text-xs font-semibold text-gray-700"
                  >
                    Demo Mobile Number (Fictional — Do not enter real PIN/OTP)
                  </label>
                  <input
                    id="demo-bkash-number"
                    type="text"
                    value={demoMobile}
                    onChange={(e) => setDemoMobile(e.target.value)}
                    placeholder="01700-000000"
                    className="mt-1.5 w-full rounded-lg border border-gray-200 px-3.5 py-2.5 text-sm outline-none focus:border-[#E2136E]"
                  />
                </div>

                <div className="flex flex-col gap-2.5 sm:flex-row">
                  <button
                    type="button"
                    onClick={() => void simulateOutcome("success")}
                    disabled={processing}
                    className="flex-1 rounded-lg bg-[#E2136E] px-4 py-3 text-xs font-bold text-white transition hover:bg-[#c5105f] disabled:opacity-50"
                  >
                    {processing
                      ? "Verifying..."
                      : `Confirm Demo bKash Payment (${formatPrice(amount)})`}
                  </button>
                  <button
                    type="button"
                    onClick={() => void simulateOutcome("failure")}
                    disabled={processing}
                    className="rounded-lg border border-red-200 px-4 py-3 text-xs font-semibold text-red-600 transition hover:bg-red-50 disabled:opacity-50"
                  >
                    Simulate Failure
                  </button>
                </div>
              </div>
            </div>
          )}

          {selectedProvider === "nagad" && (
            <div className="overflow-hidden rounded-xl border border-orange-200">
              <div className="flex items-center justify-between bg-[#F26522] px-5 py-4 text-white">
                <div className="flex items-center gap-3">
                  <NagadLogo />
                  <div>
                    <p className="text-sm font-bold">Nagad Demo Checkout</p>
                    <p className="text-[11px] text-orange-100">
                      Merchant: BONGORA Fashion
                    </p>
                  </div>
                </div>
                <span className="text-lg font-bold">{formatPrice(amount)}</span>
              </div>

              <div className="space-y-4 bg-white p-5">
                <div>
                  <label
                    htmlFor="demo-nagad-number"
                    className="block text-xs font-semibold text-gray-700"
                  >
                    Demo Nagad Number (Fictional — Do not enter real PIN/OTP)
                  </label>
                  <input
                    id="demo-nagad-number"
                    type="text"
                    value={demoMobile}
                    onChange={(e) => setDemoMobile(e.target.value)}
                    placeholder="01800-000000"
                    className="mt-1.5 w-full rounded-lg border border-gray-200 px-3.5 py-2.5 text-sm outline-none focus:border-[#F26522]"
                  />
                </div>

                <div className="flex flex-col gap-2.5 sm:flex-row">
                  <button
                    type="button"
                    onClick={() => void simulateOutcome("success")}
                    disabled={processing}
                    className="flex-1 rounded-lg bg-[#F26522] px-4 py-3 text-xs font-bold text-white transition hover:bg-[#d85517] disabled:opacity-50"
                  >
                    {processing
                      ? "Verifying..."
                      : `Confirm Demo Nagad Payment (${formatPrice(amount)})`}
                  </button>
                  <button
                    type="button"
                    onClick={() => void simulateOutcome("failure")}
                    disabled={processing}
                    className="rounded-lg border border-red-200 px-4 py-3 text-xs font-semibold text-red-600 transition hover:bg-red-50 disabled:opacity-50"
                  >
                    Simulate Failure
                  </button>
                </div>
              </div>
            </div>
          )}

          {selectedProvider === "card" && (
            <div className="overflow-hidden rounded-xl border border-gray-200">
              <div className="flex items-center justify-between bg-[#28231f] px-5 py-4 text-white">
                <div className="flex items-center gap-3">
                  <CardLogo />
                  <div>
                    <p className="text-sm font-bold">Demo Card Payment</p>
                    <p className="text-[11px] text-gray-300">
                      Fictional Test Card Only
                    </p>
                  </div>
                </div>
                <span className="text-lg font-bold">{formatPrice(amount)}</span>
              </div>

              <div className="space-y-3 bg-white p-5">
                <p className="rounded-lg bg-amber-50 px-3 py-2 text-[11px] text-amber-800">
                  Demo Notice: Never enter real bank card details. Fictional
                  placeholder values are pre-filled.
                </p>

                <div>
                  <label
                    htmlFor="demo-card-name"
                    className="block text-xs font-semibold text-gray-700"
                  >
                    Demo Cardholder Name
                  </label>
                  <input
                    id="demo-card-name"
                    type="text"
                    value={demoCardName}
                    onChange={(e) => setDemoCardName(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-gray-200 px-3 py-2 text-sm outline-none focus:border-[#28231f]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="demo-card-number"
                    className="block text-xs font-semibold text-gray-700"
                  >
                    Demo Card Number
                  </label>
                  <input
                    id="demo-card-number"
                    type="text"
                    value={demoCardNumber}
                    onChange={(e) => setDemoCardNumber(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-gray-200 px-3 py-2 text-sm outline-none focus:border-[#28231f]"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="demo-card-expiry"
                      className="block text-xs font-semibold text-gray-700"
                    >
                      Demo Expiry
                    </label>
                    <input
                      id="demo-card-expiry"
                      type="text"
                      value={demoExpiry}
                      onChange={(e) => setDemoExpiry(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-gray-200 px-3 py-2 text-sm outline-none focus:border-[#28231f]"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="demo-card-cvv"
                      className="block text-xs font-semibold text-gray-700"
                    >
                      Demo Code
                    </label>
                    <input
                      id="demo-card-cvv"
                      type="text"
                      value={demoCvv}
                      onChange={(e) => setDemoCvv(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-gray-200 px-3 py-2 text-sm outline-none focus:border-[#28231f]"
                    />
                  </div>
                </div>

                <div className="flex flex-col gap-2.5 pt-2 sm:flex-row">
                  <button
                    type="button"
                    onClick={() => void simulateOutcome("success")}
                    disabled={processing}
                    className="flex-1 rounded-lg bg-[#c96a2b] px-4 py-3 text-xs font-bold text-white transition hover:bg-[#b2591f] disabled:opacity-50"
                  >
                    {processing
                      ? "Verifying..."
                      : `Pay ${formatPrice(amount)} (Demo Card)`}
                  </button>
                  <button
                    type="button"
                    onClick={() => void simulateOutcome("failure")}
                    disabled={processing}
                    className="rounded-lg border border-red-200 px-4 py-3 text-xs font-semibold text-red-600 transition hover:bg-red-50 disabled:opacity-50"
                  >
                    Simulate Failure
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {backToOrderUrl && (
        <div className="mt-4 border-t border-[#eee9e3] pt-3 text-center">
          <Link
            to={backToOrderUrl}
            className="text-xs font-semibold text-[#725b49] hover:underline"
          >
            Back to Order Details
          </Link>
        </div>
      )}
    </div>
  );
}

export default DemoPaymentGateway;
