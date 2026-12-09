import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

const API_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5000/api";

interface NotificationItem {
  _id: string;
  notificationType: string;
  title: string;
  message: string;
  isRead: boolean;
  createdAt: string;
}

interface Pagination {
  currentPage: number;
  totalPages: number;
  totalNotifications: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

function NotificationsPage() {
  const navigate = useNavigate();

  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [pagination, setPagination] = useState<Pagination>({
    currentPage: 1,
    totalPages: 1,
    totalNotifications: 0,
    hasNextPage: false,
    hasPreviousPage: false,
  });
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionId, setActionId] = useState<string | null>(null);

  const notifyChange = () => {
    window.dispatchEvent(new Event("bongora:customer-data-changed"));
  };

  const fetchNotifications = useCallback(
    async (targetPage = page) => {
      try {
        setLoading(true);
        setError("");

        const response = await fetch(
          `${API_URL}/notifications?page=${targetPage}&limit=10`,
          { credentials: "include" }
        );

        if (response.status === 401) {
          navigate("/login");
          return;
        }

        const result = await response.json();
        if (!response.ok || !result.success) {
          throw new Error(result.message || "Failed to load notifications.");
        }

        setNotifications(result.data.notifications || []);
        setUnreadCount(result.data.unreadNotifications ?? 0);
        setPagination(result.data.pagination);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Failed to load notifications."
        );
      } finally {
        setLoading(false);
      }
    },
    [navigate, page]
  );

  useEffect(() => {
    void fetchNotifications(page);
  }, [fetchNotifications, page]);

  const markAsRead = async (notificationId: string) => {
    try {
      setActionId(notificationId);
      const response = await fetch(
        `${API_URL}/notifications/${notificationId}/read`,
        { method: "PATCH", credentials: "include" }
      );
      if (response.ok) {
        notifyChange();
        await fetchNotifications(page);
      }
    } finally {
      setActionId(null);
    }
  };

  const markAllAsRead = async () => {
    try {
      setActionId("all");
      const response = await fetch(`${API_URL}/notifications/read-all`, {
        method: "PATCH",
        credentials: "include",
      });
      if (response.ok) {
        notifyChange();
        await fetchNotifications(page);
      }
    } finally {
      setActionId(null);
    }
  };

  const deleteNotification = async (notificationId: string) => {
    try {
      setActionId(notificationId);
      const response = await fetch(
        `${API_URL}/notifications/${notificationId}`,
        { method: "DELETE", credentials: "include" }
      );
      if (response.ok) {
        notifyChange();
        await fetchNotifications(page);
      }
    } finally {
      setActionId(null);
    }
  };

  return (
    <main className="min-h-screen bg-[#faf9f7] px-4 py-10 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-4xl">
        <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#92765f]">
              INBOX
            </p>
            <h1 className="mt-2 text-2xl font-bold text-[#28231f] sm:text-3xl">
              Notifications ({unreadCount} unread)
            </h1>
          </div>

          {unreadCount > 0 && (
            <button
              type="button"
              disabled={actionId === "all"}
              onClick={() => void markAllAsRead()}
              className="rounded-lg bg-[#28231f] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#44382f] disabled:opacity-60"
            >
              {actionId === "all" ? "Updating..." : "Mark All as Read"}
            </button>
          )}
        </div>

        {error && (
          <div className="mb-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {loading ? (
          <div className="rounded-2xl bg-white p-10 text-center text-sm text-gray-500 shadow-sm">
            Loading notifications...
          </div>
        ) : notifications.length === 0 ? (
          <div className="rounded-2xl bg-white p-12 text-center shadow-sm">
            <p className="text-base font-semibold text-gray-700">
              No notifications yet
            </p>
            <p className="mt-2 text-sm text-gray-500">
              Updates on orders, seller applications, and returns will appear here.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {notifications.map((item) => (
              <div
                key={item._id}
                className={`rounded-2xl border p-5 shadow-sm transition ${
                  item.isRead
                    ? "border-gray-100 bg-white"
                    : "border-[#92765f]/40 bg-[#fdfbf8]"
                }`}
              >
                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                  <div>
                    <div className="flex items-center gap-2">
                      {!item.isRead && (
                        <span className="inline-block h-2.5 w-2.5 rounded-full bg-[#92765f]" />
                      )}
                      <h2 className="text-base font-semibold text-[#28231f]">
                        {item.title}
                      </h2>
                    </div>
                    <p className="mt-1.5 text-sm text-gray-600">{item.message}</p>
                    <p className="mt-2 text-xs text-gray-400">
                      {new Date(item.createdAt).toLocaleString("en-BD")}
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    {!item.isRead && (
                      <button
                        type="button"
                        disabled={actionId === item._id}
                        onClick={() => void markAsRead(item._id)}
                        className="rounded-lg border border-gray-200 px-3 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-50"
                      >
                        Mark Read
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={actionId === item._id}
                      onClick={() => void deleteNotification(item._id)}
                      className="rounded-lg border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              </div>
            ))}

            {pagination.totalPages > 1 && (
              <div className="flex items-center justify-between pt-4">
                <button
                  type="button"
                  disabled={!pagination.hasPreviousPage}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 disabled:opacity-50"
                >
                  Previous
                </button>
                <span className="text-sm text-gray-600">
                  Page {pagination.currentPage} of {pagination.totalPages}
                </span>
                <button
                  type="button"
                  disabled={!pagination.hasNextPage}
                  onClick={() => setPage((p) => p + 1)}
                  className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 disabled:opacity-50"
                >
                  Next
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </main>
  );
}

export default NotificationsPage;
