-- CreateTable
CREATE TABLE "DiscountDailyStat" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "shop" TEXT NOT NULL,
    "statKey" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "count" INTEGER NOT NULL DEFAULT 0,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "ProcessedOrderWebhook" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "shop" TEXT NOT NULL,
    "orderId" TEXT NOT NULL,
    "topic" TEXT NOT NULL,
    "discountKeysJson" TEXT NOT NULL,
    "processedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "SyncJob" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "shop" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "payloadJson" TEXT,
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "maxAttempts" INTEGER NOT NULL DEFAULT 5,
    "runAfter" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "lockedAt" DATETIME,
    "lockedBy" TEXT,
    "lastError" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateIndex
CREATE INDEX "DiscountDailyStat_shop_idx" ON "DiscountDailyStat"("shop");

-- CreateIndex
CREATE UNIQUE INDEX "DiscountDailyStat_shop_statKey_kind_key" ON "DiscountDailyStat"("shop", "statKey", "kind");

-- CreateIndex
CREATE INDEX "ProcessedOrderWebhook_shop_idx" ON "ProcessedOrderWebhook"("shop");

-- CreateIndex
CREATE UNIQUE INDEX "ProcessedOrderWebhook_shop_orderId_topic_key" ON "ProcessedOrderWebhook"("shop", "orderId", "topic");

-- CreateIndex
CREATE INDEX "SyncJob_shop_status_idx" ON "SyncJob"("shop", "status");

-- CreateIndex
CREATE INDEX "SyncJob_status_runAfter_idx" ON "SyncJob"("status", "runAfter");

-- CreateIndex
CREATE INDEX "Session_shop_idx" ON "Session"("shop");
