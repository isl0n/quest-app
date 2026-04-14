import { registerEnumType } from '@nestjs/graphql';

export enum QuestResultScalarFieldEnum {
    id = "id",
    userId = "userId",
    questId = "questId",
    score = "score",
    completedAt = "completedAt"
}


registerEnumType(QuestResultScalarFieldEnum, { name: 'QuestResultScalarFieldEnum', description: undefined })
