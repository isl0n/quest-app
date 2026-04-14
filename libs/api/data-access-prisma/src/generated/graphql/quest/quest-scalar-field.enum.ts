import { registerEnumType } from '@nestjs/graphql';

export enum QuestScalarFieldEnum {
    id = "id",
    title = "title",
    description = "description",
    authorId = "authorId",
    createdAt = "createdAt",
    isDraft = "isDraft"
}


registerEnumType(QuestScalarFieldEnum, { name: 'QuestScalarFieldEnum', description: undefined })
