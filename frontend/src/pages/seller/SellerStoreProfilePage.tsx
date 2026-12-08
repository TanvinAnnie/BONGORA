
import { useEffect, useState, type FormEvent } from "react";

const API_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5000/api";

interface StoreProfile {
  _id: string;
  storeName: string;
  slug: string;
  description: string;
  contactPhone: string;
  businessAddress: string;
  deliveryCharge: number;
  status: "active" | "suspended";
}

interface StoreFormData {
  storeName: string;
  description: string;
  contactPhone: string;
  businessAddress: string;
  deliveryCharge: string;
}

const emptyForm: StoreFormData = {
  storeName: "",
  description: "",
  contactPhone: "",
  businessAddress: "",
  deliveryCharge: "0",
};

function SellerStoreProfilePage() {
  const [store, setStore] = useState<StoreProfile | null>(null);
  const [formData, setFormData] = useState<StoreFormData>(emptyForm);
  const [initialData, setInitialData] =
    useState<StoreFormData>(emptyForm);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const fetchStoreProfile = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch(`${API_URL}/seller/store`, {
        method: "GET",
        credentials: "include",
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Failed to load store profile");
      }

      const storeData: StoreProfile = result.data;

      const formValues: StoreFormData = {
        storeName: storeData.storeName || "",
        description: storeData.description || "",
        contactPhone: storeData.contactPhone || "",
        businessAddress: storeData.businessAddress || "",
        deliveryCharge: String(storeData.deliveryCharge ?? 0),
      };

      setStore(storeData);
      setFormData(formValues);
      setInitialData(formValues);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong while loading your store",
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void fetchStoreProfile();
  }, []);

  const handleChange = (
    field: keyof StoreFormData,
    value: string,
  ) => {
    setFormData((previous) => ({
      ...previous,
      [field]: value,
    }));

    setSuccess("");
    setError("");
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!store) return;

    setError("");
    setSuccess("");

    const phonePattern = /^01[3-9]\d{8}$/;

    if (!phonePattern.test(formData.contactPhone.trim())) {
      setError("Please enter a valid Bangladeshi phone number.");
      return;
    }

    if (
      formData.storeName.trim().length < 2 ||
      formData.storeName.trim().length > 100
    ) {
      setError("Store name must contain 2 to 100 characters.");
      return;
    }

    if (
      formData.description.trim().length < 10 ||
      formData.description.trim().length > 1000
    ) {
      setError("Description must contain 10 to 1000 characters.");
      return;
    }

    if (
      formData.businessAddress.trim().length < 5 ||
      formData.businessAddress.trim().length > 500
    ) {
      setError("Address must contain 5 to 500 characters.");
      return;
    }

    const deliveryCharge = Number(formData.deliveryCharge);

    if (
      formData.deliveryCharge.trim() === "" ||
      !Number.isFinite(deliveryCharge) ||
      deliveryCharge < 0
    ) {
      setError("Please enter a valid delivery charge.");
      return;
    }

    const payload: Record<string, string | number> = {};

    if (formData.storeName.trim() !== initialData.storeName) {
      payload.storeName = formData.storeName.trim();
    }

    if (formData.description.trim() !== initialData.description) {
      payload.description = formData.description.trim();
    }

    if (formData.contactPhone.trim() !== initialData.contactPhone) {
      payload.contactPhone = formData.contactPhone.trim();
    }

    if (
      formData.businessAddress.trim() !== initialData.businessAddress
    ) {
      payload.businessAddress = formData.businessAddress.trim();
    }

    if (deliveryCharge !== Number(initialData.deliveryCharge)) {
      payload.deliveryCharge = deliveryCharge;
    }

    if (Object.keys(payload).length === 0) {
      setSuccess("No changes were made to your store profile.");
      return;
    }

    try {
      setSaving(true);

      const response = await fetch(`${API_URL}/seller/store`, {
        method: "PATCH",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Failed to update store profile");
      }

      const updatedStore: StoreProfile = result.data;

      const updatedForm: StoreFormData = {
        storeName: updatedStore.storeName || "",
        description: updatedStore.description || "",
        contactPhone: updatedStore.contactPhone || "",
        businessAddress: updatedStore.businessAddress || "",
        deliveryCharge: String(updatedStore.deliveryCharge ?? 0),
      };

      setStore(updatedStore);
      setFormData(updatedForm);
      setInitialData(updatedForm);
      setSuccess("Store profile updated successfully!");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong while updating your store",
      );
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-12">
        <div className="animate-pulse space-y-5">
          <div className="h-8 w-64 rounded bg-gray-200" />
          <div className="h-64 rounded-xl bg-gray-200" />
        </div>
      </div>
    );
  }

  if (!store) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-12">
        <div className="rounded-xl border border-red-200 bg-red-50 p-6">
          <h2 className="text-lg font-semibold text-red-700">
            Unable to load store profile
          </h2>
          <p className="mt-2 text-sm text-red-600">{error}</p>
          <button
            type="button"
            onClick={() => void fetchStoreProfile()}
            className="mt-4 rounded-lg bg-red-600 px-5 py-2 text-sm font-medium text-white hover:bg-red-700"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <div className="mb-8">
        <p className="text-sm font-medium text-gray-500">
          Seller Dashboard / Store
        </p>

        <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">
              Store Profile
            </h1>
            <p className="mt-1 text-sm text-gray-500">
              Manage your store information and delivery charge.
            </p>
          </div>

          <span
            className={`rounded-full px-3 py-1 text-sm font-medium ${
              store.status === "active"
                ? "bg-green-100 text-green-700"
                : "bg-red-100 text-red-700"
            }`}
          >
            {store.status === "active" ? "Active Store" : "Suspended"}
          </span>
        </div>
      </div>

      {error && (
        <div className="mb-5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {success && (
        <div className="mb-5 rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">
          {success}
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm sm:p-8"
      >
        <div className="mb-6 border-b border-gray-100 pb-5">
          <h2 className="text-lg font-semibold text-gray-900">
            Basic Information
          </h2>
          <p className="mt-1 text-sm text-gray-500">
            Update the public information of your store.
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          <div>
            <label
              htmlFor="storeName"
              className="mb-2 block text-sm font-medium text-gray-700"
            >
              Store Name
            </label>
            <input
              id="storeName"
              type="text"
              value={formData.storeName}
              onChange={(e) =>
                handleChange("storeName", e.target.value)
              }
              maxLength={100}
              required
              className="w-full rounded-lg border border-gray-300 px-4 py-3 text-sm outline-none focus:border-gray-900 focus:ring-1 focus:ring-gray-900"
            />
          </div>

          <div>
            <label
              htmlFor="contactPhone"
              className="mb-2 block text-sm font-medium text-gray-700"
            >
              Contact Phone
            </label>
            <input
              id="contactPhone"
              type="tel"
              value={formData.contactPhone}
              onChange={(e) =>
                handleChange("contactPhone", e.target.value)
              }
              placeholder="01XXXXXXXXX"
              required
              className="w-full rounded-lg border border-gray-300 px-4 py-3 text-sm outline-none focus:border-gray-900 focus:ring-1 focus:ring-gray-900"
            />
          </div>

          <div className="md:col-span-2">
            <label
              htmlFor="description"
              className="mb-2 block text-sm font-medium text-gray-700"
            >
              Store Description
            </label>
            <textarea
              id="description"
              rows={4}
              value={formData.description}
              onChange={(e) =>
                handleChange("description", e.target.value)
              }
              maxLength={1000}
              required
              className="w-full resize-y rounded-lg border border-gray-300 px-4 py-3 text-sm outline-none focus:border-gray-900 focus:ring-1 focus:ring-gray-900"
            />
            <p className="mt-1 text-right text-xs text-gray-400">
              {formData.description.length}/1000 characters
            </p>
          </div>

          <div className="md:col-span-2">
            <label
              htmlFor="businessAddress"
              className="mb-2 block text-sm font-medium text-gray-700"
            >
              Business Address
            </label>
            <textarea
              id="businessAddress"
              rows={3}
              value={formData.businessAddress}
              onChange={(e) =>
                handleChange("businessAddress", e.target.value)
              }
              maxLength={500}
              required
              className="w-full resize-y rounded-lg border border-gray-300 px-4 py-3 text-sm outline-none focus:border-gray-900 focus:ring-1 focus:ring-gray-900"
            />
          </div>

          <div>
            <label
              htmlFor="deliveryCharge"
              className="mb-2 block text-sm font-medium text-gray-700"
            >
              Delivery Charge (৳)
            </label>
            <input
              id="deliveryCharge"
              type="number"
              min="0"
              step="0.01"
              value={formData.deliveryCharge}
              onChange={(e) =>
                handleChange("deliveryCharge", e.target.value)
              }
              required
              className="w-full rounded-lg border border-gray-300 px-4 py-3 text-sm outline-none focus:border-gray-900 focus:ring-1 focus:ring-gray-900"
            />
            <p className="mt-1 text-xs text-gray-500">
              Enter the delivery charge in Bangladeshi Taka.
            </p>
          </div>

          <div>
            <label
              htmlFor="storeSlug"
              className="mb-2 block text-sm font-medium text-gray-700"
            >
              Store URL Slug
            </label>
            <input
              id="storeSlug"
              type="text"
              value={store.slug}
              readOnly
              className="w-full cursor-not-allowed rounded-lg border border-gray-200 bg-gray-50 px-4 py-3 text-sm text-gray-500"
            />
            <p className="mt-1 text-xs text-gray-500">
              Store URL cannot be changed here.
            </p>
          </div>
        </div>

        <div className="mt-8 flex flex-wrap justify-end gap-3 border-t border-gray-100 pt-6">
          <button
            type="button"
            onClick={() => {
              setFormData(initialData);
              setError("");
              setSuccess("");
            }}
            disabled={saving}
            className="rounded-lg border border-gray-300 px-5 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Reset Changes
          </button>

          <button
            type="submit"
            disabled={saving || store.status !== "active"}
            className="rounded-lg bg-gray-900 px-6 py-2.5 text-sm font-medium text-white hover:bg-gray-800 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {saving ? "Saving..." : "Save Changes"}
          </button>
        </div>

        {store.status === "suspended" && (
          <p className="mt-4 text-right text-sm text-red-600">
            Your store is suspended. Profile updates are disabled.
          </p>
        )}
      </form>
    </div>
  );
}

export default SellerStoreProfilePage;
