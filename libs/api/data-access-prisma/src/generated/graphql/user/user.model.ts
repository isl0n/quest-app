import { Field } from '@nestjs/graphql';
import { ObjectType } from '@nestjs/graphql';
import { ID } from '@nestjs/graphql';
import { Role } from '../prisma/role.enum';
import { UserCredentials } from '../user-credentials/user-credentials.model';
import { Quest } from '../quest/quest.model';
import { QuestResult } from '../quest-result/quest-result.model';
import { QuestResultArchive } from '../quest-result-archive/quest-result-archive.model';
import { UserCount } from './user-count.output';

@ObjectType()
export class User {

    @Field(() => ID, {nullable:false})
    id!: string;

    @Field(() => String, {nullable:false})
    email!: string;

    @Field(() => String, {nullable:false})
    userName!: string;

    @Field(() => Role, {defaultValue:'USER',nullable:false})
    role!: `${Role}`;

    @Field(() => UserCredentials, {nullable:true})
    credentials?: UserCredentials | null;

    @Field(() => [Quest], {nullable:true})
    authoredQuests?: Array<Quest>;

    @Field(() => [QuestResult], {nullable:true})
    results?: Array<QuestResult>;

    @Field(() => [QuestResultArchive], {nullable:true})
    resultArchive?: Array<QuestResultArchive>;

    @Field(() => [QuestResultArchive], {nullable:true})
    archivedResults?: Array<QuestResultArchive>;

    @Field(() => UserCount, {nullable:false})
    _count?: UserCount;
}
