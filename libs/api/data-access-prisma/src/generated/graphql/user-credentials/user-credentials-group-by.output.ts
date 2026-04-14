import { Field } from '@nestjs/graphql';
import { ObjectType } from '@nestjs/graphql';
import { UserCredentialsCountAggregate } from './user-credentials-count-aggregate.output';
import { UserCredentialsMinAggregate } from './user-credentials-min-aggregate.output';
import { UserCredentialsMaxAggregate } from './user-credentials-max-aggregate.output';

@ObjectType()
export class UserCredentialsGroupBy {

    @Field(() => String, {nullable:false})
    userId!: string;

    @Field(() => String, {nullable:false})
    passwordHash!: string;

    @Field(() => UserCredentialsCountAggregate, {nullable:true})
    _count?: UserCredentialsCountAggregate;

    @Field(() => UserCredentialsMinAggregate, {nullable:true})
    _min?: UserCredentialsMinAggregate;

    @Field(() => UserCredentialsMaxAggregate, {nullable:true})
    _max?: UserCredentialsMaxAggregate;
}
