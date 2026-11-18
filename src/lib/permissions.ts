import { Role } from "@prisma/client";

/**
 * Resources managed across the EstateCore platform
 */
export type AppResource =
  | "projects"
  | "properties"
  | "units"
  | "leads"
  | "calls"
  | "site_visits"
  | "deals"
  | "tasks"
  | "expenses"
  | "financial_reports"
  | "operational_reports"
  | "staff"
  | "attendance"
  | "import"
  | "export"
  | "integrations"
  | "audit_logs";

/**
 * Standard CRUD & business operations
 */
export type AppAction =
  | "view"
  | "create"
  | "edit"
  | "delete"
  | "assign"
  | "export"
  | "manage"
  | "approve";

/**
 * Record ownership / scoping rule
 */
export type ScopeRule = "ALL" | "ASSIGNED_ONLY" | "NONE";

export interface PermissionDefinition {
  can: boolean;
  scope?: ScopeRule;
}

/**
 * Six Roles + Legacy compatibility mapping
 */
export const PERMISSION_MATRIX: Record<
  Role,
  Partial<Record<AppResource, Partial<Record<AppAction, PermissionDefinition>>>>
> = {
  // 1. SUPER_ADMIN: Unrestricted access across system, users, configuration and logs
  SUPER_ADMIN: {
    projects: { view: { can: true, scope: "ALL" }, create: { can: true }, edit: { can: true }, delete: { can: true } },
    properties: { view: { can: true, scope: "ALL" }, create: { can: true }, edit: { can: true }, delete: { can: true } },
    units: { view: { can: true, scope: "ALL" }, create: { can: true }, edit: { can: true }, delete: { can: true } },
    leads: { view: { can: true, scope: "ALL" }, create: { can: true }, edit: { can: true }, delete: { can: true }, assign: { can: true } },
    calls: { view: { can: true, scope: "ALL" }, create: { can: true }, edit: { can: true } },
    site_visits: { view: { can: true, scope: "ALL" }, create: { can: true }, edit: { can: true }, delete: { can: true } },
    deals: { view: { can: true, scope: "ALL" }, create: { can: true }, edit: { can: true }, delete: { can: true } },
    tasks: { view: { can: true, scope: "ALL" }, create: { can: true }, edit: { can: true }, delete: { can: true } },
    expenses: { view: { can: true, scope: "ALL" }, create: { can: true }, edit: { can: true }, delete: { can: true }, approve: { can: true } },
    financial_reports: { view: { can: true, scope: "ALL" }, export: { can: true } },
    operational_reports: { view: { can: true, scope: "ALL" }, export: { can: true } },
    staff: { view: { can: true, scope: "ALL" }, create: { can: true }, edit: { can: true }, manage: { can: true } },
    attendance: { view: { can: true, scope: "ALL" }, create: { can: true }, edit: { can: true }, approve: { can: true }, manage: { can: true }, export: { can: true } },
    import: { create: { can: true }, manage: { can: true } },
    export: { export: { can: true }, manage: { can: true } },
    integrations: { view: { can: true, scope: "ALL" }, edit: { can: true }, manage: { can: true } },
    audit_logs: { view: { can: true, scope: "ALL" } },
  },

  // 2. ADMIN: Full agency management except destroying audit logs or modifying super admin config
  ADMIN: {
    projects: { view: { can: true, scope: "ALL" }, create: { can: true }, edit: { can: true }, delete: { can: true } },
    properties: { view: { can: true, scope: "ALL" }, create: { can: true }, edit: { can: true }, delete: { can: true } },
    units: { view: { can: true, scope: "ALL" }, create: { can: true }, edit: { can: true }, delete: { can: true } },
    leads: { view: { can: true, scope: "ALL" }, create: { can: true }, edit: { can: true }, assign: { can: true } },
    calls: { view: { can: true, scope: "ALL" }, create: { can: true }, edit: { can: true } },
    site_visits: { view: { can: true, scope: "ALL" }, create: { can: true }, edit: { can: true } },
    deals: { view: { can: true, scope: "ALL" }, create: { can: true }, edit: { can: true } },
    tasks: { view: { can: true, scope: "ALL" }, create: { can: true }, edit: { can: true } },
    expenses: { view: { can: true, scope: "ALL" }, create: { can: true }, edit: { can: true }, approve: { can: true } },
    financial_reports: { view: { can: true, scope: "ALL" }, export: { can: true } },
    operational_reports: { view: { can: true, scope: "ALL" }, export: { can: true } },
    staff: { view: { can: true, scope: "ALL" }, create: { can: true }, edit: { can: true }, manage: { can: true } },
    attendance: { view: { can: true, scope: "ALL" }, create: { can: true }, edit: { can: true }, approve: { can: true }, manage: { can: true }, export: { can: true } },
    import: { create: { can: true }, manage: { can: true } },
    export: { export: { can: true } },
    integrations: { view: { can: true, scope: "ALL" }, edit: { can: true } },
    audit_logs: { view: { can: true, scope: "ALL" } },
  },

  // 3. SALES_MANAGER: Oversee leads, team assignments, inventory and operational pipeline
  SALES_MANAGER: {
    projects: { view: { can: true, scope: "ALL" }, create: { can: false }, edit: { can: false } },
    properties: { view: { can: true, scope: "ALL" }, create: { can: true }, edit: { can: true } },
    units: { view: { can: true, scope: "ALL" }, create: { can: true }, edit: { can: true } },
    leads: { view: { can: true, scope: "ALL" }, create: { can: true }, edit: { can: true }, assign: { can: true } },
    calls: { view: { can: true, scope: "ALL" }, create: { can: true }, edit: { can: true } },
    site_visits: { view: { can: true, scope: "ALL" }, create: { can: true }, edit: { can: true } },
    deals: { view: { can: true, scope: "ALL" }, create: { can: true }, edit: { can: true } },
    tasks: { view: { can: true, scope: "ALL" }, create: { can: true }, edit: { can: true } },
    expenses: { view: { can: true, scope: "ASSIGNED_ONLY" }, create: { can: true }, edit: { can: true, scope: "ASSIGNED_ONLY" } },
    financial_reports: { view: { can: false } },
    operational_reports: { view: { can: true, scope: "ALL" }, export: { can: false } },
    staff: { view: { can: true, scope: "ALL" }, manage: { can: false } },
    attendance: { view: { can: true, scope: "ALL" }, create: { can: true }, edit: { can: true }, approve: { can: true } },
    import: { create: { can: true } },
    export: { export: { can: false } },
    integrations: { view: { can: false } },
    audit_logs: { view: { can: false } },
  },

  // 4. CALLING_EXECUTIVE: Focused on calling pending queue, call logging, qualification
  CALLING_EXECUTIVE: {
    projects: { view: { can: true, scope: "ALL" } },
    properties: { view: { can: true, scope: "ALL" } },
    units: { view: { can: true, scope: "ALL" } },
    leads: { view: { can: true, scope: "ASSIGNED_ONLY" }, create: { can: true }, edit: { can: true } },
    calls: { view: { can: true, scope: "ASSIGNED_ONLY" }, create: { can: true }, edit: { can: true } },
    site_visits: { view: { can: true, scope: "ASSIGNED_ONLY" }, create: { can: true } },
    deals: { view: { can: false } },
    tasks: { view: { can: true, scope: "ASSIGNED_ONLY" }, create: { can: true }, edit: { can: true } },
    expenses: { view: { can: true, scope: "ASSIGNED_ONLY" }, create: { can: true }, edit: { can: true, scope: "ASSIGNED_ONLY" } },
    financial_reports: { view: { can: false } },
    operational_reports: { view: { can: false } },
    staff: { view: { can: false } },
    attendance: { view: { can: true, scope: "ASSIGNED_ONLY" }, create: { can: true }, edit: { can: true, scope: "ASSIGNED_ONLY" } },
    import: { create: { can: false } },
    export: { export: { can: false } },
    integrations: { view: { can: false } },
    audit_logs: { view: { can: false } },
  },

  // 5. SALES_PERSON: Manages assigned buyers, project recommendations, site visits, deal negotiation
  SALES_PERSON: {
    projects: { view: { can: true, scope: "ALL" } },
    properties: { view: { can: true, scope: "ALL" } },
    units: { view: { can: true, scope: "ALL" } },
    leads: { view: { can: true, scope: "ASSIGNED_ONLY" }, create: { can: true }, edit: { can: true } },
    calls: { view: { can: true, scope: "ASSIGNED_ONLY" }, create: { can: true }, edit: { can: true } },
    site_visits: { view: { can: true, scope: "ASSIGNED_ONLY" }, create: { can: true }, edit: { can: true } },
    deals: { view: { can: true, scope: "ASSIGNED_ONLY" }, create: { can: true }, edit: { can: true } },
    tasks: { view: { can: true, scope: "ASSIGNED_ONLY" }, create: { can: true }, edit: { can: true } },
    expenses: { view: { can: true, scope: "ASSIGNED_ONLY" }, create: { can: true }, edit: { can: true, scope: "ASSIGNED_ONLY" } },
    financial_reports: { view: { can: false } },
    operational_reports: { view: { can: false } },
    staff: { view: { can: false } },
    attendance: { view: { can: true, scope: "ASSIGNED_ONLY" }, create: { can: true }, edit: { can: true, scope: "ASSIGNED_ONLY" } },
    import: { create: { can: false } },
    export: { export: { can: false } },
    integrations: { view: { can: false } },
    audit_logs: { view: { can: false } },
  },

  // 6. ACCOUNTS_REPORTING: Read-only access to financial reports, bookings, deals, expense review
  ACCOUNTS_REPORTING: {
    projects: { view: { can: true, scope: "ALL" } },
    properties: { view: { can: true, scope: "ALL" } },
    units: { view: { can: true, scope: "ALL" } },
    leads: { view: { can: true, scope: "ALL" } },
    calls: { view: { can: false } },
    site_visits: { view: { can: true, scope: "ALL" } },
    deals: { view: { can: true, scope: "ALL" } },
    tasks: { view: { can: true, scope: "ASSIGNED_ONLY" }, create: { can: true } },
    expenses: { view: { can: true, scope: "ALL" }, edit: { can: true }, approve: { can: true } },
    financial_reports: { view: { can: true, scope: "ALL" }, export: { can: true } },
    operational_reports: { view: { can: true, scope: "ALL" }, export: { can: true } },
    staff: { view: { can: false } },
    attendance: { view: { can: true, scope: "ALL" }, export: { can: true } },
    import: { create: { can: false } },
    export: { export: { can: true } },
    integrations: { view: { can: false } },
    audit_logs: { view: { can: false } },
  },

  // Legacy OWNER Compatibility (Full admin capabilities)
  OWNER: {
    projects: { view: { can: true, scope: "ALL" }, create: { can: true }, edit: { can: true }, delete: { can: true } },
    properties: { view: { can: true, scope: "ALL" }, create: { can: true }, edit: { can: true }, delete: { can: true } },
    units: { view: { can: true, scope: "ALL" }, create: { can: true }, edit: { can: true }, delete: { can: true } },
    leads: { view: { can: true, scope: "ALL" }, create: { can: true }, edit: { can: true }, delete: { can: true }, assign: { can: true } },
    calls: { view: { can: true, scope: "ALL" }, create: { can: true }, edit: { can: true } },
    site_visits: { view: { can: true, scope: "ALL" }, create: { can: true }, edit: { can: true }, delete: { can: true } },
    deals: { view: { can: true, scope: "ALL" }, create: { can: true }, edit: { can: true }, delete: { can: true } },
    tasks: { view: { can: true, scope: "ALL" }, create: { can: true }, edit: { can: true }, delete: { can: true } },
    expenses: { view: { can: true, scope: "ALL" }, create: { can: true }, edit: { can: true }, delete: { can: true }, approve: { can: true } },
    financial_reports: { view: { can: true, scope: "ALL" }, export: { can: true } },
    operational_reports: { view: { can: true, scope: "ALL" }, export: { can: true } },
    staff: { view: { can: true, scope: "ALL" }, create: { can: true }, edit: { can: true }, manage: { can: true } },
    attendance: { view: { can: true, scope: "ALL" }, create: { can: true }, edit: { can: true }, approve: { can: true }, manage: { can: true }, export: { can: true } },
    import: { create: { can: true }, manage: { can: true } },
    export: { export: { can: true }, manage: { can: true } },
    integrations: { view: { can: true, scope: "ALL" }, edit: { can: true }, manage: { can: true } },
    audit_logs: { view: { can: true, scope: "ALL" } },
  },

  // Legacy STAFF Compatibility (Same as SALES_PERSON)
  STAFF: {
    projects: { view: { can: true, scope: "ALL" } },
    properties: { view: { can: true, scope: "ALL" } },
    units: { view: { can: true, scope: "ALL" } },
    leads: { view: { can: true, scope: "ASSIGNED_ONLY" }, create: { can: true }, edit: { can: true } },
    calls: { view: { can: true, scope: "ASSIGNED_ONLY" }, create: { can: true }, edit: { can: true } },
    site_visits: { view: { can: true, scope: "ASSIGNED_ONLY" }, create: { can: true }, edit: { can: true } },
    deals: { view: { can: true, scope: "ASSIGNED_ONLY" }, create: { can: true }, edit: { can: true } },
    tasks: { view: { can: true, scope: "ASSIGNED_ONLY" }, create: { can: true }, edit: { can: true } },
    expenses: { view: { can: true, scope: "ASSIGNED_ONLY" }, create: { can: true }, edit: { can: true, scope: "ASSIGNED_ONLY" } },
    financial_reports: { view: { can: false } },
    operational_reports: { view: { can: false } },
    staff: { view: { can: false } },
    attendance: { view: { can: true, scope: "ASSIGNED_ONLY" }, create: { can: true }, edit: { can: true, scope: "ASSIGNED_ONLY" } },
    import: { create: { can: false } },
    export: { export: { can: false } },
    integrations: { view: { can: false } },
    audit_logs: { view: { can: false } },
  },
};

/**
 * Check if a role has permission for a specific resource and action
 */
export function hasPermission(
  role: Role | string | undefined | null,
  resource: AppResource,
  action: AppAction
): boolean {
  if (!role) return false;
  const rolePermissions = PERMISSION_MATRIX[role as Role];
  if (!rolePermissions) return false;
  const resourcePerm = rolePermissions[resource];
  if (!resourcePerm) return false;
  const actionPerm = resourcePerm[action];
  return Boolean(actionPerm?.can);
}

/**
 * Get scoping rule for querying records ('ALL' | 'ASSIGNED_ONLY' | 'NONE')
 */
export function getResourceScope(
  role: Role | string | undefined | null,
  resource: AppResource,
  action: AppAction = "view"
): ScopeRule {
  if (!role) return "NONE";
  const rolePermissions = PERMISSION_MATRIX[role as Role];
  if (!rolePermissions) return "NONE";
  const resourcePerm = rolePermissions[resource];
  if (!resourcePerm) return "NONE";
  const actionPerm = resourcePerm[action];
  if (!actionPerm?.can) return "NONE";
  return actionPerm.scope || "ALL";
}

/**
 * Convenience helper to determine if user has full administrative privileges
 */
export function isAdministrativeRole(role: Role | string | undefined | null): boolean {
  if (!role) return false;
  return role === "SUPER_ADMIN" || role === "ADMIN" || role === "OWNER";
}

/**
 * Enforces permission check on server-side or throws FORBIDDEN error
 */
export function assertPermission(
  user: { role: Role | string; id: string } | null | undefined,
  resource: AppResource,
  action: AppAction
) {
  if (!user) {
    throw new Error("UNAUTHORIZED");
  }
  if (!hasPermission(user.role, resource, action)) {
    throw new Error(`FORBIDDEN: Role '${user.role}' lacks '${action}' on '${resource}'`);
  }
}

