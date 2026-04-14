import { Field } from '@nestjs/graphql';
import { InputType } from '@nestjs/graphql';
import { UserWhereInput } from './user-where.input';
import { Type } from 'class-transformer';
import { UserUpdateWithoutResultArchiveInput } from './user-update-without-result-archive.input';

@InputType()
export class UserUpdateToOneWithWhereWithoutResultArchiveInput {

    @Field(() => UserWhereInput, {nullable:true})
    @Type(() => UserWhereInput)
    where?: UserWhereInput;

    @Field(() => UserUpdateWithoutResultArchiveInput, {nullable:false})
    @Type(() => UserUpdateWithoutResultArchiveInput)
    data!: UserUpdateWithoutResultArchiveInput;
}
