import { Field } from '@nestjs/graphql';
import { InputType } from '@nestjs/graphql';
import { QuestionCreateManyQuestInput } from './question-create-many-quest.input';
import { Type } from 'class-transformer';

@InputType()
export class QuestionCreateManyQuestInputEnvelope {

    @Field(() => [QuestionCreateManyQuestInput], {nullable:false})
    @Type(() => QuestionCreateManyQuestInput)
    data!: Array<QuestionCreateManyQuestInput>;

    @Field(() => Boolean, {nullable:true})
    skipDuplicates?: boolean;
}
