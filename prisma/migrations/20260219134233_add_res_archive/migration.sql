-- CreateTable
CREATE TABLE "quest_result_archive" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "questId" TEXT NOT NULL,
    "score" INTEGER NOT NULL,
    "completedAt" TIMESTAMP(3) NOT NULL,
    "archivedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "archivedById" TEXT,
    "reason" TEXT,

    CONSTRAINT "quest_result_archive_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "quest_result_archive_userId_archivedAt_idx" ON "quest_result_archive"("userId", "archivedAt");

-- CreateIndex
CREATE INDEX "quest_result_archive_questId_archivedAt_idx" ON "quest_result_archive"("questId", "archivedAt");

-- AddForeignKey
ALTER TABLE "quest_result_archive" ADD CONSTRAINT "quest_result_archive_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "quest_result_archive" ADD CONSTRAINT "quest_result_archive_questId_fkey" FOREIGN KEY ("questId") REFERENCES "quests"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "quest_result_archive" ADD CONSTRAINT "quest_result_archive_archivedById_fkey" FOREIGN KEY ("archivedById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
