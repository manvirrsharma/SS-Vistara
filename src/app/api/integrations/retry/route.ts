import { NextRequest, NextResponse } from "next/server";
import { authenticateRetryTrigger, executeScheduledRetries } from "@/lib/integrations/retryController";
import { getCurrentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

/**
 * Scheduled / Triggered Retry Runner Endpoint
 *
 * Authentication:
 * 1. Server-side Cron Secret Header: `Authorization: Bearer <CRON_SECRET>` or `x-cron-secret: <CRON_SECRET>`
 *    configured via `process.env.CRON_SECRET`.
 * 2. Alternatively, an authenticated Administrator session with `integrations:edit` permission.
 *
 * Any request lacking both valid cron secret and admin permissions is rejected with 401/403.
 */
export async function POST(req: NextRequest) {
  let sessionUser = null;
  try {
    sessionUser = await getCurrentUser();
  } catch {
    // Unauthenticated or background invocation
  }

  const auth = authenticateRetryTrigger(req, sessionUser);

  if (!auth.isAuthenticated) {
    return NextResponse.json(
      { error: auth.error || "Unauthorized" },
      { status: auth.statusCode || 401 }
    );
  }

  try {
    const { searchParams } = new URL(req.url);
    const batchSize = parseInt(searchParams.get("batchSize") || "10", 10);
    const staleThresholdMinutes = parseInt(searchParams.get("staleThreshold") || "30", 10);

    const summary = await executeScheduledRetries({
      batchSize,
      staleThresholdMinutes,
    });

    return NextResponse.json({
      success: true,
      authType: auth.authType,
      summary,
    });
  } catch (error: any) {
    console.error("Retry runner execution failed:", error);
    return NextResponse.json(
      { error: "Internal error executing integration retries.", message: error.message },
      { status: 500 }
    );
  }
}
