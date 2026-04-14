import { registerEnumType } from '@nestjs/graphql';

export enum AnswerScalarFieldEnum {
    id = "id",
    text = "text",
    questionId = "questionId",
    isCorrect = "isCorrect"
}


registerEnumType(AnswerScalarFieldEnum, { name: 'AnswerScalarFieldEnum', description: undefined })
