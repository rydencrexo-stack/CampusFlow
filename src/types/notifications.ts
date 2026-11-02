export type NotificationType =
  | "issue-update"
  | "announcement"
  | "opportunity";

export interface CampusNotification {
  id: string;
  recipientId: string;

  type: NotificationType;

  title: string;
  message: string;

  relatedIssueId?: string;

  createdAt: string;
  readAt?: string;
}