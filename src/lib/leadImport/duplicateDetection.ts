import { prisma } from "@/lib/prisma";
import { LeadImportRow } from "./normalize";

export interface DuplicateDetectionResult {
  rowNumber: number;
  row: LeadImportRow;
  isDuplicateInFile: boolean;
  duplicateInFileRowNumber?: number;
  existingContact?: {
    id: string;
    name: string;
    phone: string;
    email: string | null;
    doNotCall: boolean;
  } | null;
  existingLead?: {
    id: string;
    stage: string;
    assignedToId: string | null;
    assignedToName: string | null;
    createdAt: Date;
    notes: string | null;
  } | null;
}

export interface DuplicateAnalysis {
  cleanRows: LeadImportRow[];
  duplicates: DuplicateDetectionResult[];
  dncRows: DuplicateDetectionResult[]; // Rows where existing contact is on Do Not Call list
}

/**
 * Analyzes mapped rows for duplicates both intra-file and against database records
 */
export async function analyzeDuplicates(
  rows: LeadImportRow[]
): Promise<DuplicateAnalysis> {
  const cleanRows: LeadImportRow[] = [];
  const duplicates: DuplicateDetectionResult[] = [];
  const dncRows: DuplicateDetectionResult[] = [];

  // 1. Intra-file duplicate tracking
  const seenPhonesInFile = new Map<string, number>(); // phone -> rowNumber
  const intraFileDuplicates = new Set<number>();

  for (const r of rows) {
    if (seenPhonesInFile.has(r.normalizedPhone)) {
      intraFileDuplicates.add(r.rowNumber);
      duplicates.push({
        rowNumber: r.rowNumber,
        row: r,
        isDuplicateInFile: true,
        duplicateInFileRowNumber: seenPhonesInFile.get(r.normalizedPhone),
      });
    } else {
      seenPhonesInFile.set(r.normalizedPhone, r.rowNumber);
    }
  }

  // 2. Fetch existing contacts & leads for all normalized phones
  const phonesToCheck = Array.from(seenPhonesInFile.keys());
  
  // Find contacts where phone or alternatePhone contains/matches
  const existingContacts = await prisma.contact.findMany({
    where: {
      OR: [
        { phone: { in: phonesToCheck } },
        { alternatePhone: { in: phonesToCheck } },
      ],
    },
    select: {
      id: true,
      name: true,
      phone: true,
      alternatePhone: true,
      email: true,
      doNotCall: true,
      leads: {
        orderBy: { updatedAt: "desc" },
        take: 1,
        select: {
          id: true,
          stage: true,
          assignedToId: true,
          assignedTo: { select: { name: true } },
          createdAt: true,
          notes: true,
        },
      },
    },
  });

  const contactMap = new Map<string, (typeof existingContacts)[0]>();
  for (const c of existingContacts) {
    contactMap.set(c.phone, c);
    if (c.alternatePhone) {
      contactMap.set(c.alternatePhone, c);
    }
  }

  // 3. Classify each row
  for (const r of rows) {
    if (intraFileDuplicates.has(r.rowNumber)) {
      // Already recorded as intra-file duplicate
      continue;
    }

    const matchedContact = contactMap.get(r.normalizedPhone) || contactMap.get(r.phone);

    if (matchedContact) {
      const latestLead = matchedContact.leads[0];
      const dupRecord: DuplicateDetectionResult = {
        rowNumber: r.rowNumber,
        row: r,
        isDuplicateInFile: false,
        existingContact: {
          id: matchedContact.id,
          name: matchedContact.name,
          phone: matchedContact.phone,
          email: matchedContact.email,
          doNotCall: matchedContact.doNotCall,
        },
        existingLead: latestLead
          ? {
              id: latestLead.id,
              stage: latestLead.stage,
              assignedToId: latestLead.assignedToId,
              assignedToName: latestLead.assignedTo?.name || null,
              createdAt: latestLead.createdAt,
              notes: latestLead.notes,
            }
          : null,
      };

      if (matchedContact.doNotCall) {
        dncRows.push(dupRecord);
      }
      duplicates.push(dupRecord);
    } else {
      cleanRows.push(r);
    }
  }

  return {
    cleanRows,
    duplicates,
    dncRows,
  };
}
