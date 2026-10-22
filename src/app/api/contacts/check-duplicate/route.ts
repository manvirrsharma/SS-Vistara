import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";

export async function GET(req: NextRequest) {
  try {
    await requireAuth();
    const { searchParams } = new URL(req.url);
    const phone = searchParams.get("phone");

    if (!phone) {
      return NextResponse.json({ contacts: [] });
    }

    const cleanPhone = phone.replace(/[^0-9]/g, "");
    if (cleanPhone.length < 5) {
      return NextResponse.json({ contacts: [] });
    }

    // Search contacts with matching phone
    const contacts = await prisma.contact.findMany({
      where: {
        phone: { contains: cleanPhone },
      },
      select: {
        id: true,
        name: true,
        phone: true,
        email: true,
        type: true,
        assignedTo: { select: { name: true } },
        _count: { select: { leads: true, dealsAsBuyer: true } },
      },
      take: 5,
    });

    return NextResponse.json({ contacts });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
