import { registerEnumType } from '@nestjs/graphql';

export enum QuestResultArchiveScalarFieldEnum {
    id = "id",
    userId = "userId",
    questId = "questId",
    score = "score",
    completedAt = "completedAt",
    archivedAt = "archivedAt",
    archivedById = "archivedById",
    reason = "reason"
}


registerEnumType(QuestResultArchiveScalarFieldEnum, { name: 'QuestResultArchiveScalarFieldEnum', description: undefined })
