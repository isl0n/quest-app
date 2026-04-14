import { Field } from '@nestjs/graphql';
import { InputType } from '@nestjs/graphql';
import { QuestionUncheckedCreateNestedManyWithoutQuestInput } from '../question/question-unchecked-create-nested-many-without-quest.input';
import { QuestResultArchiveUncheckedCreateNestedManyWithoutQuestInput } from '../quest-result-archive/quest-result-archive-unchecked-create-nested-many-without-quest.input';

@InputType()
export class QuestUncheckedCreateWithoutResultsInput {

    @Field(() => String, {nullable:true})
    id?: string;

    @Field(() => String, {nullable:false})
    title!: string;

    @Field(() => String, {nullable:false})
    description!: string;

    @Field(() => String, {nullable:false})
    authorId!: string;

    @Field(() => Date, {nullable:true})
    createdAt?: Date | string;

    @Field(() => Boolean, {nullable:true})
    isDraft?: boolean;

    @Field(() => QuestionUncheckedCreateNestedManyWithoutQuestInput, {nullable:true})
    questions?: QuestionUncheckedCreateNestedManyWithoutQuestInput;

    @Field(() => QuestResultArchiveUncheckedCreateNestedManyWithoutQuestInput, {nullable:true})
    resultArchive?: QuestResultArchiveUncheckedCreateNestedManyWithoutQuestInput;
}
