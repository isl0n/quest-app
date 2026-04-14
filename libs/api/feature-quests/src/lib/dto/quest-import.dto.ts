import { Field, InputType, Int, ObjectType } from '@nestjs/graphql';
import { Quest } from '@quest-app/api-data-access-prisma/gql';

@InputType('QuestImportInput')
export class QuestImportInputDto {
  @Field(() => String)
  content!: string;
}

@ObjectType('QuestImportIssue')
export class QuestImportIssueDto {
  @Field(() => String)
  code!: string;

  @Field(() => String)
  message!: string;

  @Field(() => String)
  path!: string;
}

@ObjectType('QuestImportPreviewQuestion')
export class QuestImportPreviewQuestionDto {
  @Field(() => String)
  text!: string;

  @Field(() => Int)
  answersCount!: number;

  @Field(() => Int)
  correctAnswersCount!: number;
}

@ObjectType('QuestImportPreviewQuest')
export class QuestImportPreviewQuestDto {
  @Field(() => String)
  title!: string;

  @Field(() => String)
  description!: string;

  @Field(() => Int)
  questionsCount!: number;

  @Field(() => Int)
  answersCount!: number;

  @Field(() => Int)
  correctAnswersCount!: number;

  @Field(() => [QuestImportPreviewQuestionDto])
  questions!: QuestImportPreviewQuestionDto[];
}

@ObjectType('QuestImportPreviewPayload')
export class QuestImportPreviewPayloadDto {
  @Field(() => Boolean)
  valid!: boolean;

  @Field(() => Int)
  questsCount!: number;

  @Field(() => Int)
  questionsCount!: number;

  @Field(() => Int)
  answersCount!: number;

  @Field(() => [QuestImportIssueDto])
  errors!: QuestImportIssueDto[];

  @Field(() => [QuestImportIssueDto])
  warnings!: QuestImportIssueDto[];

  @Field(() => [QuestImportPreviewQuestDto])
  preview!: QuestImportPreviewQuestDto[];
}

@ObjectType('QuestImportPayload')
export class QuestImportPayloadDto {
  @Field(() => Int)
  importedCount!: number;

  @Field(() => [Quest])
  quests!: Quest[];
}
