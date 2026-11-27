export type AppPage =
  | "DASHBOARD"
  | "INVOICES"
  | "FINANCE"
  | "PROJECTS"
  | "CLIENTS"
  | "REPORTS"
  | "USERS"
  | "SETTINGS";

export interface NavigationContext {
  currentPage: AppPage;
  navigateTo: (page: AppPage, params?: Record<string, string>) => void;
  pageParams?: Record<string, string>;
}
