import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAuth();
    const { id } = await params;
    const data = await req.json();

    const lead = await prisma.lead.findUnique({
      where: { id },
      include: { contact: true },
    });

    if (!lead) {
      return NextResponse.json({ error: "Lead not found" }, { status: 404 });
    }

    const callLog = await prisma.callLog.create({
      data: {
        leadId: id,
        staffId: user.id,
        callTime: data.callTime ? new Date(data.callTime) : new Date(),
        outcome: data.outcome || "ANSWERED",
        interestLevel: data.interestLevel || null,
        notes: data.notes || null,
        nextAction: data.nextAction || null,
        nextFollowUp: data.nextFollowUpDate ? new Date(data.nextFollowUpDate) : null,
      },
    });

    // Update lead's last contact & next action
    await prisma.lead.update({
      where: { id },
      data: {
        lastContactDate: new Date(),
        nextAction: data.nextAction || lead.nextAction,
        qualificationStatus: data.qualificationStatus || lead.qualificationStatus,
      },
    });

    // Activity record
    await prisma.activity.create({
      data: {
        leadId: id,
        userId: user.id,
        type: "CALL_LOGGED",
        description: `Logged call outcome: ${callLog.outcome.replace("_", " ")}${data.notes ? ` - "${data.notes}"` : ""}`,
      },
    });

    // If next follow-up is scheduled
    if (data.nextFollowUpDate) {
      await prisma.followUp.create({
        data: {
          leadId: id,
          assignedToId: data.assignedToId || user.id,
          createdById: user.id,
          dueDate: new Date(data.nextFollowUpDate),
          actionType: data.nextFollowUpAction || "CALL",
          description: data.nextFollowUpDesc || `Follow-up after call with ${lead.contact.name}`,
          status: "PENDING",
        },
      });

      await prisma.activity.create({
        data: {
          leadId: id,
          userId: user.id,
          type: "FOLLOW_UP_CREATED",
          description: `Scheduled next follow-up: ${data.nextFollowUpAction || "CALL"} on ${new Date(data.nextFollowUpDate).toLocaleDateString()}`,
        },
      });
    }

    return NextResponse.json({ success: true, callLog });
  } catch (error: any) {
    console.error("Log call error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
