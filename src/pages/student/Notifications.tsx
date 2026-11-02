import {
  useCallback,
  useEffect,
  useState,
} from "react";

import {
  Bell,
  BellOff,
  CheckCheck,
  Clock3,
  FileText,
  Megaphone,
  BriefcaseBusiness,
  RefreshCw,
  ShieldCheck,
  ArrowUpRight,
} from "lucide-react";

import { Link } from "react-router-dom";

import type {
  CampusNotification,
  NotificationType,
} from "../../types/notifications";

import {
  getStudentNotificationsFromDatabase,
  markNotificationAsReadInDatabase,
  markAllNotificationsAsReadInDatabase,
} from "../../lib/notifications";

// =====================================================
// TYPES
// =====================================================

type NotificationFilter = "all" | "unread";

// =====================================================
// NOTIFICATION CONFIGURATION
// =====================================================

const notificationIcons: Record<
  NotificationType,
  typeof Bell
> = {
  "issue-update": FileText,
  announcement: Megaphone,
  opportunity: BriefcaseBusiness,
};

const notificationColors: Record<
  NotificationType,
  string
> = {
  "issue-update":
    "bg-blue-500/10 text-blue-400 border border-blue-400/20",

  announcement:
    "bg-amber-500/10 text-amber-400 border border-amber-400/20",

  opportunity:
    "bg-emerald-500/10 text-emerald-400 border border-emerald-400/20",
};

const notificationLabels: Record<
  NotificationType,
  string
> = {
  "issue-update": "Issue update",
  announcement: "Announcement",
  opportunity: "Opportunity",
};

// =====================================================
// HELPERS
// =====================================================

function formatDate(value: string): string {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Unknown date";
  }

  return date.toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

// =====================================================
// NOTIFICATIONS PAGE
// =====================================================

export default function Notifications() {
  const [notifications, setNotifications] = useState<
    CampusNotification[]
  >([]);

  const [filter, setFilter] =
    useState<NotificationFilter>("all");

  const [loading, setLoading] = useState(true);
  const [savingAll, setSavingAll] = useState(false);

  const [savingNotificationId, setSavingNotificationId] =
    useState<string | null>(null);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // ===================================================
  // COUNTS
  // ===================================================

  const unreadCount = notifications.filter(
    (notification) => !notification.readAt,
  ).length;

  const totalCount = notifications.length;

  // ===================================================
  // FETCH NOTIFICATIONS FROM SUPABASE
  // ===================================================

  const refreshNotifications = useCallback(
    async (showLoading = true) => {
      if (showLoading) {
        setLoading(true);
      }

      try {
        const result =
          await getStudentNotificationsFromDatabase();

        setNotifications(result);
        setError("");
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Unable to load notifications.",
        );
      } finally {
        if (showLoading) {
          setLoading(false);
        }
      }
    },
    [],
  );

  // ===================================================
  // INITIAL LOAD AND REFRESH EVENTS
  // ===================================================

  useEffect(() => {
    void refreshNotifications();

    const handleFocus = () => {
      void refreshNotifications(false);
    };

    const handleNotificationUpdate = () => {
      void refreshNotifications(false);
    };

    window.addEventListener("focus", handleFocus);

    window.addEventListener(
      "campusflow-notifications-updated",
      handleNotificationUpdate,
    );

    return () => {
      window.removeEventListener("focus", handleFocus);

      window.removeEventListener(
        "campusflow-notifications-updated",
        handleNotificationUpdate,
      );
    };
  }, [refreshNotifications]);

  // ===================================================
  // FILTER NOTIFICATIONS
  // ===================================================

  const filteredNotifications =
    filter === "unread"
      ? notifications.filter(
          (notification) => !notification.readAt,
        )
      : notifications;

  // ===================================================
  // MARK ONE NOTIFICATION AS READ
  // ===================================================

  async function handleMarkAsRead(
    notificationId: string,
  ) {
    setSavingNotificationId(notificationId);
    setError("");
    setSuccess("");

    try {
      await markNotificationAsReadInDatabase(
        notificationId,
      );

      await refreshNotifications(false);

      setSuccess("Notification marked as read.");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to update notification.",
      );
    } finally {
      setSavingNotificationId(null);
    }
  }

  // ===================================================
  // MARK ALL NOTIFICATIONS AS READ
  // ===================================================

  async function handleMarkAllAsRead() {
    if (unreadCount === 0 || savingAll) {
      return;
    }

    setSavingAll(true);
    setError("");
    setSuccess("");

    try {
      await markAllNotificationsAsReadInDatabase();

      await refreshNotifications(false);

      setSuccess(
        "All notifications marked as read.",
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to update notifications.",
      );
    } finally {
      setSavingAll(false);
    }
  }

  // ===================================================
  // NOTIFICATION CLICK
  // ===================================================

  function handleNotificationClick(
    notification: CampusNotification,
  ) {
    if (!notification.readAt) {
      void handleMarkAsRead(notification.id);
    }
  }

  // ===================================================
  // NOTIFICATION ICON
  // ===================================================

  function NotificationIcon({
    type,
  }: {
    type: NotificationType;
  }) {
    const Icon = notificationIcons[type] ?? Bell;

    const color =
      notificationColors[type] ??
      "bg-slate-500/10 text-slate-400 border border-slate-400/20";

    return (
      <div
        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${color}`}
      >
        <Icon size={19} strokeWidth={1.8} />
      </div>
    );
  }

  // ===================================================
  // NOTIFICATION CARD
  // ===================================================

  function NotificationCard({
    notification,
  }: {
    notification: CampusNotification;
  }) {
    const isUnread = !notification.readAt;

    const label =
      notificationLabels[notification.type] ??
      "Campus notification";

    const isSaving =
      savingNotificationId === notification.id;

    return (
      <article
        className={`rounded-2xl border p-4 transition-all duration-200 sm:p-5 ${
          isUnread
            ? "border-blue-400/25 bg-blue-500/[0.06]"
            : "border-[#292929] bg-[#141414]"
        }`}
      >
        <div className="flex items-start gap-3">
          <NotificationIcon type={notification.type} />

          <div className="min-w-0 flex-1">
            {/* Category and unread label */}

            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                {label}
              </span>

              {isUnread && (
                <span className="rounded-full border border-blue-400/20 bg-blue-500/10 px-2 py-0.5 text-[9px] font-bold tracking-wide text-blue-300">
                  NEW
                </span>
              )}
            </div>

            {/* Title */}

            <h3 className="mt-2 break-words text-sm font-bold leading-relaxed text-white">
              {notification.title}
            </h3>

            {/* Message */}

            <p className="mt-2 whitespace-pre-line break-words text-xs leading-6 text-slate-300">
              {notification.message}
            </p>

            {/* Footer */}

            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              <span className="flex items-center gap-1.5 text-[10px] text-slate-500">
                <Clock3 size={12} />

                {formatDate(notification.createdAt)}
              </span>

              <div className="flex flex-wrap items-center gap-4">
                {notification.relatedIssueId && (
                  <Link
                    to="/student/issues"
                    onClick={() =>
                      handleNotificationClick(notification)
                    }
                    className="inline-flex items-center gap-1 text-[10px] font-semibold text-blue-400 transition hover:text-blue-300"
                  >
                    View issues

                    <ArrowUpRight size={12} />
                  </Link>
                )}

                {isUnread && (
                  <button
                    type="button"
                    disabled={isSaving}
                    onClick={() =>
                      void handleMarkAsRead(notification.id)
                    }
                    className="text-[10px] font-semibold text-slate-400 transition hover:text-white disabled:opacity-50"
                  >
                    {isSaving
                      ? "Updating..."
                      : "Mark as read"}
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Unread indicator */}

          {isUnread && (
            <span
              className="mt-1 h-2 w-2 shrink-0 rounded-full bg-blue-400"
              aria-label="Unread notification"
            />
          )}
        </div>
      </article>
    );
  }

  // ===================================================
  // PAGE UI
  // ===================================================

  return (
    <div className="mx-auto w-full max-w-5xl space-y-6 pb-8">

      {/* =============================================
          HEADER
      ============================================= */}

      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-blue-400">
            <Bell size={15} />

            Campus updates
          </div>

          <h1 className="mt-2 text-xl font-bold tracking-tight text-white sm:text-2xl">
            Notifications
          </h1>

          <p className="mt-1 text-xs leading-relaxed text-slate-400 sm:text-sm">
            Stay updated with your campus activities and requests.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void refreshNotifications()}
          disabled={loading}
          className="inline-flex min-h-10 items-center justify-center gap-2 self-start rounded-xl border border-[#303030] bg-[#171717] px-4 text-xs font-semibold text-slate-300 transition hover:border-blue-400/40 hover:bg-[#202020] disabled:cursor-not-allowed disabled:opacity-50"
        >
          <RefreshCw
            size={14}
            className={loading ? "animate-spin" : ""}
          />

          Refresh
        </button>
      </div>

      {/* =============================================
          SUMMARY CARDS
      ============================================= */}

      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-2xl border border-[#292929] bg-[#141414] p-4">
          <div className="flex items-center gap-2 text-slate-400">
            <Bell size={16} />

            <span className="text-xs font-medium">
              Total notifications
            </span>
          </div>

          <p className="mt-3 text-2xl font-bold tabular-nums text-white">
            {totalCount}
          </p>

          <p className="mt-1 text-[10px] text-slate-500">
            All campus updates
          </p>
        </div>

        <div className="rounded-2xl border border-blue-400/20 bg-blue-500/[0.06] p-4">
          <div className="flex items-center gap-2 text-blue-300">
            <Bell size={16} />

            <span className="text-xs font-medium">
              Unread notifications
            </span>
          </div>

          <p className="mt-3 text-2xl font-bold tabular-nums text-white">
            {unreadCount}
          </p>

          <p className="mt-1 text-[10px] text-slate-400">
            Waiting for your attention
          </p>
        </div>
      </div>

      {/* =============================================
          PRIVACY INFORMATION
      ============================================= */}

      <div className="flex items-start gap-3 rounded-xl border border-blue-400/20 bg-blue-500/[0.06] p-4">
        <ShieldCheck
          size={18}
          className="mt-0.5 shrink-0 text-blue-300"
        />

        <p className="text-xs leading-relaxed text-slate-300">
          These notifications are linked to your student account.
          Your private issue information is not shared with other students.
        </p>
      </div>

      {/* =============================================
          ERROR MESSAGE
      ============================================= */}

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-red-400/20 bg-red-500/10 px-4 py-3 text-xs leading-relaxed text-red-300"
        >
          {error}
        </div>
      )}

      {/* =============================================
          SUCCESS MESSAGE
      ============================================= */}

      {success && (
        <div
          role="status"
          className="rounded-xl border border-emerald-400/20 bg-emerald-500/10 px-4 py-3 text-xs leading-relaxed text-emerald-300"
        >
          {success}
        </div>
      )}

      {/* =============================================
          NOTIFICATION CONTROLS
      ============================================= */}

      <section>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-base font-bold text-white">
              Your activity
            </h2>

            <p className="mt-1 text-[11px] text-slate-500">
              View your recent notifications.
            </p>
          </div>

          <button
            type="button"
            onClick={() => void handleMarkAllAsRead()}
            disabled={unreadCount === 0 || savingAll}
            className="inline-flex min-h-9 items-center justify-center gap-2 self-start rounded-xl border border-[#303030] bg-[#171717] px-3 text-[10px] font-semibold text-slate-300 transition hover:border-blue-400/30 hover:bg-[#202020] disabled:cursor-not-allowed disabled:opacity-40"
          >
            <CheckCheck size={14} />

            {savingAll
              ? "Updating..."
              : "Mark all as read"}
          </button>
        </div>

        {/* =========================================
            FILTERS
        ========================================= */}

        <div className="mt-4 inline-flex items-center gap-1 rounded-xl border border-[#292929] bg-[#141414] p-1">
          {(
            [
              { value: "all", label: "All" },
              { value: "unread", label: "Unread" },
            ] as const
          ).map((item) => (
            <button
              key={item.value}
              type="button"
              onClick={() => setFilter(item.value)}
              className={`min-h-9 rounded-lg px-4 text-xs font-semibold transition ${
                filter === item.value
                  ? "bg-blue-600 text-white"
                  : "text-slate-400 hover:bg-[#252525] hover:text-white"
              }`}
            >
              {item.label}

              {item.value === "unread" && unreadCount > 0 && (
                <span className="ml-2 rounded-full bg-white/15 px-1.5 py-0.5 text-[9px]">
                  {unreadCount}
                </span>
              )}
            </button>
          ))}
        </div>

        {/* =========================================
            NOTIFICATION LIST
        ========================================= */}

        <div className="mt-4 space-y-3">
          {loading ? (
            <div className="rounded-2xl border border-[#292929] bg-[#141414] p-12 text-center">
              <RefreshCw
                size={22}
                className="mx-auto animate-spin text-blue-400"
              />

              <p className="mt-4 text-xs text-slate-400">
                Loading your notifications...
              </p>
            </div>
          ) : filteredNotifications.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#353535] bg-[#141414] px-5 py-14 text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-[#303030] bg-[#1b1b1b] text-slate-400">
                <BellOff size={24} />
              </div>

              <h3 className="mt-4 text-sm font-semibold text-white">
                {filter === "unread"
                  ? "You're all caught up!"
                  : "No notifications yet"}
              </h3>

              <p className="mx-auto mt-2 max-w-xs text-xs leading-relaxed text-slate-500">
                {filter === "unread"
                  ? "You have no unread notifications right now."
                  : "Important campus updates and issue responses will appear here."}
              </p>

              {filter === "unread" && totalCount > 0 && (
                <button
                  type="button"
                  onClick={() => setFilter("all")}
                  className="mt-4 text-xs font-semibold text-blue-400 hover:text-blue-300"
                >
                  View all notifications
                </button>
              )}
            </div>
          ) : (
            filteredNotifications.map((notification) => (
              <NotificationCard
                key={notification.id}
                notification={notification}
              />
            ))
          )}
        </div>
      </section>

      {/* =============================================
          FOOTER
      ============================================= */}

      <p className="flex items-center gap-2 text-[10px] leading-relaxed text-slate-500">
        <ShieldCheck size={13} />

        Notifications are securely stored in your CampusFlow account
        and synced from the database.
      </p>
    </div>
  );
}