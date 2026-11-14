import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const {
      phone,
      recipientName,
      leadId,
      message,
      callType = "CALL_FOLLOWUP",
      projectName,
    } = body;

    if (!phone) {
      return NextResponse.json({ error: "Phone number is required" }, { status: 400 });
    }

    const cleanPhone = phone.replace(/[^\d+]/g, "");

    // Prepare default greeting message if none provided
    const clientName = recipientName || "Sir/Madam";
    const agentName = user.name || "EstateCore Team";
    const defaultMsg = message || `नमस्कार ${clientName} जी,\n\nEstateCore कडून संपर्क केल्याबद्दल धन्यवाद. आपल्याशी फोनवर झालेल्या चर्चेनुसार प्रोजेक्टची अधिक माहिती, ब्रोशर आणि किमतीचे तपशील खालीलप्रमाणे आहेत:\n\nप्रोजेक्ट: ${projectName || "Padmanabha Residency"}\nकॉल संदर्भ: ${agentName}\n\nकाही अडचण किंवा शंका असल्यास कृपया या मेसेजला उत्तर द्या किंवा आम्हाला पुन्हा कॉल करा.\n\nधन्यवाद,\n${agentName}\nEstateCore Realty`;

    // 1. Generate direct WhatsApp API link (wa.me) for instant agent dispatch
    const encodedText = encodeURIComponent(defaultMsg);
    const waLink = `https://wa.me/${cleanPhone.replace("+", "")}?text=${encodedText}`;

    // 2. Check if WhatsApp Cloud API credentials exist in environment
    const waToken = process.env.WHATSAPP_CLOUD_ACCESS_TOKEN;
    const waPhoneId = process.env.WHATSAPP_PHONE_NUMBER_ID;

    let automatedDispatch = false;

    if (waToken && waPhoneId) {
      try {
        const cloudRes = await fetch(
          `https://graph.facebook.com/v19.0/${waPhoneId}/messages`,
          {
            method: "POST",
            headers: {
              Authorization: `Bearer ${waToken}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              messaging_product: "whatsapp",
              to: cleanPhone.replace("+", ""),
              type: "text",
              text: { body: defaultMsg },
            }),
          }
        );
        if (cloudRes.ok) {
          automatedDispatch = true;
        }
      } catch (cloudErr) {
        console.warn("WhatsApp Cloud API dispatch error:", cloudErr);
      }
    }

    // 3. If leadId provided, log the communication in lead followUps or note
    if (leadId) {
      try {
        await prisma.followUp.create({
          data: {
            leadId,
            assignedToId: user.id,
            actionType: "WHATSAPP",
            description: `WhatsApp Follow-up: ${defaultMsg.slice(0, 120)}...`,
            status: "COMPLETED",
            outcomeNotes: automatedDispatch
              ? "Automated WhatsApp sent via WhatsApp Cloud API"
              : "WhatsApp message generated and ready for 1-click dispatch",
            dueDate: new Date(),
          },
        });
      } catch (dbErr) {
        console.warn("Could not log WhatsApp follow-up in database:", dbErr);
      }
    }

    return NextResponse.json({
      success: true,
      automatedDispatch,
      waLink,
      message: defaultMsg,
      phone: cleanPhone,
    });
  } catch (err: any) {
    console.error("WhatsApp endpoint error:", err);
    return NextResponse.json(
      { error: err.message || "Failed to process WhatsApp follow-up" },
      { status: 500 }
    );
  }
}
