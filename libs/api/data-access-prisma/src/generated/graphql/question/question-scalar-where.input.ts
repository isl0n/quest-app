import { Field } from '@nestjs/graphql';
import { InputType } from '@nestjs/graphql';
import { StringFilter } from '../prisma/string-filter.input';
import { IntFilter } from '../prisma/int-filter.input';

@InputType()
export class QuestionScalarWhereInput {

    @Field(() => [QuestionScalarWhereInput], {nullable:true})
    AND?: Array<QuestionScalarWhereInput>;

    @Field(() => [QuestionScalarWhereInput], {nullable:true})
    OR?: Array<QuestionScalarWhereInput>;

    @Field(() => [QuestionScalarWhereInput], {nullable:true})
    NOT?: Array<QuestionScalarWhereInput>;

    @Field(() => StringFilter, {nullable:true})
    id?: StringFilter;

    @Field(() => StringFilter, {nullable:true})
    text?: StringFilter;

    @Field(() => StringFilter, {nullable:true})
    questId?: StringFilter;

    @Field(() => IntFilter, {nullable:true})
    order?: IntFilter;
}
