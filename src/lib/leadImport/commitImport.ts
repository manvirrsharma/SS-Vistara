import { prisma } from "@/lib/prisma";
import {
  LeadImportRow,
  RowValidationError,
  normalizePhone,
  normalizeEmail,
  isValidPhone,
  isValidEmail,
  parseBudgetValue,
} from "./normalize";
import { analyzeDuplicates, DuplicateDetectionResult } from "./duplicateDetection";
import {
  AssignmentMode,
  DistributedAssignmentPlan,
  getEligibleStaff,
  calculateEvenDistribution,
} from "./assignment";
import { LeadSource } from "@prisma/client";
import { hasPermission } from "../permissions";

export type DuplicateResolutionStrategy = "SKIP" | "UPDATE" | "FLAG_REVIEW";

export interface CommitImportOptions {
  batchName: string;
  fileSize: number;
  importedById: string;
  userRole?: string;
  rows?: Record<string, any>[];
  mapping?: Record<string, any>;
  validRows?: any[];
  duplicates?: any[];
  invalidRows?: any[];
  duplicateStrategy: DuplicateResolutionStrategy;
  assignmentMode: AssignmentMode;
  singleAssigneeId?: string;
  distributionStaffIds?: string[];
  distributionPlan?: DistributedAssignmentPlan[];
  selectedProjectInterestId?: string;
}

export interface CommitImportResult {
  batchId: string;
  totalProcessed: number;
  successCount: number;
  duplicateCount: number;
  errorCount: number;
  createdLeadIds: string[];
  updatedLeadIds: string[];
}

/**
 * Executes a strictly re-validated, transactional, atomic import commit.
 * Never trusts client-supplied validation, duplicate flags, or distribution plans.
 */
export async function commitLeadImport(
  options: CommitImportOptions
): Promise<CommitImportResult> {
  const {
    batchName,
    fileSize,
    importedById,
    userRole,
    rows,
    mapping,
    validRows: clientValidRows,
    invalidRows: clientInvalidRows,
    duplicateStrategy,
    assignmentMode,
    singleAssigneeId,
    distributionStaffIds,
    selectedProjectInterestId,
  } = options;

  // 1. Authorize: Verify assigning permissions if assignment mode is requested
  if (assignmentMode === "SINGLE_USER" || assignmentMode === "EVEN_DISTRIBUTION") {
    if (userRole && !hasPermission(userRole, "leads", "assign")) {
      throw new Error(`FORBIDDEN: Role '${userRole}' lacks permission to assign leads.`);
    }
  }

  // 2. Authorize: Verify update permissions if UPDATE duplicate strategy is requested
  if (duplicateStrategy === "UPDATE") {
    if (userRole && !hasPermission(userRole, "leads", "edit")) {
      throw new Error(`FORBIDDEN: Role '${userRole}' lacks permission to update existing lead records.`);
    }
  }

  // 3. SERVER-SIDE RE-VALIDATION OF ALL ROWS
  // Source rows can come from raw rows + mapping, or clientValidRows.
  // Regardless of source, we strictly re-validate every single field on the server.
  const serverValidRows: LeadImportRow[] = [];
  const serverInvalidRows: RowValidationError[] = [];

  if (rows && mapping && mapping.name && mapping.phone) {
    // Revalidate from raw rows and mapping
    rows.forEach((rawRow, idx) => {
      const rowNum = idx + 2;
      const rawName = String(rawRow[mapping.name] || "").trim();
      const rawPhone = String(rawRow[mapping.phone] || "").trim();
      const rawEmail = mapping.email ? String(rawRow[mapping.email] || "").trim() : "";

      if (!rawName) {
        serverInvalidRows.push({
          rowNumber: rowNum,
          field: "name",
          message: "Buyer name is required.",
          rawData: rawRow,
        });
        return;
      }

      if (!rawPhone || !isValidPhone(rawPhone)) {
        serverInvalidRows.push({
          rowNumber: rowNum,
          field: "phone",
          message: `Invalid or missing phone number '${rawPhone}'.`,
          rawData: rawRow,
        });
        return;
      }

      if (rawEmail && !isValidEmail(rawEmail)) {
        serverInvalidRows.push({
          rowNumber: rowNum,
          field: "email",
          message: `Invalid email address '${rawEmail}'.`,
          rawData: rawRow,
        });
        return;
      }

      serverValidRows.push({
        rowNumber: rowNum,
        name: rawName,
        phone: rawPhone,
        normalizedPhone: normalizePhone(rawPhone),
        email: rawEmail || undefined,
        normalizedEmail: normalizeEmail(rawEmail) || undefined,
        source: mapping.source ? String(rawRow[mapping.source] || "").trim() : undefined,
        sourceDetail: mapping.sourceDetail ? String(rawRow[mapping.sourceDetail] || "").trim() : undefined,
        requirement: mapping.requirement ? String(rawRow[mapping.requirement] || "").trim() : "Buy",
        budgetMin: mapping.budgetMin ? parseBudgetValue(rawRow[mapping.budgetMin]) : null,
        budgetMax: mapping.budgetMax ? parseBudgetValue(rawRow[mapping.budgetMax]) : null,
        preferredLocation: mapping.preferredLocation ? String(rawRow[mapping.preferredLocation] || "").trim() : undefined,
        preferredConfig: mapping.preferredConfig ? String(rawRow[mapping.preferredConfig] || "").trim() : undefined,
        notes: mapping.notes ? String(rawRow[mapping.notes] || "").trim() : undefined,
        projectName: mapping.projectName ? String(rawRow[mapping.projectName] || "").trim() : undefined,
        projectCode: mapping.projectCode ? String(rawRow[mapping.projectCode] || "").trim() : undefined,
        campaignName: mapping.campaignName ? String(rawRow[mapping.campaignName] || "").trim() : undefined,
        externalLeadId: mapping.externalLeadId ? String(rawRow[mapping.externalLeadId] || "").trim() : undefined,
        raw: rawRow,
      });
    });
  } else if (clientValidRows && Array.isArray(clientValidRows)) {
    // Re-verify clientValidRows by recalculating normalized phone/email and validating formats
    clientValidRows.forEach((r, idx) => {
      const rowNum = r.rowNumber || idx + 2;
      const rawName = String(r.name || "").trim();
      const rawPhone = String(r.phone || "").trim();
      const rawEmail = r.email ? String(r.email).trim() : "";

      if (!rawName) {
        serverInvalidRows.push({
          rowNumber: rowNum,
          field: "name",
          message: "Buyer name is required.",
          rawData: r.raw || r,
        });
        return;
      }

      if (!rawPhone || !isValidPhone(rawPhone)) {
        serverInvalidRows.push({
          rowNumber: rowNum,
          field: "phone",
          message: `Invalid or missing phone number '${rawPhone}'.`,
          rawData: r.raw || r,
        });
        return;
      }

      if (rawEmail && !isValidEmail(rawEmail)) {
        serverInvalidRows.push({
          rowNumber: rowNum,
          field: "email",
          message: `Invalid email address '${rawEmail}'.`,
          rawData: r.raw || r,
        });
        return;
      }

      serverValidRows.push({
        rowNumber: rowNum,
        name: rawName,
        phone: rawPhone,
        normalizedPhone: normalizePhone(rawPhone),
        email: rawEmail || undefined,
        normalizedEmail: normalizeEmail(rawEmail) || undefined,
        source: r.source ? String(r.source).trim() : undefined,
        sourceDetail: r.sourceDetail ? String(r.sourceDetail).trim() : undefined,
        requirement: r.requirement ? String(r.requirement).trim() : "Buy",
        budgetMin: parseBudgetValue(r.budgetMin),
        budgetMax: parseBudgetValue(r.budgetMax),
        preferredLocation: r.preferredLocation ? String(r.preferredLocation).trim() : undefined,
        preferredConfig: r.preferredConfig ? String(r.preferredConfig).trim() : undefined,
        notes: r.notes ? String(r.notes).trim() : undefined,
        projectName: r.projectName ? String(r.projectName).trim() : undefined,
        projectCode: r.projectCode ? String(r.projectCode).trim() : undefined,
        campaignName: r.campaignName ? String(r.campaignName).trim() : undefined,
        externalLeadId: r.externalLeadId ? String(r.externalLeadId).trim() : undefined,
        raw: r.raw || {},
      });
    });

    if (clientInvalidRows && Array.isArray(clientInvalidRows)) {
      clientInvalidRows.forEach((inv) => {
        serverInvalidRows.push({
          rowNumber: inv.rowNumber,
          field: inv.field || "general",
          message: inv.message || "Invalid row format",
          rawData: inv.rawData || {},
        });
      });
    }
  }

  // 4. SERVER-SIDE DUPLICATE & DNC ANALYSIS AGAINST LIVE POSTGRESQL
  // Disregards client duplicate claims; queries database directly
  const { cleanRows, duplicates } = await analyzeDuplicates(serverValidRows);

  const duplicateRowNumbers = new Set(duplicates.map((d) => d.rowNumber));
  const freshRows = serverValidRows.filter((r) => !duplicateRowNumbers.has(r.rowNumber));

  const rowsToInsert: { row: LeadImportRow; isReviewFlagged?: boolean }[] = [];
  const rowsToUpdate: { row: LeadImportRow; dup: DuplicateDetectionResult }[] = [];

  // Fresh unique rows are inserted
  freshRows.forEach((r) => rowsToInsert.push({ row: r }));

  // Handle duplicate rows per server-evaluated duplicate strategy
  for (const dup of duplicates) {
    // Strictly protect Do Not Call contacts: never auto-assign or update
    if (dup.existingContact?.doNotCall) {
      serverInvalidRows.push({
        rowNumber: dup.rowNumber,
        field: "doNotCall",
        message: "Contact is on Do Not Call (DNC) list. Excluded from import to prevent unauthorized calling.",
        rawData: dup.row.raw,
      });
      continue;
    }

    if (dup.isDuplicateInFile && !dup.existingContact) {
      if (duplicateStrategy === "FLAG_REVIEW") {
        rowsToInsert.push({ row: dup.row, isReviewFlagged: true });
      }
      continue;
    }

    if (duplicateStrategy === "SKIP") {
      continue;
    } else if (duplicateStrategy === "UPDATE") {
      if (dup.existingContact && dup.existingLead) {
        rowsToUpdate.push({ row: dup.row, dup });
      }
    } else if (duplicateStrategy === "FLAG_REVIEW") {
      rowsToInsert.push({ row: dup.row, isReviewFlagged: true });
    }
  }

  // 5. SERVER-SIDE STAFF ELIGIBILITY & DETERMINISTIC ASSIGNMENT CALCULATION
  const rowAssignmentMap = new Map<number, { staffId?: string; reason: string }>();

  if (assignmentMode === "SINGLE_USER") {
    if (!singleAssigneeId) {
      throw new Error("Target staff ID is required for single-user assignment.");
    }
    // Verify recipient active status and role eligibility on server
    const targetStaff = await prisma.user.findFirst({
      where: {
        id: singleAssigneeId,
        status: "ACTIVE",
        role: {
          in: [
            "CALLING_EXECUTIVE",
            "SALES_PERSON",
            "SALES_MANAGER",
            "ADMIN",
            "SUPER_ADMIN",
            "OWNER",
            "STAFF",
          ],
        },
      },
    });

    if (!targetStaff) {
      throw new Error("Selected staff member is inactive, ineligible, or does not exist.");
    }

    rowsToInsert.forEach(({ row }) => {
      rowAssignmentMap.set(row.rowNumber, {
        staffId: singleAssigneeId,
        reason: "Import batch single-user assignment",
      });
    });
  } else if (assignmentMode === "EVEN_DISTRIBUTION") {
    // Re-query eligible active staff from database (never trust client distribution plan)
    const eligibleStaff = await getEligibleStaff(distributionStaffIds);
    if (eligibleStaff.length === 0) {
      throw new Error("No eligible active staff members available for round-robin distribution.");
    }

    const calculatedPlan = calculateEvenDistribution(rowsToInsert.length, eligibleStaff);
    rowsToInsert.forEach(({ row }, idx) => {
      const plan = calculatedPlan[idx];
      rowAssignmentMap.set(row.rowNumber, {
        staffId: plan.assignedStaffId,
        reason: "Import batch even round-robin distribution",
      });
    });
  }

  // 6. EXECUTE ATOMIC TRANSACTION IN POSTGRESQL
  return await prisma.$transaction(async (tx) => {
    // 6.1 Create ImportBatch
    const batch = await tx.importBatch.create({
      data: {
        fileName: batchName,
        fileSize,
        totalRows: serverValidRows.length + serverInvalidRows.length,
        importedById,
        assignmentRule: assignmentMode,
        status: "PROCESSING",
      },
    });

    // 6.2 Record row errors
    if (serverInvalidRows.length > 0) {
      await tx.importRowError.createMany({
        data: serverInvalidRows.map((err) => ({
          batchId: batch.id,
          rowNumber: err.rowNumber,
          field: err.field,
          errorMessage: err.message,
          rawRowData: err.rawData || {},
        })),
      });
    }

    const createdLeadIds: string[] = [];
    const updatedLeadIds: string[] = [];

    // 6.3 Process Inserts
    for (const { row, isReviewFlagged } of rowsToInsert) {
      // Recheck contact existence inside transaction
      let contact = await tx.contact.findFirst({
        where: { phone: row.normalizedPhone },
      });

      if (!contact) {
        contact = await tx.contact.create({
          data: {
            name: row.name,
            phone: row.normalizedPhone,
            email: row.normalizedEmail || null,
            type: "BUYER",
            address: row.preferredLocation || null,
            createdById: importedById,
          },
        });
      }

      const assignment = rowAssignmentMap.get(row.rowNumber);
      const assignedToId = assignment?.staffId || null;

      let source: LeadSource = "OTHER";
      if (row.source) {
        const sUpper = row.source.toUpperCase().replace(/\s+/g, "_");
        if (Object.values(LeadSource).includes(sUpper as LeadSource)) {
          source = sUpper as LeadSource;
        }
      }

      const lead = await tx.lead.create({
        data: {
          contactId: contact.id,
          importBatchId: batch.id,
          source,
          sourceDetail: row.sourceDetail || `Import: ${batchName}`,
          campaignName: row.campaignName || null,
          externalLeadId: row.externalLeadId || null,
          requirement: row.requirement || "Buy",
          budgetMin: row.budgetMin ? row.budgetMin : null,
          budgetMax: row.budgetMax ? row.budgetMax : null,
          preferredLocation: row.preferredLocation || null,
          preferredConfig: row.preferredConfig || null,
          qualificationStatus: isReviewFlagged ? "MANUAL_REVIEW_REQUIRED" : "UNQUALIFIED",
          notes: isReviewFlagged
            ? `[FLAGGED FOR MANUAL REVIEW - DUPLICATE MATCH]\n${row.notes || ""}`
            : row.notes || null,
          assignedToId,
          createdById: importedById,
          stage: "NEW_LEAD",
        },
      });

      createdLeadIds.push(lead.id);

      // LeadStageHistory
      await tx.leadStageHistory.create({
        data: {
          leadId: lead.id,
          fromStage: null,
          toStage: "NEW_LEAD",
          reason: `Imported via batch '${batchName}'`,
          changedById: importedById,
        },
      });

      // LeadAssignmentHistory
      if (assignedToId) {
        await tx.leadAssignmentHistory.create({
          data: {
            leadId: lead.id,
            assignedFromId: null,
            assignedToId,
            assignedById: importedById,
            reason: assignment?.reason || "Import batch assignment",
          },
        });
      }

      // Link Project Interest if specified
      if (selectedProjectInterestId) {
        await tx.leadProjectInterest.create({
          data: {
            leadId: lead.id,
            projectId: selectedProjectInterestId,
          },
        });
      } else if (row.projectCode || row.projectName) {
        const proj = await tx.project.findFirst({
          where: {
            OR: [
              ...(row.projectCode ? [{ code: row.projectCode }] : []),
              ...(row.projectName ? [{ name: { contains: row.projectName, mode: "insensitive" as const } }] : []),
            ],
          },
        });
        if (proj) {
          await tx.leadProjectInterest.create({
            data: {
              leadId: lead.id,
              projectId: proj.id,
            },
          });
        }
      }

      // Activity
      await tx.activity.create({
        data: {
          leadId: lead.id,
          userId: importedById,
          type: "LEAD_CREATED",
          description: `Lead created from import batch '${batchName}'${
            isReviewFlagged ? " (Flagged for manual duplicate review)" : ""
          }`,
        },
      });
    }

    // 6.4 Process Updates (Non-destructive update)
    // Strictly preserves existing ownership, stage, call history, and existing notes
    for (const { row, dup } of rowsToUpdate) {
      if (!dup.existingLead) continue;

      const updatedLead = await tx.lead.update({
        where: { id: dup.existingLead.id },
        data: {
          notes: dup.existingLead.notes
            ? `${dup.existingLead.notes}\n[Import Update ${new Date().toISOString().split("T")[0]}]: ${row.notes || "Details updated via import."}`
            : row.notes || null,
          ...(row.budgetMin ? { budgetMin: row.budgetMin } : {}),
          ...(row.budgetMax ? { budgetMax: row.budgetMax } : {}),
          ...(row.preferredLocation ? { preferredLocation: row.preferredLocation } : {}),
          ...(row.preferredConfig ? { preferredConfig: row.preferredConfig } : {}),
          updatedAt: new Date(),
        },
      });

      updatedLeadIds.push(updatedLead.id);

      await tx.activity.create({
        data: {
          leadId: updatedLead.id,
          userId: importedById,
          type: "OTHER",
          description: `Lead information refreshed via import batch '${batchName}' (Non-destructive update)`,
        },
      });
    }

    // 6.5 Finalize Batch Record
    const duplicateCount = duplicates.length;
    const successCount = createdLeadIds.length + updatedLeadIds.length;
    const errorCount = serverInvalidRows.length;

    await tx.importBatch.update({
      where: { id: batch.id },
      data: {
        successCount,
        duplicateCount,
        errorCount,
        status: "COMPLETED",
      },
    });

    return {
      batchId: batch.id,
      totalProcessed: serverValidRows.length + serverInvalidRows.length,
      successCount,
      duplicateCount,
      errorCount,
      createdLeadIds,
      updatedLeadIds,
    };
  });
}
