export type OpportunityCategory =
  | "Internship"
  | "Placement"
  | "Scholarship"
  | "Hackathon"
  | "Workshop"
  | "Competition"
  | "Event";

export type OpportunityWorkMode =
  | "Remote"
  | "On-site"
  | "Hybrid"
  | "Not applicable";

export type OpportunityCompensation =
  | "Paid"
  | "Unpaid"
  | "Not applicable";

export type OpportunityStatus =
  | "Draft"
  | "Published"
  | "Archived";

export interface CareerOpportunity {
  id: string;

  title: string;
  organization: string;
  category: OpportunityCategory;

  description: string;
  location: string;

  workMode: OpportunityWorkMode;
  compensation: OpportunityCompensation;

  stipend?: string;

  eligibleCourses: string[];
  eligibleYears: string[];

  eligibilityDetails: string;

  deadline?: string;

  applicationUrl: string;

  status: OpportunityStatus;

  createdBy: string;
  createdAt: string;
  updatedAt: string;
  publishedAt?: string;
}

export interface OpportunityBookmark {
  id: string;
  studentId: string;
  opportunityId: string;
  savedAt: string;
}

export interface OpportunityApplication {
  id: string;
  studentId: string;
  opportunityId: string;

  status:
    | "Interested"
    | "Applied"
    | "Shortlisted"
    | "Rejected"
    | "Selected";

  appliedAt?: string;
  updatedAt: string;
}