import { Field } from '@nestjs/graphql';
import { InputType } from '@nestjs/graphql';
import { UserCreateNestedOneWithoutAuthoredQuestsInput } from '../user/user-create-nested-one-without-authored-quests.input';
import { QuestionCreateNestedManyWithoutQuestInput } from '../question/question-create-nested-many-without-quest.input';
import { QuestResultCreateNestedManyWithoutQuestInput } from '../quest-result/quest-result-create-nested-many-without-quest.input';
import { QuestResultArchiveCreateNestedManyWithoutQuestInput } from '../quest-result-archive/quest-result-archive-create-nested-many-without-quest.input';

@InputType()
export class QuestCreateInput {

    @Field(() => String, {nullable:true})
    id?: string;

    @Field(() => String, {nullable:false})
    title!: string;

    @Field(() => String, {nullable:false})
    description!: string;

    @Field(() => Date, {nullable:true})
    createdAt?: Date | string;

    @Field(() => Boolean, {nullable:true})
    isDraft?: boolean;

    @Field(() => UserCreateNestedOneWithoutAuthoredQuestsInput, {nullable:false})
    author!: UserCreateNestedOneWithoutAuthoredQuestsInput;

    @Field(() => QuestionCreateNestedManyWithoutQuestInput, {nullable:true})
    questions?: QuestionCreateNestedManyWithoutQuestInput;

    @Field(() => QuestResultCreateNestedManyWithoutQuestInput, {nullable:true})
    results?: QuestResultCreateNestedManyWithoutQuestInput;

    @Field(() => QuestResultArchiveCreateNestedManyWithoutQuestInput, {nullable:true})
    resultArchive?: QuestResultArchiveCreateNestedManyWithoutQuestInput;
}
