-- AlterTable
ALTER TABLE "Trade" ADD COLUMN "bankAccountName" TEXT;
ALTER TABLE "Trade" ADD COLUMN "bankAccountNumber" TEXT;
ALTER TABLE "Trade" ADD COLUMN "bankBsb" TEXT;

-- CreateTable
CREATE TABLE "Invoice" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "number" INTEGER NOT NULL,
    "projectId" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'DRAFT',
    "issueDate" DATETIME NOT NULL,
    "dueDate" DATETIME NOT NULL,
    "sentAt" DATETIME,
    "paidDate" DATETIME,
    "notes" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    "deletedAt" DATETIME,
    CONSTRAINT "Invoice_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "InvoiceLine" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "invoiceId" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "amountCents" INTEGER NOT NULL,
    "variationId" TEXT,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    CONSTRAINT "InvoiceLine_invoiceId_fkey" FOREIGN KEY ("invoiceId") REFERENCES "Invoice" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "InvoiceLine_variationId_fkey" FOREIGN KEY ("variationId") REFERENCES "Variation" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_CompanySettings" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT DEFAULT 1,
    "companyName" TEXT NOT NULL,
    "abn" TEXT,
    "address" TEXT,
    "phone" TEXT,
    "email" TEXT,
    "logoPath" TEXT NOT NULL DEFAULT '/logo.png',
    "gstRateBps" INTEGER NOT NULL DEFAULT 1000,
    "defaultMarkupBps" INTEGER NOT NULL DEFAULT 1500,
    "defaultContingencyBps" INTEGER NOT NULL DEFAULT 1000,
    "invoiceTermsDays" INTEGER NOT NULL DEFAULT 14,
    "billTermsDays" INTEGER NOT NULL DEFAULT 14,
    "bankAccountName" TEXT,
    "bankBsb" TEXT,
    "bankAccountNumber" TEXT,
    "updatedAt" DATETIME NOT NULL
);
INSERT INTO "new_CompanySettings" ("abn", "address", "companyName", "defaultContingencyBps", "defaultMarkupBps", "email", "gstRateBps", "id", "logoPath", "phone", "updatedAt") SELECT "abn", "address", "companyName", "defaultContingencyBps", "defaultMarkupBps", "email", "gstRateBps", "id", "logoPath", "phone", "updatedAt" FROM "CompanySettings";
DROP TABLE "CompanySettings";
ALTER TABLE "new_CompanySettings" RENAME TO "CompanySettings";
CREATE TABLE "new_IncomeEntry" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "projectId" TEXT NOT NULL,
    "invoiceId" TEXT,
    "variationId" TEXT,
    "type" TEXT NOT NULL,
    "reference" TEXT,
    "description" TEXT NOT NULL,
    "amountCents" INTEGER NOT NULL,
    "dateRaised" DATETIME NOT NULL,
    "datePaid" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    "deletedAt" DATETIME,
    CONSTRAINT "IncomeEntry_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "IncomeEntry_invoiceId_fkey" FOREIGN KEY ("invoiceId") REFERENCES "Invoice" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "IncomeEntry_variationId_fkey" FOREIGN KEY ("variationId") REFERENCES "Variation" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_IncomeEntry" ("amountCents", "createdAt", "datePaid", "dateRaised", "deletedAt", "description", "id", "projectId", "reference", "type", "updatedAt", "variationId") SELECT "amountCents", "createdAt", "datePaid", "dateRaised", "deletedAt", "description", "id", "projectId", "reference", "type", "updatedAt", "variationId" FROM "IncomeEntry";
DROP TABLE "IncomeEntry";
ALTER TABLE "new_IncomeEntry" RENAME TO "IncomeEntry";
CREATE UNIQUE INDEX "IncomeEntry_invoiceId_key" ON "IncomeEntry"("invoiceId");
CREATE INDEX "IncomeEntry_projectId_idx" ON "IncomeEntry"("projectId");
CREATE INDEX "IncomeEntry_dateRaised_idx" ON "IncomeEntry"("dateRaised");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;

-- CreateIndex
CREATE UNIQUE INDEX "Invoice_number_key" ON "Invoice"("number");

-- CreateIndex
CREATE INDEX "Invoice_projectId_idx" ON "Invoice"("projectId");
