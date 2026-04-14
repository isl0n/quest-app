import { Field } from '@nestjs/graphql';
import { InputType } from '@nestjs/graphql';
import { UserUpdateWithoutResultArchiveInput } from './user-update-without-result-archive.input';
import { Type } from 'class-transformer';
import { UserCreateWithoutResultArchiveInput } from './user-create-without-result-archive.input';
import { UserWhereInput } from './user-where.input';

@InputType()
export class UserUpsertWithoutResultArchiveInput {

    @Field(() => UserUpdateWithoutResultArchiveInput, {nullable:false})
    @Type(() => UserUpdateWithoutResultArchiveInput)
    update!: UserUpdateWithoutResultArchiveInput;

    @Field(() => UserCreateWithoutResultArchiveInput, {nullable:false})
    @Type(() => UserCreateWithoutResultArchiveInput)
    create!: UserCreateWithoutResultArchiveInput;

    @Field(() => UserWhereInput, {nullable:true})
    @Type(() => UserWhereInput)
    where?: UserWhereInput;
}
