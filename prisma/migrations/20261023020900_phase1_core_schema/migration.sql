-- CreateEnum
CREATE TYPE "ProjectStatus" AS ENUM ('ACTIVE', 'ON_HOLD', 'CLOSED');

-- CreateEnum
CREATE TYPE "IntegrationProvider" AS ENUM ('META_LEAD_ADS', 'WEBSITE_FORM', 'EMAIL_SMTP', 'WHATSAPP_CLOUD');

-- CreateEnum
CREATE TYPE "IntegrationEventStatus" AS ENUM ('PENDING', 'PROCESSED', 'FAILED');

-- CreateEnum
CREATE TYPE "DeliveryChannel" AS ENUM ('EMAIL', 'WHATSAPP', 'MANUAL', 'NOT_SENT');

-- CreateEnum
CREATE TYPE "DeliveryStatus" AS ENUM ('PENDING', 'SENT', 'DELIVERED', 'FAILED', 'MANUAL_FALLBACK');

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "ActivityType" ADD VALUE 'PROJECT_LINKED';
ALTER TYPE "ActivityType" ADD VALUE 'PROJECT_CREATED';
ALTER TYPE "ActivityType" ADD VALUE 'DETAILS_SENT';

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "CallOutcome" ADD VALUE 'POSITIVE_INTERESTED';
ALTER TYPE "CallOutcome" ADD VALUE 'NOT_INTERESTED';
ALTER TYPE "CallOutcome" ADD VALUE 'NOT_REACHABLE';
ALTER TYPE "CallOutcome" ADD VALUE 'SWITCH_OFF';
ALTER TYPE "CallOutcome" ADD VALUE 'OUT_OF_COVERAGE';
ALTER TYPE "CallOutcome" ADD VALUE 'REQUIREMENT_CLOSED';
ALTER TYPE "CallOutcome" ADD VALUE 'DO_NOT_CALL';

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "FollowUpActionType" ADD VALUE 'WHATSAPP';
ALTER TYPE "FollowUpActionType" ADD VALUE 'EMAIL';
ALTER TYPE "FollowUpActionType" ADD VALUE 'DOCUMENT';
ALTER TYPE "FollowUpActionType" ADD VALUE 'PAYMENT_FOLLOW_UP';

-- AlterEnum
ALTER TYPE "FollowUpStatus" ADD VALUE 'IN_PROGRESS';

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "FunnelStage" ADD VALUE 'CALLING_PENDING';
ALTER TYPE "FunnelStage" ADD VALUE 'QUALIFIED_LEAD';
ALTER TYPE "FunnelStage" ADD VALUE 'HOT_LEAD';
ALTER TYPE "FunnelStage" ADD VALUE 'PROJECT_DETAILS_SENT';
ALTER TYPE "FunnelStage" ADD VALUE 'FOLLOW_UP_DUE';
ALTER TYPE "FunnelStage" ADD VALUE 'VISIT_PLANNED';
ALTER TYPE "FunnelStage" ADD VALUE 'VISITED';
ALTER TYPE "FunnelStage" ADD VALUE 'NEGOTIATION';
ALTER TYPE "FunnelStage" ADD VALUE 'BOOKING_WON';
ALTER TYPE "FunnelStage" ADD VALUE 'LOST_CLOSED';

-- AlterEnum
ALTER TYPE "LeadSource" ADD VALUE 'CALLING';

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "Role" ADD VALUE 'SUPER_ADMIN';
ALTER TYPE "Role" ADD VALUE 'ADMIN';
ALTER TYPE "Role" ADD VALUE 'SALES_MANAGER';
ALTER TYPE "Role" ADD VALUE 'CALLING_EXECUTIVE';
ALTER TYPE "Role" ADD VALUE 'SALES_PERSON';
ALTER TYPE "Role" ADD VALUE 'ACCOUNTS_REPORTING';

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "SiteVisitStatus" ADD VALUE 'PLANNED';
ALTER TYPE "SiteVisitStatus" ADD VALUE 'CONFIRMED';

-- AlterTable
ALTER TABLE "Contact" ADD COLUMN     "alternatePhone" TEXT,
ADD COLUMN     "city" TEXT,
ADD COLUMN     "doNotCall" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "locality" TEXT,
ADD COLUMN     "postalCode" TEXT,
ADD COLUMN     "profession" TEXT;

-- AlterTable
ALTER TABLE "Deal" ADD COLUMN     "cancellationReason" TEXT;

-- AlterTable
ALTER TABLE "Expense" ADD COLUMN     "approvalNote" TEXT,
ADD COLUMN     "approvedBy" TEXT,
ADD COLUMN     "categoryId" TEXT,
ADD COLUMN     "paidBy" TEXT,
ADD COLUMN     "status" TEXT NOT NULL DEFAULT 'APPROVED';

-- AlterTable
ALTER TABLE "Lead" ADD COLUMN     "campaignName" TEXT,
ADD COLUMN     "customerRemarks" TEXT,
ADD COLUMN     "externalLeadId" TEXT,
ADD COLUMN     "formName" TEXT,
ADD COLUMN     "importBatchId" TEXT,
ADD COLUMN     "nextFollowUpDate" TIMESTAMP(3),
ADD COLUMN     "paymentPreference" TEXT,
ADD COLUMN     "possessionPreference" TEXT,
ADD COLUMN     "requirement" TEXT DEFAULT 'Buy';

-- AlterTable
ALTER TABLE "Property" ADD COLUMN     "floorNumber" INTEGER,
ADD COLUMN     "projectId" TEXT,
ADD COLUMN     "unitNumber" TEXT;

-- AlterTable
ALTER TABLE "SiteVisit" ADD COLUMN     "budgetMatch" TEXT,
ADD COLUMN     "likesDislikes" TEXT,
ADD COLUMN     "meetingPoint" TEXT;

-- CreateTable
CREATE TABLE "Project" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "builderName" TEXT,
    "builderPhone" TEXT,
    "builderEmail" TEXT,
    "address" TEXT NOT NULL,
    "locality" TEXT NOT NULL,
    "city" TEXT NOT NULL,
    "state" TEXT NOT NULL,
    "pincode" TEXT,
    "mapLocation" TEXT,
    "propertyType" "PropertyType" NOT NULL DEFAULT 'BUILDING',
    "configurations" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "priceMin" DECIMAL(15,2),
    "priceMax" DECIMAL(15,2),
    "possessionStatus" TEXT,
    "reraNumber" TEXT,
    "amenities" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "brochureUrl" TEXT,
    "images" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "projectContact" TEXT,
    "contactPhone" TEXT,
    "status" "ProjectStatus" NOT NULL DEFAULT 'ACTIVE',
    "notes" TEXT,
    "assignedToId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Project_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LeadProjectInterest" (
    "id" TEXT NOT NULL,
    "leadId" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "LeadProjectInterest_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LeadAssignmentHistory" (
    "id" TEXT NOT NULL,
    "leadId" TEXT NOT NULL,
    "assignedFromId" TEXT,
    "assignedToId" TEXT NOT NULL,
    "assignedById" TEXT,
    "reason" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "LeadAssignmentHistory_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ImportBatch" (
    "id" TEXT NOT NULL,
    "fileName" TEXT NOT NULL,
    "fileSize" INTEGER NOT NULL,
    "totalRows" INTEGER NOT NULL,
    "successCount" INTEGER NOT NULL DEFAULT 0,
    "duplicateCount" INTEGER NOT NULL DEFAULT 0,
    "errorCount" INTEGER NOT NULL DEFAULT 0,
    "importedById" TEXT,
    "assignmentRule" TEXT,
    "status" TEXT NOT NULL DEFAULT 'COMPLETED',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ImportBatch_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ImportRowError" (
    "id" TEXT NOT NULL,
    "batchId" TEXT NOT NULL,
    "rowNumber" INTEGER NOT NULL,
    "rawRowData" JSONB,
    "errorMessage" TEXT NOT NULL,
    "field" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ImportRowError_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ExpenseCategory" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ExpenseCategory_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ProjectDeliveryLog" (
    "id" TEXT NOT NULL,
    "leadId" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "channel" "DeliveryChannel" NOT NULL DEFAULT 'MANUAL',
    "sentById" TEXT,
    "recipient" TEXT NOT NULL,
    "templateReference" TEXT,
    "providerMessageId" TEXT,
    "status" "DeliveryStatus" NOT NULL DEFAULT 'PENDING',
    "errorDetails" TEXT,
    "attemptCount" INTEGER NOT NULL DEFAULT 1,
    "lastAttemptAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ProjectDeliveryLog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "IntegrationAccount" (
    "id" TEXT NOT NULL,
    "provider" "IntegrationProvider" NOT NULL,
    "name" TEXT NOT NULL,
    "isEnabled" BOOLEAN NOT NULL DEFAULT false,
    "nonSensitiveConfig" JSONB,
    "secretKeyRef" TEXT,
    "lastSyncAt" TIMESTAMP(3),
    "lastStatus" TEXT DEFAULT 'NOT_CONFIGURED',
    "lastError" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "IntegrationAccount_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "IntegrationEvent" (
    "id" TEXT NOT NULL,
    "integrationAccountId" TEXT,
    "eventType" TEXT NOT NULL,
    "externalEventId" TEXT,
    "sanitizedPayload" JSONB,
    "status" "IntegrationEventStatus" NOT NULL DEFAULT 'PENDING',
    "errorMessage" TEXT,
    "attemptCount" INTEGER NOT NULL DEFAULT 0,
    "processedAt" TIMESTAMP(3),
    "retentionExpiresAt" TIMESTAMP(3),
    "userId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "IntegrationEvent_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Project_code_key" ON "Project"("code");

-- CreateIndex
CREATE INDEX "Project_status_idx" ON "Project"("status");

-- CreateIndex
CREATE INDEX "Project_locality_city_idx" ON "Project"("locality", "city");

-- CreateIndex
CREATE INDEX "Project_code_idx" ON "Project"("code");

-- CreateIndex
CREATE INDEX "LeadProjectInterest_leadId_idx" ON "LeadProjectInterest"("leadId");

-- CreateIndex
CREATE INDEX "LeadProjectInterest_projectId_idx" ON "LeadProjectInterest"("projectId");

-- CreateIndex
CREATE UNIQUE INDEX "LeadProjectInterest_leadId_projectId_key" ON "LeadProjectInterest"("leadId", "projectId");

-- CreateIndex
CREATE INDEX "LeadAssignmentHistory_leadId_idx" ON "LeadAssignmentHistory"("leadId");

-- CreateIndex
CREATE INDEX "LeadAssignmentHistory_assignedToId_idx" ON "LeadAssignmentHistory"("assignedToId");

-- CreateIndex
CREATE INDEX "LeadAssignmentHistory_createdAt_idx" ON "LeadAssignmentHistory"("createdAt");

-- CreateIndex
CREATE INDEX "ImportBatch_importedById_idx" ON "ImportBatch"("importedById");

-- CreateIndex
CREATE INDEX "ImportBatch_createdAt_idx" ON "ImportBatch"("createdAt");

-- CreateIndex
CREATE INDEX "ImportRowError_batchId_idx" ON "ImportRowError"("batchId");

-- CreateIndex
CREATE UNIQUE INDEX "ExpenseCategory_name_key" ON "ExpenseCategory"("name");

-- CreateIndex
CREATE INDEX "ExpenseCategory_name_idx" ON "ExpenseCategory"("name");

-- CreateIndex
CREATE INDEX "ProjectDeliveryLog_leadId_idx" ON "ProjectDeliveryLog"("leadId");

-- CreateIndex
CREATE INDEX "ProjectDeliveryLog_projectId_idx" ON "ProjectDeliveryLog"("projectId");

-- CreateIndex
CREATE INDEX "ProjectDeliveryLog_status_idx" ON "ProjectDeliveryLog"("status");

-- CreateIndex
CREATE INDEX "ProjectDeliveryLog_createdAt_idx" ON "ProjectDeliveryLog"("createdAt");

-- CreateIndex
CREATE INDEX "IntegrationAccount_provider_idx" ON "IntegrationAccount"("provider");

-- CreateIndex
CREATE INDEX "IntegrationAccount_isEnabled_idx" ON "IntegrationAccount"("isEnabled");

-- CreateIndex
CREATE UNIQUE INDEX "IntegrationAccount_provider_name_key" ON "IntegrationAccount"("provider", "name");

-- CreateIndex
CREATE INDEX "IntegrationEvent_integrationAccountId_idx" ON "IntegrationEvent"("integrationAccountId");

-- CreateIndex
CREATE INDEX "IntegrationEvent_status_idx" ON "IntegrationEvent"("status");

-- CreateIndex
CREATE INDEX "IntegrationEvent_externalEventId_idx" ON "IntegrationEvent"("externalEventId");

-- CreateIndex
CREATE INDEX "IntegrationEvent_createdAt_idx" ON "IntegrationEvent"("createdAt");

-- CreateIndex
CREATE INDEX "IntegrationEvent_retentionExpiresAt_idx" ON "IntegrationEvent"("retentionExpiresAt");

-- CreateIndex
CREATE INDEX "CallLog_outcome_idx" ON "CallLog"("outcome");

-- CreateIndex
CREATE INDEX "Contact_alternatePhone_idx" ON "Contact"("alternatePhone");

-- CreateIndex
CREATE INDEX "Contact_doNotCall_idx" ON "Contact"("doNotCall");

-- CreateIndex
CREATE INDEX "Deal_propertyId_idx" ON "Deal"("propertyId");

-- CreateIndex
CREATE INDEX "Expense_categoryId_idx" ON "Expense"("categoryId");

-- CreateIndex
CREATE INDEX "Lead_importBatchId_idx" ON "Lead"("importBatchId");

-- CreateIndex
CREATE INDEX "Lead_externalLeadId_idx" ON "Lead"("externalLeadId");

-- CreateIndex
CREATE INDEX "Lead_nextFollowUpDate_idx" ON "Lead"("nextFollowUpDate");

-- CreateIndex
CREATE INDEX "Property_projectId_idx" ON "Property"("projectId");

-- CreateIndex
CREATE INDEX "Property_unitNumber_idx" ON "Property"("unitNumber");

-- AddForeignKey
ALTER TABLE "Project" ADD CONSTRAINT "Project_assignedToId_fkey" FOREIGN KEY ("assignedToId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Property" ADD CONSTRAINT "Property_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Lead" ADD CONSTRAINT "Lead_importBatchId_fkey" FOREIGN KEY ("importBatchId") REFERENCES "ImportBatch"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LeadProjectInterest" ADD CONSTRAINT "LeadProjectInterest_leadId_fkey" FOREIGN KEY ("leadId") REFERENCES "Lead"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LeadProjectInterest" ADD CONSTRAINT "LeadProjectInterest_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LeadAssignmentHistory" ADD CONSTRAINT "LeadAssignmentHistory_leadId_fkey" FOREIGN KEY ("leadId") REFERENCES "Lead"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LeadAssignmentHistory" ADD CONSTRAINT "LeadAssignmentHistory_assignedFromId_fkey" FOREIGN KEY ("assignedFromId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LeadAssignmentHistory" ADD CONSTRAINT "LeadAssignmentHistory_assignedToId_fkey" FOREIGN KEY ("assignedToId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LeadAssignmentHistory" ADD CONSTRAINT "LeadAssignmentHistory_assignedById_fkey" FOREIGN KEY ("assignedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ImportBatch" ADD CONSTRAINT "ImportBatch_importedById_fkey" FOREIGN KEY ("importedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ImportRowError" ADD CONSTRAINT "ImportRowError_batchId_fkey" FOREIGN KEY ("batchId") REFERENCES "ImportBatch"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Expense" ADD CONSTRAINT "Expense_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "ExpenseCategory"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProjectDeliveryLog" ADD CONSTRAINT "ProjectDeliveryLog_leadId_fkey" FOREIGN KEY ("leadId") REFERENCES "Lead"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProjectDeliveryLog" ADD CONSTRAINT "ProjectDeliveryLog_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProjectDeliveryLog" ADD CONSTRAINT "ProjectDeliveryLog_sentById_fkey" FOREIGN KEY ("sentById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "IntegrationEvent" ADD CONSTRAINT "IntegrationEvent_integrationAccountId_fkey" FOREIGN KEY ("integrationAccountId") REFERENCES "IntegrationAccount"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "IntegrationEvent" ADD CONSTRAINT "IntegrationEvent_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

