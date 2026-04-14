import { Field } from '@nestjs/graphql';
import { InputType } from '@nestjs/graphql';
import { UserCredentialsWhereInput } from './user-credentials-where.input';

@InputType()
export class UserCredentialsNullableScalarRelationFilter {

    @Field(() => UserCredentialsWhereInput, {nullable:true})
    is?: UserCredentialsWhereInput;

    @Field(() => UserCredentialsWhereInput, {nullable:true})
    isNot?: UserCredentialsWhereInput;
}
