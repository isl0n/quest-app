import { Field } from '@nestjs/graphql';
import { InputType } from '@nestjs/graphql';
import { Prisma } from '../../prisma/client';
import { UserWhereUniqueInput } from './user-where-unique.input';
import { Type } from 'class-transformer';
import { UserCreateWithoutResultArchiveInput } from './user-create-without-result-archive.input';

@InputType()
export class UserCreateOrConnectWithoutResultArchiveInput {

    @Field(() => UserWhereUniqueInput, {nullable:false})
    @Type(() => UserWhereUniqueInput)
    where!: Prisma.AtLeast<UserWhereUniqueInput, 'id' | 'email' | 'userName'>;

    @Field(() => UserCreateWithoutResultArchiveInput, {nullable:false})
    @Type(() => UserCreateWithoutResultArchiveInput)
    create!: UserCreateWithoutResultArchiveInput;
}
