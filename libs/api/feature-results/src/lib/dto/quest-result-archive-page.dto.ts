import { Field, Int, ObjectType } from '@nestjs/graphql';
import { QuestResultArchive } from '@quest-app/api-data-access-prisma/gql';

@ObjectType('QuestResultArchivePage')
export class QuestResultArchivePageDto {
  @Field(() => [QuestResultArchive])
  items!: QuestResultArchive[];

  @Field(() => Int)
  totalCount!: number;
}
