import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireOwner } from "@/lib/auth";
import bcrypt from "bcryptjs";
import { logActivity } from "@/lib/activity";

export async function GET(req: NextRequest) {
  try {
    await requireOwner();
    const staff = await prisma.user.findMany({
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        jobTitle: true,
        role: true,
        status: true,
        createdAt: true,
      },
    });
    return NextResponse.json(staff);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 403 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const owner = await requireOwner();
    const data = await req.json();

    if (!data.name || !data.email || !data.password) {
      return NextResponse.json(
        { error: "Name, email and password are required" },
        { status: 400 }
      );
    }

    const existing = await prisma.user.findUnique({
      where: { email: data.email.toLowerCase().trim() },
    });

    if (existing) {
      return NextResponse.json(
        { error: "A user account with this email already exists" },
        { status: 400 }
      );
    }

    const passwordHash = await bcrypt.hash(data.password, 10);
    const newStaff = await prisma.user.create({
      data: {
        name: data.name,
        email: data.email.toLowerCase().trim(),
        passwordHash,
        phone: data.phone || null,
        jobTitle: data.jobTitle || null,
        role: data.role || "STAFF",
        status: "ACTIVE",
      },
    });

    await logActivity({
      userId: owner.id,
      action: "STAFF_CREATED",
      entityType: "User",
      entityId: newStaff.id,
      description: `Created new staff account for ${newStaff.name} (${newStaff.email})`,
    });

    return NextResponse.json({ success: true, user: newStaff });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
