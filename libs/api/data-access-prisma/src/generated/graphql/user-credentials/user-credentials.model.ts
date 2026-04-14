import { Field } from '@nestjs/graphql';
import { ObjectType } from '@nestjs/graphql';
import { ID } from '@nestjs/graphql';
import { User } from '../user/user.model';

@ObjectType()
export class UserCredentials {

    @Field(() => ID, {nullable:false})
    userId!: string;

    @Field(() => String, {nullable:false})
    passwordHash!: string;

    @Field(() => User, {nullable:false})
    user?: User;
}
