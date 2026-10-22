import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";

export async function GET() {
  try {
    const user = await requireAuth();

    // Export comprehensive agency tables: leads, properties, deals, collections, expenses
    const [leads, properties, deals, collections, expenses] = await Promise.all([
      prisma.lead.findMany({
        include: {
          contact: { select: { name: true, phone: true } },
          assignedTo: { select: { name: true } },
          propertyInterests: { include: { property: { select: { name: true } } }, take: 1 },
        },
      }),
      prisma.property.findMany(),
      prisma.deal.findMany({ include: { property: true, buyer: true, assignedTo: true } }),
      prisma.rentCollection.findMany({ include: { rentPayment: true } }),
      prisma.expense.findMany(),
    ]);

    let csv = "RECORD_TYPE,REFERENCE_ID,TITLE_OR_CONTACT,STAGE_OR_STATUS,SOURCE_OR_CATEGORY,PRICE_OR_AMOUNT,COMMISSION_OR_TOKEN,ASSIGNED_STAFF,DATE\n";

    leads.forEach((l) => {
      const prop = l.propertyInterests[0]?.property?.name || "Unlinked";
      csv += `"LEAD","${l.id}","${l.contact.name.replace(/"/g, '""')} (${l.contact.phone})","${l.stage}","${l.source}","${l.budgetMax || 0}","0","${l.assignedTo?.name || "Unassigned"}","${l.createdAt.toISOString()}"\n`;
    });

    properties.forEach((p) => {
      csv += `"PROPERTY","${p.id}","${p.name.replace(/"/g, '""')}","${p.status}","${p.type}","${p.askingPrice || p.monthlyRent || 0}","0","Unassigned","${p.createdAt.toISOString()}"\n`;
    });

    deals.forEach((d) => {
      csv += `"DEAL","${d.id}","${d.property.name.replace(/"/g, '""')} (${d.buyer.name})","${d.status}","${d.dealType}","${d.agreedPrice || d.askingPrice}","${d.expectedCommission || 0}","${d.assignedTo?.name || "Staff"}","${d.createdAt.toISOString()}"\n`;
    });

    collections.forEach((c) => {
      csv += `"RENT_COLLECTION","${c.id}","Period ${c.rentPayment.periodMonth}/${c.rentPayment.periodYear}","COMPLETED","${c.paymentMethod}","${c.amountPaid}","0","Leasing Staff","${c.paymentDate.toISOString()}"\n`;
    });

    expenses.forEach((e) => {
      csv += `"EXPENSE","${e.id}","${e.description.replace(/"/g, '""')}","PAID","${e.category}","${e.amount}","0","Operations","${e.date.toISOString()}"\n`;
    });

    return new NextResponse(csv, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="agency_export_${new Date().toISOString().split("T")[0]}.csv"`,
      },
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 403 });
  }
}
