import { Field } from '@nestjs/graphql';
import { ObjectType } from '@nestjs/graphql';
import { Int } from '@nestjs/graphql';

@ObjectType()
export class UserCount {

    @Field(() => Int, {nullable:false})
    authoredQuests?: number;

    @Field(() => Int, {nullable:false})
    results?: number;

    @Field(() => Int, {nullable:false})
    resultArchive?: number;

    @Field(() => Int, {nullable:false})
    archivedResults?: number;
}
