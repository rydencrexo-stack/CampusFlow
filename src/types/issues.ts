export type IssueType =
  | "complaint"
  | "suggestion"
  | "feedback";

export type IssueCategory =
  | "Classroom & Infrastructure"
  | "IT & Network"
  | "Cleanliness"
  | "Faculty & Academics"
  | "Administration"
  | "Safety & Security"
  | "Other";

export type IssueStatus =
  | "submitted"
  | "under-review"
  | "in-progress"
  | "resolved"
  | "rejected";

// Records every time an administrator reveals
// the identity behind a confidential submission.
export interface IssueIdentityReveal {
  id: string;
  adminId: string;
  adminName: string;
  reason: string;
  revealedAt: string;
}

export interface CampusIssue {
  id: string;

  // Original submitter identity is retained.
  // Admin UI will mask these details for confidential issues.
  studentId: string;
  studentName: string;

  // Whether the student chose confidential reporting.
  isConfidential: boolean;

  // Identity reveal audit history.
  identityRevealHistory?: IssueIdentityReveal[];

  type: IssueType;
  category: IssueCategory;

  title: string;
  description: string;
  location: string;

  attachmentName?: string;

  status: IssueStatus;

  adminResponse?: string;
  respondedBy?: string;
  respondedAt?: string;

  createdAt: string;
  updatedAt: string;
}