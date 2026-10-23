import { NextRequest } from "next/server";
import { runPendingRetries, RetryRunnerOptions, RetryExecutionSummary } from "./retryRunner";
import { hasPermission } from "../permissions";

export interface ScheduledRetryRequestAuth {
  isAuthenticated: boolean;
  authType: string;
  error?: string;
  statusCode?: number;
}

/**
 * Validates authentication for scheduled or manual retry runs.
 * Supports:
 * 1. CRON_SECRET header (`Authorization: Bearer <token>` or `x-cron-secret: <token>`)
 * 2. Pre-authenticated administrative user session
 */
export function authenticateRetryTrigger(
  req: NextRequest,
  sessionUser?: { id: string; role: any } | null
): ScheduledRetryRequestAuth {
  const configuredCronSecret = process.env.CRON_SECRET?.trim();
  const authHeader = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "").trim();
  const cronSecretHeader = req.headers.get("x-cron-secret")?.trim();

  if (
    configuredCronSecret &&
    ((authHeader && authHeader === configuredCronSecret) ||
      (cronSecretHeader && cronSecretHeader === configuredCronSecret))
  ) {
    return {
      isAuthenticated: true,
      authType: "cron_secret",
    };
  }

  if (sessionUser) {
    if (hasPermission(sessionUser.role, "integrations", "edit")) {
      return {
        isAuthenticated: true,
        authType: `session:${sessionUser.role}`,
      };
    }
    return {
      isAuthenticated: false,
      authType: "session_forbidden",
      error: `FORBIDDEN: Role '${sessionUser.role}' lacks permission to execute integration retries.`,
      statusCode: 403,
    };
  }

  return {
    isAuthenticated: false,
    authType: "unauthorized",
    error: "Unauthorized: Missing valid CRON_SECRET header or administrator session.",
    statusCode: 401,
  };
}

/**
 * Core business coordinator for executing retries safely.
 */
export async function executeScheduledRetries(
  options: RetryRunnerOptions = {}
): Promise<RetryExecutionSummary> {
  return await runPendingRetries(options);
}
