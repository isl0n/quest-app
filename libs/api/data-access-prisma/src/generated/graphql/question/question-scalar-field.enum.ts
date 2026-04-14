import { registerEnumType } from '@nestjs/graphql';

export enum QuestionScalarFieldEnum {
    id = "id",
    text = "text",
    questId = "questId",
    order = "order"
}


registerEnumType(QuestionScalarFieldEnum, { name: 'QuestionScalarFieldEnum', description: undefined })
