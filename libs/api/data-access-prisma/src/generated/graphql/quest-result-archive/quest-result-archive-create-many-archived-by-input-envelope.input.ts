import { Field } from '@nestjs/graphql';
import { InputType } from '@nestjs/graphql';
import { QuestResultArchiveCreateManyArchivedByInput } from './quest-result-archive-create-many-archived-by.input';
import { Type } from 'class-transformer';

@InputType()
export class QuestResultArchiveCreateManyArchivedByInputEnvelope {

    @Field(() => [QuestResultArchiveCreateManyArchivedByInput], {nullable:false})
    @Type(() => QuestResultArchiveCreateManyArchivedByInput)
    data!: Array<QuestResultArchiveCreateManyArchivedByInput>;

    @Field(() => Boolean, {nullable:true})
    skipDuplicates?: boolean;
}
