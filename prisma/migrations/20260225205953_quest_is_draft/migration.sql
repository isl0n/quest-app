-- AlterTable
ALTER TABLE "quests" ADD COLUMN     "isDraft" BOOLEAN NOT NULL DEFAULT true;

-- CreateIndex
CREATE INDEX "quests_isDraft_idx" ON "quests"("isDraft");
