import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { NextRequest } from "next/server";
import { prisma } from "./prisma";
import { Role, AccountStatus } from "@prisma/client";

const SECRET_KEY = new TextEncoder().encode(
  process.env.JWT_SECRET || "fallback-secret-at-least-32-chars-long-agency"
);

const SESSION_COOKIE_NAME = "agency_session";

export interface SessionPayload {
  userId: string;
  email: string;
  role: Role;
  name: string;
}

export async function createSessionToken(payload: SessionPayload): Promise<string> {
  return await new SignJWT({ ...payload })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(SECRET_KEY);
}

export async function verifySessionToken(token: string): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, SECRET_KEY);
    return payload as unknown as SessionPayload;
  } catch {
    return null;
  }
}

export async function getSession(req?: NextRequest): Promise<SessionPayload | null> {
  let token: string | undefined;

  if (req) {
    token = req.cookies.get(SESSION_COOKIE_NAME)?.value;
  } else {
    const cookieStore = await cookies();
    token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  }

  if (!token) return null;
  return await verifySessionToken(token);
}

export async function getCurrentUser() {
  const session = await getSession();
  if (!session?.userId) return null;

  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    select: {
      id: true,
      email: true,
      name: true,
      role: true,
      status: true,
      jobTitle: true,
      phone: true,
    },
  });

  if (!user || user.status === AccountStatus.INACTIVE) {
    return null;
  }

  return user;
}

import { AppResource, AppAction, assertPermission, isAdministrativeRole } from "./permissions";

export async function requireAuth() {
  const user = await getCurrentUser();
  if (!user) {
    throw new Error("UNAUTHORIZED");
  }
  return user;
}

export async function requireOwner() {
  const user = await requireAuth();
  if (!isAdministrativeRole(user.role)) {
    throw new Error("FORBIDDEN");
  }
  return user;
}

export async function requirePermission(resource: AppResource, action: AppAction) {
  const user = await requireAuth();
  assertPermission(user, resource, action);
  return user;
}

export { SESSION_COOKIE_NAME };
