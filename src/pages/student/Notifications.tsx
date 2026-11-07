import { useCallback, useEffect, useRef, useState } from "react";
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
  Check,
  Inbox,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Link } from "react-router-dom";

import { useAuth } from "../../contexts/AuthContext";
import { supabase } from "../../lib/supabase";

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

type NotificationConfig = {
  label: string;
  icon: LucideIcon;
  color: string;
};

// =====================================================
// NOTIFICATION CONFIGURATION
// =====================================================

const notificationConfig: Record<
  NotificationType,
  NotificationConfig
> = {
  "issue-update": {
    label: "Issue update",
    icon: FileText,
    color: "border-blue-400/20 bg-blue-500/10 text-blue-400",
  },

  announcement: {
    label: "Announcement",
    icon: Megaphone,
    color: "border-amber-400/20 bg-amber-500/10 text-amber-400",
  },

  opportunity: {
    label: "Opportunity",
    icon: BriefcaseBusiness,
    color: "border-emerald-400/20 bg-emerald-500/10 text-emerald-400",
  },
};

// =====================================================
// HELPERS
// =====================================================

function formatDate(value: string): string {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Unknown date";
  }

  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

// =====================================================
// NOTIFICATION ICON
// =====================================================

function NotificationIcon({
  type,
}: {
  type: NotificationType;
}) {
  const config = notificationConfig[type];

  const Icon = config?.icon ?? Bell;
  const color =
    config?.color ??
    "border-slate-400/20 bg-slate-500/10 text-slate-400";

  return (
    <div
      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border ${color}`}
    >
      <Icon size={19} strokeWidth={1.8} />
    </div>
  );
}

// =====================================================
// NOTIFICATION CARD
// =====================================================

function NotificationCard({
  notification,
  saving,
  disabled,
  onMarkAsRead,
}: {
  notification: CampusNotification;
  saving: boolean;
  disabled: boolean;
  onMarkAsRead: (notificationId: string) => void;
}) {
  const isUnread = !notification.readAt;

  const config = notificationConfig[notification.type];

  const label = config?.label ?? "Campus notification";

  return (
    <article
      className={`rounded-2xl border p-4 transition-colors duration-200 sm:p-5 ${
        isUnread
          ? "border-blue-400/25 bg-blue-500/[0.06]"
          : "border-[#292929] bg-[#141414]"
      }`}
    >
      <div className="flex items-start gap-3">
        <NotificationIcon type={notification.type} />

        <div className="min-w-0 flex-1">
          {/* CATEGORY */}

          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              {label}
            </span>

            {isUnread ? (
              <span className="rounded-full border border-blue-400/20 bg-blue-500/10 px-2 py-0.5 text-[9px] font-bold tracking-wide text-blue-300">
                NEW
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/20 bg-emerald-500/10 px-2 py-0.5 text-[9px] font-semibold text-emerald-400">
                <Check size={10} />
                READ
              </span>
            )}
          </div>

          {/* TITLE */}

          <h3 className="mt-2 break-words text-sm font-bold leading-relaxed text-white">
            {notification.title}
          </h3>

          {/* MESSAGE */}

          <p className="mt-2 whitespace-pre-line break-words text-xs leading-6 text-slate-300">
            {notification.message}
          </p>

          {/* FOOTER */}

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <span className="flex items-center gap-1.5 text-[10px] text-slate-500">
              <Clock3 size={12} />
              {formatDate(notification.createdAt)}
            </span>

            <div className="flex flex-wrap items-center gap-4">
              {notification.relatedIssueId && (
                <Link
                  to="/student/issues"
                  onClick={() => {
                    if (isUnread) {
                      onMarkAsRead(notification.id);
                    }
                  }}
                  className="inline-flex items-center gap-1 text-[10px] font-semibold text-blue-400 transition hover:text-blue-300"
                >
                  View issues
                  <ArrowUpRight size={12} />
                </Link>
              )}

              {isUnread && (
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => onMarkAsRead(notification.id)}
                  className="inline-flex min-h-8 items-center gap-1.5 text-[10px] font-semibold text-slate-400 transition hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {saving ? (
                    <>
                      <RefreshCw
                        size={12}
                        className="animate-spin"
                      />
                      Updating...
                    </>
                  ) : (
                    "Mark as read"
                  )}
                </button>
              )}
            </div>
          </div>
        </div>

        {/* UNREAD INDICATOR */}

        {isUnread && (
          <span
            className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full bg-blue-400"
            aria-label="Unread notification"
            title="Unread"
          />
        )}
      </div>
    </article>
  );
}

// =====================================================
// EMPTY STATE
// =====================================================

function EmptyState({
  filter,
  hasNotifications,
  onViewAll,
}: {
  filter: NotificationFilter;
  hasNotifications: boolean;
  onViewAll: () => void;
}) {
  const isUnreadFilter = filter === "unread";

  return (
    <div className="rounded-2xl border border-dashed border-[#353535] bg-[#141414] px-5 py-14 text-center">
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-[#303030] bg-[#1b1b1b] text-slate-400">
        {isUnreadFilter ? (
          <CheckCheck size={25} />
        ) : (
          <BellOff size={25} />
        )}
      </div>

      <h3 className="mt-4 text-sm font-semibold text-white">
        {isUnreadFilter
          ? "You're all caught up!"
          : "No notifications yet"}
      </h3>

      <p className="mx-auto mt-2 max-w-xs text-xs leading-relaxed text-slate-500">
        {isUnreadFilter
          ? "You have no unread notifications right now."
          : "Important campus announcements, opportunities and issue updates will appear here."}
      </p>

      {isUnreadFilter && hasNotifications && (
        <button
          type="button"
          onClick={onViewAll}
          className="mt-4 text-xs font-semibold text-blue-400 transition hover:text-blue-300"
        >
          View all notifications
        </button>
      )}
    </div>
  );
}

// =====================================================
// LOADING STATE
// =====================================================

function NotificationSkeleton() {
  return (
    <div className="space-y-3" aria-label="Loading notifications">
      {[1, 2, 3].map((item) => (
        <div
          key={item}
          className="animate-pulse rounded-2xl border border-[#292929] bg-[#141414] p-5"
        >
          <div className="flex gap-3">
            <div className="h-11 w-11 shrink-0 rounded-xl bg-[#292929]" />

            <div className="flex-1 space-y-3">
              <div className="h-2 w-24 rounded bg-[#292929]" />
              <div className="h-3 w-2/3 rounded bg-[#292929]" />
              <div className="h-2 w-full rounded bg-[#292929]" />
              <div className="h-2 w-4/5 rounded bg-[#292929]" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

// =====================================================
// NOTIFICATIONS PAGE
// =====================================================

export default function Notifications() {
  const { user, profile, loading: authLoading } = useAuth();

  const [notifications, setNotifications] = useState<
    CampusNotification[]
  >([]);

  const [filter, setFilter] =
    useState<NotificationFilter>("all");

  const [initialLoading, setInitialLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [savingAll, setSavingAll] = useState(false);

  const [savingNotificationId, setSavingNotificationId] =
    useState<string | null>(null);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const requestSequenceRef = useRef(0);

  // ===================================================
  // COUNTS
  // ===================================================

  const totalCount = notifications.length;

  const unreadCount = notifications.filter(
    (notification) => !notification.readAt,
  ).length;

  const readCount = totalCount - unreadCount;

  const filteredNotifications =
    filter === "unread"
      ? notifications.filter(
          (notification) => !notification.readAt,
        )
      : notifications;

  // ===================================================
  // FETCH NOTIFICATIONS
  // ===================================================

  const refreshNotifications = useCallback(
    async (showRefreshing = false) => {
      const requestId = ++requestSequenceRef.current;

      if (showRefreshing) {
        setRefreshing(true);
      }

      try {
        const result =
          await getStudentNotificationsFromDatabase();

        // Ignore an older request if a newer one has started.
        if (requestId !== requestSequenceRef.current) {
          return;
        }

        setNotifications(result);
        setError("");
      } catch (err) {
        if (requestId !== requestSequenceRef.current) {
          return;
        }

        setError(
          err instanceof Error
            ? err.message
            : "Unable to load notifications.",
        );
      } finally {
        if (requestId === requestSequenceRef.current) {
          setInitialLoading(false);
          setRefreshing(false);
        }
      }
    },
    [],
  );

  // ===================================================
  // INITIAL LOAD + REALTIME UPDATES
  // ===================================================

  useEffect(() => {
    if (authLoading) return;

    if (
      !user ||
      profile?.role !== "student" ||
      profile.account_status !== "active"
    ) {
      setNotifications([]);
      setError("An active student account is required to view notifications.");
      setInitialLoading(false);
      return;
    }

    let active = true;

    // Initial fetch.
    void refreshNotifications();

    // Refresh when returning to the page.
    const handleFocus = () => {
      if (active) {
        void refreshNotifications();
      }
    };

    // Refresh when the page becomes visible.
    const handleVisibilityChange = () => {
      if (
        active &&
        document.visibilityState === "visible"
      ) {
        void refreshNotifications();
      }
    };

    // Refresh when another CampusFlow component updates notifications.
    const handleNotificationUpdate = () => {
      if (active) {
        void refreshNotifications();
      }
    };

    window.addEventListener("focus", handleFocus);

    document.addEventListener(
      "visibilitychange",
      handleVisibilityChange,
    );

    window.addEventListener(
      "campusflow-notifications-updated",
      handleNotificationUpdate,
    );

    // Supabase Realtime: listen only for this student's notifications.
    const channel = supabase
      .channel(`student-notifications-${user.id}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "notifications",
          filter: `recipient_id=eq.${user.id}`,
        },
        () => {
          if (active) {
            void refreshNotifications();
          }
        },
      )
      .subscribe();

    return () => {
      active = false;

      // Invalidate pending requests when the component unmounts.
      requestSequenceRef.current += 1;

      window.removeEventListener("focus", handleFocus);

      document.removeEventListener(
        "visibilitychange",
        handleVisibilityChange,
      );

      window.removeEventListener(
        "campusflow-notifications-updated",
        handleNotificationUpdate,
      );

      void supabase.removeChannel(channel);
    };
  }, [
    authLoading,
    user,
    profile?.role,
    profile?.account_status,
    refreshNotifications,
  ]);

  // ===================================================
  // MARK ONE NOTIFICATION AS READ
  // ===================================================

  async function handleMarkAsRead(notificationId: string) {
    if (savingNotificationId || savingAll) return;

    setSavingNotificationId(notificationId);
    setError("");
    setSuccess("");

    try {
      await markNotificationAsReadInDatabase(notificationId);

      const readAt = new Date().toISOString();

      // Update the interface immediately.
      setNotifications((previous) =>
        previous.map((notification) =>
          notification.id === notificationId
            ? {
                ...notification,
                readAt,
              }
            : notification,
        ),
      );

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
    if (
      unreadCount === 0 ||
      savingAll ||
      savingNotificationId
    ) {
      return;
    }

    setSavingAll(true);
    setError("");
    setSuccess("");

    try {
      await markAllNotificationsAsReadInDatabase();

      const readAt = new Date().toISOString();

      setNotifications((previous) =>
        previous.map((notification) =>
          notification.readAt
            ? notification
            : {
                ...notification,
                readAt,
              },
        ),
      );

      setSuccess("All notifications marked as read.");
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
  // PAGE UI
  // ===================================================

  return (
    <div className="mx-auto w-full max-w-5xl space-y-6 pb-8">

      {/* HEADER */}

      <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-blue-400">
            <Bell size={15} />
            Campus updates
          </div>

          <h1 className="mt-2 text-2xl font-bold tracking-tight text-white sm:text-3xl">
            Notifications
          </h1>

          <p className="mt-1 text-xs leading-relaxed text-slate-400 sm:text-sm">
            Stay updated with your campus activities and requests.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void refreshNotifications(true)}
          disabled={initialLoading || refreshing}
          className="inline-flex min-h-10 items-center justify-center gap-2 self-start rounded-xl border border-[#303030] bg-[#171717] px-4 text-xs font-semibold text-slate-300 transition hover:border-blue-400/40 hover:bg-[#202020] disabled:cursor-not-allowed disabled:opacity-50"
        >
          <RefreshCw
            size={14}
            className={refreshing ? "animate-spin" : ""}
          />
          {refreshing ? "Refreshing..." : "Refresh"}
        </button>
      </header>

      {/* SUMMARY CARDS */}

      <section className="grid grid-cols-2 gap-3 sm:grid-cols-3">

        <div className="rounded-2xl border border-[#292929] bg-[#141414] p-4">
          <div className="flex items-center gap-2 text-slate-400">
            <Inbox size={16} />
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
              Unread
            </span>
          </div>

          <p className="mt-3 text-2xl font-bold tabular-nums text-white">
            {unreadCount}
          </p>

          <p className="mt-1 text-[10px] text-slate-400">
            Waiting for your attention
          </p>
        </div>

        <div className="col-span-2 rounded-2xl border border-emerald-400/20 bg-emerald-500/[0.05] p-4 sm:col-span-1">
          <div className="flex items-center gap-2 text-emerald-300">
            <CheckCheck size={16} />
            <span className="text-xs font-medium">
              Read
            </span>
          </div>

          <p className="mt-3 text-2xl font-bold tabular-nums text-white">
            {readCount}
          </p>

          <p className="mt-1 text-[10px] text-slate-400">
            Already viewed
          </p>
        </div>
      </section>

      {/* PRIVACY INFORMATION */}

      <div className="flex items-start gap-3 rounded-xl border border-blue-400/20 bg-blue-500/[0.06] p-4">
        <ShieldCheck
          size={19}
          className="mt-0.5 shrink-0 text-blue-300"
        />

        <div>
          <p className="text-xs font-semibold text-blue-200">
            Private notifications
          </p>

          <p className="mt-1 text-xs leading-relaxed text-slate-300">
            These notifications are linked to your student account.
            Your private issue information is not shared with other students.
          </p>
        </div>
      </div>

      {/* ERROR MESSAGE */}

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-red-400/20 bg-red-500/10 px-4 py-3 text-xs leading-relaxed text-red-300"
        >
          <BellOff size={15} className="mt-0.5 shrink-0" />
          <p>{error}</p>
        </div>
      )}

      {/* SUCCESS MESSAGE */}

      {success && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-xl border border-emerald-400/20 bg-emerald-500/10 px-4 py-3 text-xs leading-relaxed text-emerald-300"
        >
          <CheckCircle2Icon />
          {success}
        </div>
      )}

      {/* NOTIFICATION CONTROLS */}

      <section>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-base font-bold text-white">
              Your activity
            </h2>

            <p className="mt-1 text-[11px] text-slate-500">
              View your recent notifications and updates.
            </p>
          </div>

          <button
            type="button"
            onClick={() => void handleMarkAllAsRead()}
            disabled={
              unreadCount === 0 ||
              savingAll ||
              savingNotificationId !== null
            }
            className="inline-flex min-h-9 items-center justify-center gap-2 self-start rounded-xl border border-[#303030] bg-[#171717] px-3 text-[10px] font-semibold text-slate-300 transition hover:border-blue-400/30 hover:bg-[#202020] disabled:cursor-not-allowed disabled:opacity-40"
          >
            {savingAll ? (
              <RefreshCw size={14} className="animate-spin" />
            ) : (
              <CheckCheck size={14} />
            )}

            {savingAll
              ? "Updating..."
              : "Mark all as read"}
          </button>
        </div>

        {/* FILTERS */}

        <div
          className="mt-4 inline-flex items-center gap-1 rounded-xl border border-[#292929] bg-[#141414] p-1"
          role="group"
          aria-label="Filter notifications"
        >
          {(
            [
              { value: "all", label: "All" },
              { value: "unread", label: "Unread" },
            ] as const
          ).map((item) => (
            <button
              key={item.value}
              type="button"
              aria-pressed={filter === item.value}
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

        {/* NOTIFICATION LIST */}

        <div className="mt-4 space-y-3" aria-live="polite">
          {initialLoading ? (
            <NotificationSkeleton />
          ) : filteredNotifications.length === 0 ? (
            <EmptyState
              filter={filter}
              hasNotifications={totalCount > 0}
              onViewAll={() => setFilter("all")}
            />
          ) : (
            filteredNotifications.map((notification) => (
              <NotificationCard
                key={notification.id}
                notification={notification}
                saving={savingNotificationId === notification.id}
                disabled={
                  savingNotificationId !== null || savingAll
                }
                onMarkAsRead={(id) => {
                  void handleMarkAsRead(id);
                }}
              />
            ))
          )}
        </div>
      </section>

      {/* FOOTER */}

      <footer className="flex items-center gap-2 border-t border-[#292929] pt-4 text-[10px] leading-relaxed text-slate-500">
        <ShieldCheck size={13} className="shrink-0" />

        Notifications are securely stored in your CampusFlow account
        and synced from the database.
      </footer>
    </div>
  );
}

// =====================================================
// SMALL SUCCESS ICON
// =====================================================

function CheckCircle2Icon() {
  return (
    <CheckCheck
      size={15}
      className="shrink-0 text-emerald-400"
    />
  );
}