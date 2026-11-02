import type { CampusNotification } from "../types/notifications";

import type { IssueStatus } from "../types/issues";

import { getCurrentSession } from "./auth";

import { readStorage, writeStorage } from "./storage";
import { supabase } from "./supabase";

const NOTIFICATIONS_STORAGE_KEY = "campusflow_notifications";

export class NotificationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "NotificationError";
  }
}

// Read all notifications.
function readNotifications(): CampusNotification[] {
  return readStorage<CampusNotification[]>(NOTIFICATIONS_STORAGE_KEY, []);
}

// Save notifications.
function saveNotifications(notifications: CampusNotification[]): void {
  const saved = writeStorage(NOTIFICATIONS_STORAGE_KEY, notifications);

  if (!saved) {
    throw new NotificationError(
      "Unable to save notification. Please try again.",
    );
  }

  window.dispatchEvent(new Event("campusflow-notifications-updated"));
}

// Require an authenticated student.
function requireStudentSession() {
  const session = getCurrentSession();

  if (!session?.authenticated || session.role !== "student") {
    throw new NotificationError("Please sign in with your student account.");
  }

  return session;
}

// Require an authenticated administrator.
function requireAdminSession() {
  const session = getCurrentSession();

  if (!session?.authenticated || session.role !== "admin") {
    throw new NotificationError(
      "Only administrators can create issue notifications.",
    );
  }

  return session;
}

const statusLabels: Record<IssueStatus, string> = {
  submitted: "Submitted",
  "under-review": "Under Review",
  "in-progress": "In Progress",
  resolved: "Resolved",
  rejected: "Rejected",
};

// Create a notification when an administrator updates an issue.
export function createIssueUpdateNotification(data: {
  studentId: string;
  issueId: string;
  issueTitle: string;
  status: IssueStatus;
  adminResponse?: string;
}): CampusNotification {
  requireAdminSession();

  const messageParts = [
    `Your issue "${data.issueTitle}" is now ${statusLabels[data.status]}.`,
  ];

  if (data.adminResponse?.trim()) {
    messageParts.push(`Administration response: ${data.adminResponse.trim()}`);
  }

  const notification: CampusNotification = {
    id: crypto.randomUUID(),

    recipientId: data.studentId,

    type: "issue-update",

    title: "Your issue has been updated",

    message: messageParts.join("\n\n"),

    relatedIssueId: data.issueId,

    createdAt: new Date().toISOString(),
  };

  const notifications = readNotifications();

  saveNotifications([notification, ...notifications]);

  return notification;
}

// Get notifications belonging only to the signed-in student.
export function getStudentNotifications(): CampusNotification[] {
  const session = requireStudentSession();

  return readNotifications()
    .filter((notification) => notification.recipientId === session.userId)
    .sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    );
}

// Get the unread notification count.
export function getUnreadNotificationCount(): number {
  return getStudentNotifications().filter(
    (notification) => !notification.readAt,
  ).length;
}

// Mark one notification as read.
export function markNotificationAsRead(notificationId: string): void {
  const session = requireStudentSession();

  const notifications = readNotifications();

  const notification = notifications.find(
    (item) => item.id === notificationId && item.recipientId === session.userId,
  );

  if (!notification || notification.readAt) {
    return;
  }

  const updatedNotifications = notifications.map((item) =>
    item.id === notificationId && item.recipientId === session.userId
      ? {
          ...item,
          readAt: new Date().toISOString(),
        }
      : item,
  );

  saveNotifications(updatedNotifications);
}

// Mark all notifications belonging to the student as read.
export function markAllNotificationsAsRead(): void {
  const session = requireStudentSession();

  const now = new Date().toISOString();

  const updatedNotifications = readNotifications().map((notification) =>
    notification.recipientId === session.userId && !notification.readAt
      ? {
          ...notification,
          readAt: now,
        }
      : notification,
  );

  saveNotifications(updatedNotifications);
}

// =====================================================
// SUPABASE NOTIFICATIONS
// =====================================================

type SupabaseNotificationRow = {
  id: string;
  recipient_id: string;
  type: string;
  title: string;
  message: string;
  related_issue_id: string | null;
  created_at: string;
  read_at: string | null;
};

type AppNotificationType =
  | "issue-update"
  | "announcement"
  | "opportunity";

async function getNotificationUserId(): Promise<string> {
  const { data, error } = await supabase.auth.getUser();

  if (error) {
    throw new NotificationError(error.message);
  }

  if (!data.user) {
    throw new NotificationError(
      "Please sign in to view your notifications.",
    );
  }

  return data.user.id;
}

function mapSupabaseNotification(
  row: SupabaseNotificationRow,
) {
  return {
    id: row.id,
    recipientId: row.recipient_id,
    type: row.type as AppNotificationType,
    title: row.title,
    message: row.message,
    relatedIssueId: row.related_issue_id ?? undefined,
    createdAt: row.created_at,
    readAt: row.read_at ?? undefined,
  };
}

function notifyNotificationChange() {
  window.dispatchEvent(
    new Event("campusflow-notifications-updated"),
  );
}

// Fetch notifications belonging to the signed-in student.
export async function getStudentNotificationsFromDatabase() {
  const studentId = await getNotificationUserId();

  const { data, error } = await supabase
    .from("notifications")
    .select(
      "id, recipient_id, type, title, message, related_issue_id, created_at, read_at",
    )
    .eq("recipient_id", studentId)
    .order("created_at", {
      ascending: false,
    });

  if (error) {
    throw new NotificationError(
      `Unable to load notifications: ${error.message}`,
    );
  }

  return (data ?? []).map((row) =>
    mapSupabaseNotification(
      row as SupabaseNotificationRow,
    ),
  );
}

// Mark one notification as read.
export async function markNotificationAsReadInDatabase(
  notificationId: string,
): Promise<void> {
  const studentId = await getNotificationUserId();

  const { error } = await supabase
    .from("notifications")
    .update({
      read_at: new Date().toISOString(),
    })
    .eq("id", notificationId)
    .eq("recipient_id", studentId)
    .is("read_at", null);

  if (error) {
    throw new NotificationError(
      `Unable to mark notification as read: ${error.message}`,
    );
  }

  notifyNotificationChange();
}

// Mark all the student's unread notifications as read.
export async function markAllNotificationsAsReadInDatabase(): Promise<void> {
  const studentId = await getNotificationUserId();

  const { error } = await supabase
    .from("notifications")
    .update({
      read_at: new Date().toISOString(),
    })
    .eq("recipient_id", studentId)
    .is("read_at", null);

  if (error) {
    throw new NotificationError(
      `Unable to update notifications: ${error.message}`,
    );
  }

  notifyNotificationChange();
}