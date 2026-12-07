
import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

type AddressLabel = "home" | "office" | "other";

interface Address {
  _id: string;
  recipientName: string;
  phone: string;
  division: string;
  district: string;
  area: string;
  addressLine: string;
  postalCode?: string;
  label?: AddressLabel;
  isDefault: boolean;
  createdAt?: string;
}

interface AddressFormData {
  recipientName: string;
  phone: string;
  division: string;
  district: string;
  area: string;
  addressLine: string;
  postalCode: string;
  label: AddressLabel;
  isDefault: boolean;
}

interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
}

const API_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5000/api";

const initialFormData: AddressFormData = {
  recipientName: "",
  phone: "",
  division: "",
  district: "",
  area: "",
  addressLine: "",
  postalCode: "",
  label: "home",
  isDefault: false,
};

function AddressesPage() {
  const navigate = useNavigate();

  const [addresses, setAddresses] = useState<Address[]>([]);
  const [formData, setFormData] =
    useState<AddressFormData>(initialFormData);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [actionId, setActionId] = useState<string | null>(null);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [formOpen, setFormOpen] = useState(false);

  const fetchAddresses = useCallback(async (signal?: AbortSignal) => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch(`${API_URL}/customer/addresses`, {
        credentials: "include",
        signal,
      });

      if (response.status === 401 || response.status === 403) {
        navigate("/login");
        return;
      }

      const result: ApiResponse<Address[]> = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Unable to load addresses.");
      }

      setAddresses(result.data);
    } catch (err) {
      if (err instanceof Error && err.name === "AbortError") return;

      setError(
        err instanceof Error
          ? err.message
          : "Unable to load your addresses."
      );
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, [navigate]);

  useEffect(() => {
    const controller = new AbortController();

    void fetchAddresses(controller.signal);

    return () => controller.abort();
  }, [fetchAddresses]);

  const handleInputChange = (
    event: React.ChangeEvent<
      HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
    >
  ) => {
    const { name, value, type } = event.target;

    setFormData((previous) => ({
      ...previous,
      [name]:
        type === "checkbox"
          ? (event.target as HTMLInputElement).checked
          : value,
    }));
  };

  const resetForm = () => {
    setFormData(initialFormData);
    setEditingId(null);
    setFormOpen(false);
  };

  const handleEdit = (address: Address) => {
    setFormData({
      recipientName: address.recipientName,
      phone: address.phone,
      division: address.division,
      district: address.district,
      area: address.area,
      addressLine: address.addressLine,
      postalCode: address.postalCode || "",
      label: address.label || "home",
      isDefault: address.isDefault,
    });

    setEditingId(address._id);
    setFormOpen(true);
    setError("");
    setSuccess("");

    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleSubmit = async (
    event: React.FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      const payload = {
        ...formData,
        postalCode: formData.postalCode.trim() || undefined,
      };

      const url = editingId
        ? `${API_URL}/customer/addresses/${editingId}`
        : `${API_URL}/customer/addresses`;

      const response = await fetch(url, {
        method: editingId ? "PATCH" : "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify(payload),
      });

      if (response.status === 401 || response.status === 403) {
        navigate("/login");
        return;
      }

      const result: ApiResponse<Address> = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Unable to save address.");
      }

      setSuccess(result.message);
      resetForm();

      await fetchAddresses();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to save address."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleSetDefault = async (addressId: string) => {
    try {
      setActionId(addressId);
      setError("");
      setSuccess("");

      const response = await fetch(
        `${API_URL}/customer/addresses/${addressId}/default`,
        {
          method: "PATCH",
          credentials: "include",
        }
      );

      if (response.status === 401 || response.status === 403) {
        navigate("/login");
        return;
      }

      const result: ApiResponse<Address> = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Unable to update default address.");
      }

      setSuccess(result.message);
      await fetchAddresses();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to update default address."
      );
    } finally {
      setActionId(null);
    }
  };

  const handleDelete = async (addressId: string) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this address?"
    );

    if (!confirmed) return;

    try {
      setActionId(addressId);
      setError("");
      setSuccess("");

      const response = await fetch(
        `${API_URL}/customer/addresses/${addressId}`,
        {
          method: "DELETE",
          credentials: "include",
        }
      );

      if (response.status === 401 || response.status === 403) {
        navigate("/login");
        return;
      }

      const result: ApiResponse<null> = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Unable to delete address.");
      }

      if (editingId === addressId) resetForm();

      setSuccess(result.message);
      await fetchAddresses();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to delete address."
      );
    } finally {
      setActionId(null);
    }
  };

  const inputClass =
    "w-full rounded-lg border border-[#e7e0d8] bg-white px-4 py-3 text-sm text-[#24211e] outline-none transition focus:border-[#9b806b] focus:ring-2 focus:ring-[#9b806b]/10";

  const labelClass =
    "mb-2 block text-sm font-medium text-[#403a35]";

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center bg-[#faf9f7]">
        <p className="text-sm font-medium text-gray-500">
          Loading your addresses...
        </p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#faf9f7] px-4 py-10 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-5xl">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="mb-2 text-sm font-semibold uppercase tracking-[0.2em] text-[#9b806b]">
              Account Settings
            </p>

            <h1 className="text-3xl font-bold text-[#24211e]">
              My Addresses
            </h1>

            <p className="mt-2 text-sm text-gray-500">
              Manage your delivery addresses.
            </p>
          </div>

          {!formOpen && (
            <button
              type="button"
              onClick={() => {
                setFormData(initialFormData);
                setEditingId(null);
                setFormOpen(true);
                setError("");
                setSuccess("");
              }}
              className="rounded-lg bg-[#28231f] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#51463d]"
            >
              + Add New Address
            </button>
          )}
        </div>

        {error && (
          <div
            role="alert"
            className="mb-5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
          >
            {error}
          </div>
        )}

        {success && (
          <div
            role="status"
            className="mb-5 rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700"
          >
            {success}
          </div>
        )}

        {formOpen && (
          <section className="mb-8 rounded-xl border border-[#eee9e3] bg-white p-5 shadow-sm sm:p-7">
            <h2 className="mb-6 text-xl font-bold text-[#24211e]">
              {editingId ? "Edit Address" : "Add New Address"}
            </h2>

            <form onSubmit={handleSubmit}>
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <div>
                  <label className={labelClass} htmlFor="recipientName">
                    Recipient Name *
                  </label>
                  <input
                    id="recipientName"
                    name="recipientName"
                    value={formData.recipientName}
                    onChange={handleInputChange}
                    className={inputClass}
                    minLength={2}
                    maxLength={100}
                    required
                    placeholder="Enter recipient name"
                  />
                </div>

                <div>
                  <label className={labelClass} htmlFor="phone">
                    Phone Number *
                  </label>
                  <input
                    id="phone"
                    name="phone"
                    type="tel"
                    value={formData.phone}
                    onChange={handleInputChange}
                    className={inputClass}
                    required
                    placeholder="01XXXXXXXXX"
                  />
                </div>

                <div>
                  <label className={labelClass} htmlFor="division">
                    Division *
                  </label>
                  <input
                    id="division"
                    name="division"
                    value={formData.division}
                    onChange={handleInputChange}
                    className={inputClass}
                    required
                    placeholder="e.g. Dhaka"
                  />
                </div>

                <div>
                  <label className={labelClass} htmlFor="district">
                    District *
                  </label>
                  <input
                    id="district"
                    name="district"
                    value={formData.district}
                    onChange={handleInputChange}
                    className={inputClass}
                    required
                    placeholder="e.g. Dhaka"
                  />
                </div>

                <div>
                  <label className={labelClass} htmlFor="area">
                    Area *
                  </label>
                  <input
                    id="area"
                    name="area"
                    value={formData.area}
                    onChange={handleInputChange}
                    className={inputClass}
                    required
                    placeholder="e.g. Dhanmondi"
                  />
                </div>

                <div>
                  <label className={labelClass} htmlFor="postalCode">
                    Postal Code
                  </label>
                  <input
                    id="postalCode"
                    name="postalCode"
                    value={formData.postalCode}
                    onChange={handleInputChange}
                    className={inputClass}
                    maxLength={20}
                    placeholder="Optional"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className={labelClass} htmlFor="addressLine">
                    Full Address *
                  </label>
                  <textarea
                    id="addressLine"
                    name="addressLine"
                    value={formData.addressLine}
                    onChange={handleInputChange}
                    className={inputClass}
                    minLength={5}
                    maxLength={300}
                    rows={3}
                    required
                    placeholder="House, road, building, apartment..."
                  />
                </div>

                <div>
                  <label className={labelClass} htmlFor="label">
                    Address Type
                  </label>
                  <select
                    id="label"
                    name="label"
                    value={formData.label}
                    onChange={handleInputChange}
                    className={inputClass}
                  >
                    <option value="home">Home</option>
                    <option value="office">Office</option>
                    <option value="other">Other</option>
                  </select>
                </div>

                <div className="flex items-center pt-7">
                  <label className="flex cursor-pointer items-center gap-3 text-sm text-gray-700">
                    <input
                      type="checkbox"
                      name="isDefault"
                      checked={formData.isDefault}
                      onChange={handleInputChange}
                      className="h-4 w-4 accent-[#725b49]"
                    />
                    Set as default address
                  </label>
                </div>
              </div>

              <div className="mt-7 flex flex-wrap gap-3">
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-lg bg-[#28231f] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#51463d] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {saving
                    ? "Saving..."
                    : editingId
                      ? "Update Address"
                      : "Save Address"}
                </button>

                <button
                  type="button"
                  onClick={resetForm}
                  disabled={saving}
                  className="rounded-lg border border-gray-200 px-6 py-3 text-sm font-semibold text-gray-600 transition hover:bg-gray-50"
                >
                  Cancel
                </button>
              </div>
            </form>
          </section>
        )}

        <section>
          <div className="mb-5 flex items-center justify-between">
            <h2 className="text-xl font-bold text-[#24211e]">
              Saved Addresses
            </h2>

            <span className="text-sm text-gray-500">
              {addresses.length}{" "}
              {addresses.length === 1 ? "address" : "addresses"}
            </span>
          </div>

          {addresses.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#d9d0c7] bg-white px-5 py-14 text-center">
              <div className="text-4xl">📍</div>

              <h3 className="mt-4 text-lg font-semibold text-[#24211e]">
                No addresses saved yet
              </h3>

              <p className="mt-2 text-sm text-gray-500">
                Add your delivery address to make checkout easier.
              </p>

              {!formOpen && (
                <button
                  type="button"
                  onClick={() => setFormOpen(true)}
                  className="mt-5 rounded-lg bg-[#28231f] px-5 py-3 text-sm font-semibold text-white"
                >
                  Add Your First Address
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              {addresses.map((address) => (
                <article
                  key={address._id}
                  className="rounded-xl border border-[#eee9e3] bg-white p-5 shadow-sm"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <span className="inline-block rounded-full bg-[#f3eee8] px-3 py-1 text-xs font-semibold capitalize text-[#725b49]">
                        {address.label || "home"}
                      </span>

                      <h3 className="mt-3 text-lg font-bold text-[#24211e]">
                        {address.recipientName}
                      </h3>
                    </div>

                    {address.isDefault && (
                      <span className="rounded-full bg-green-50 px-3 py-1 text-xs font-semibold text-green-700">
                        Default
                      </span>
                    )}
                  </div>

                  <p className="mt-3 text-sm text-gray-600">
                    {address.phone}
                  </p>

                  <p className="mt-2 text-sm leading-6 text-gray-600">
                    {address.addressLine}, {address.area},{" "}
                    {address.district}, {address.division}
                    {address.postalCode
                      ? ` - ${address.postalCode}`
                      : ""}
                  </p>

                  <div className="mt-5 flex flex-wrap items-center gap-4 border-t border-[#eee9e3] pt-4">
                    <button
                      type="button"
                      onClick={() => handleEdit(address)}
                      disabled={actionId !== null}
                      className="text-sm font-semibold text-[#725b49] hover:underline disabled:opacity-50"
                    >
                      Edit
                    </button>

                    {!address.isDefault && (
                      <button
                        type="button"
                        onClick={() => void handleSetDefault(address._id)}
                        disabled={actionId !== null}
                        className="text-sm font-semibold text-blue-600 hover:underline disabled:opacity-50"
                      >
                        {actionId === address._id
                          ? "Updating..."
                          : "Make Default"}
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => void handleDelete(address._id)}
                      disabled={actionId !== null}
                      className="text-sm font-semibold text-red-600 hover:underline disabled:opacity-50"
                    >
                      {actionId === address._id
                        ? "Processing..."
                        : "Delete"}
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

export default AddressesPage;
