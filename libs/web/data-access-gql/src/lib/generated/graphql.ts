/* eslint-disable */
import { TypedDocumentNode as DocumentNode } from '@graphql-typed-document-node/core';
export type Maybe<T> = T | null;
export type InputMaybe<T> = T | null | undefined;
export type Exact<T extends { [key: string]: unknown }> = { [K in keyof T]: T[K] };
export type MakeOptional<T, K extends keyof T> = Omit<T, K> & { [SubKey in K]?: Maybe<T[SubKey]> };
export type MakeMaybe<T, K extends keyof T> = Omit<T, K> & { [SubKey in K]: Maybe<T[SubKey]> };
export type MakeEmpty<T extends { [key: string]: unknown }, K extends keyof T> = { [_ in K]?: never };
export type Incremental<T> = T | { [P in keyof T]?: P extends ' $fragmentName' | '__typename' ? T[P] : never };
/** All built-in and custom scalars, mapped to their actual values */
export type Scalars = {
  ID: { input: string; output: string; }
  String: { input: string; output: string; }
  Boolean: { input: boolean; output: boolean; }
  Int: { input: number; output: number; }
  Float: { input: number; output: number; }
  /** A date-time string at UTC, such as 2019-12-03T09:54:33Z, compliant with the date-time format. */
  DateTime: { input: any; output: any; }
};

export type AdminCreateUserInput = {
  email: Scalars['String']['input'];
  password: Scalars['String']['input'];
  role?: InputMaybe<Role>;
  userName: Scalars['String']['input'];
};

export type AdminResetPasswordInput = {
  newPassword: Scalars['String']['input'];
  userId: Scalars['ID']['input'];
};

export type AdminUpdateUserInput = {
  email?: InputMaybe<Scalars['String']['input']>;
  id: Scalars['ID']['input'];
  role?: InputMaybe<Role>;
  userName?: InputMaybe<Scalars['String']['input']>;
};

export type Answer = {
  __typename?: 'Answer';
  id: Scalars['ID']['output'];
  isCorrect: Scalars['Boolean']['output'];
  question: Question;
  questionId: Scalars['String']['output'];
  text: Scalars['String']['output'];
};

export type AnswerCountAggregate = {
  __typename?: 'AnswerCountAggregate';
  _all: Scalars['Int']['output'];
  id: Scalars['Int']['output'];
  isCorrect: Scalars['Int']['output'];
  questionId: Scalars['Int']['output'];
  text: Scalars['Int']['output'];
};

export type AnswerCreateInput = {
  isCorrect?: InputMaybe<Scalars['Boolean']['input']>;
  questionId: Scalars['ID']['input'];
  text: Scalars['String']['input'];
};

export type AnswerFilterInput = {
  isCorrect?: InputMaybe<Scalars['Boolean']['input']>;
  questionId?: InputMaybe<Scalars['ID']['input']>;
  questionIdIn?: InputMaybe<Array<Scalars['ID']['input']>>;
  textContains?: InputMaybe<Scalars['String']['input']>;
};

export type AnswerListArgs = {
  filter?: InputMaybe<AnswerFilterInput>;
  orderBy?: InputMaybe<Array<AnswerOrderByInput>>;
  skip?: InputMaybe<Scalars['Int']['input']>;
  take?: InputMaybe<Scalars['Int']['input']>;
};

export type AnswerMaxAggregate = {
  __typename?: 'AnswerMaxAggregate';
  id?: Maybe<Scalars['String']['output']>;
  isCorrect?: Maybe<Scalars['Boolean']['output']>;
  questionId?: Maybe<Scalars['String']['output']>;
  text?: Maybe<Scalars['String']['output']>;
};

export type AnswerMinAggregate = {
  __typename?: 'AnswerMinAggregate';
  id?: Maybe<Scalars['String']['output']>;
  isCorrect?: Maybe<Scalars['Boolean']['output']>;
  questionId?: Maybe<Scalars['String']['output']>;
  text?: Maybe<Scalars['String']['output']>;
};

export type AnswerOrderByInput = {
  direction?: SortOrder;
  field: AnswerOrderField;
};

export enum AnswerOrderField {
  IsCorrect = 'IsCorrect',
  QuestionId = 'QuestionId',
  Text = 'Text'
}

export type AnswerUpdateInput = {
  isCorrect?: InputMaybe<Scalars['Boolean']['input']>;
  text?: InputMaybe<Scalars['String']['input']>;
};

export type AuthPayload = {
  __typename?: 'AuthPayload';
  accessToken: Scalars['String']['output'];
};

export type ChangeMyPasswordInput = {
  currentPassword: Scalars['String']['input'];
  newPassword: Scalars['String']['input'];
};

export type LoginInput = {
  email: Scalars['String']['input'];
  password: Scalars['String']['input'];
};

export type Mutation = {
  __typename?: 'Mutation';
  adminCreateUser: User;
  adminDeleteUser: Scalars['Boolean']['output'];
  adminResetPassword: Scalars['Boolean']['output'];
  adminUpdateUser: User;
  answerCreate: Answer;
  answerDelete: Answer;
  answerUpdate: Answer;
  changeMyPassword: Scalars['Boolean']['output'];
  login: AuthPayload;
  questCreate: Quest;
  questDelete: Quest;
  questImport: QuestImportPayload;
  questImportPreview: QuestImportPreviewPayload;
  questPass: PassQuestPayload;
  questResultArchiveCreate: QuestResultArchive;
  questUpdate: Quest;
  questionCreate: Question;
  questionDelete: Question;
  questionUpdate: Question;
};


export type MutationAdminCreateUserArgs = {
  input: AdminCreateUserInput;
};


export type MutationAdminDeleteUserArgs = {
  id: Scalars['ID']['input'];
};


export type MutationAdminResetPasswordArgs = {
  input: AdminResetPasswordInput;
};


export type MutationAdminUpdateUserArgs = {
  input: AdminUpdateUserInput;
};


export type MutationAnswerCreateArgs = {
  input: AnswerCreateInput;
};


export type MutationAnswerDeleteArgs = {
  id: Scalars['ID']['input'];
};


export type MutationAnswerUpdateArgs = {
  id: Scalars['ID']['input'];
  input: AnswerUpdateInput;
};


export type MutationChangeMyPasswordArgs = {
  input: ChangeMyPasswordInput;
};


export type MutationLoginArgs = {
  input: LoginInput;
};


export type MutationQuestCreateArgs = {
  input: QuestCreateInput;
};


export type MutationQuestDeleteArgs = {
  id: Scalars['ID']['input'];
};


export type MutationQuestImportArgs = {
  input: QuestImportInput;
};


export type MutationQuestImportPreviewArgs = {
  input: QuestImportInput;
};


export type MutationQuestPassArgs = {
  input: PassQuestInput;
};


export type MutationQuestResultArchiveCreateArgs = {
  input: QuestResultArchiveCreateInput;
};


export type MutationQuestUpdateArgs = {
  id: Scalars['ID']['input'];
  input: QuestUpdateInput;
};


export type MutationQuestionCreateArgs = {
  input: QuestionCreateInput;
};


export type MutationQuestionDeleteArgs = {
  id: Scalars['ID']['input'];
};


export type MutationQuestionUpdateArgs = {
  id: Scalars['ID']['input'];
  input: QuestionUpdateInput;
};

export type MyQuestResultArchivesArgs = {
  questId?: InputMaybe<Scalars['ID']['input']>;
  take?: InputMaybe<Scalars['Int']['input']>;
};

export type MyQuestResultsArgs = {
  questId?: InputMaybe<Scalars['ID']['input']>;
};

export type MyQuestTotalResultsArgs = {
  questId?: InputMaybe<Scalars['ID']['input']>;
  take?: InputMaybe<Scalars['Int']['input']>;
};

export type PassQuestAnswerInput = {
  answerId: Scalars['ID']['input'];
  questionId: Scalars['ID']['input'];
};

export type PassQuestInput = {
  answers: Array<PassQuestAnswerInput>;
  questId: Scalars['ID']['input'];
};

export type PassQuestPayload = {
  __typename?: 'PassQuestPayload';
  persisted: Scalars['Boolean']['output'];
  questResultId?: Maybe<Scalars['ID']['output']>;
  score: Scalars['Int']['output'];
  total: Scalars['Int']['output'];
};

export type Query = {
  __typename?: 'Query';
  answer?: Maybe<Answer>;
  answers: Array<Answer>;
  me: User;
  myQuestResultArchives: Array<QuestResultArchive>;
  myQuestResults: Array<QuestResult>;
  myQuestTotalResults: Array<QuestResult>;
  quest: Quest;
  questForPass: QuestForPassDto;
  questPassStatus: QuestPassStatusDto;
  questResult: QuestResult;
  questResultArchive: QuestResultArchive;
  questResultArchivesPage: QuestResultArchivePage;
  questResultsPage: QuestResultPage;
  question?: Maybe<Question>;
  questions: Array<Question>;
  questsPage: QuestPage;
  user: User;
  usersPage: UserPage;
};


export type QueryAnswerArgs = {
  id: Scalars['ID']['input'];
};


export type QueryAnswersArgs = {
  args?: InputMaybe<AnswerListArgs>;
};


export type QueryMyQuestResultArchivesArgs = {
  args?: InputMaybe<MyQuestResultArchivesArgs>;
};


export type QueryMyQuestResultsArgs = {
  args?: InputMaybe<MyQuestResultsArgs>;
};


export type QueryMyQuestTotalResultsArgs = {
  args?: InputMaybe<MyQuestTotalResultsArgs>;
};


export type QueryQuestArgs = {
  id: Scalars['ID']['input'];
};


export type QueryQuestForPassArgs = {
  id: Scalars['ID']['input'];
};


export type QueryQuestPassStatusArgs = {
  id: Scalars['ID']['input'];
};


export type QueryQuestResultArgs = {
  id: Scalars['ID']['input'];
};


export type QueryQuestResultArchiveArgs = {
  id: Scalars['ID']['input'];
};


export type QueryQuestResultArchivesPageArgs = {
  args?: InputMaybe<QuestResultArchiveListArgs>;
};


export type QueryQuestResultsPageArgs = {
  args?: InputMaybe<QuestResultListArgs>;
};


export type QueryQuestionArgs = {
  id: Scalars['ID']['input'];
};


export type QueryQuestionsArgs = {
  args?: InputMaybe<QuestionListArgs>;
};


export type QueryQuestsPageArgs = {
  args?: InputMaybe<QuestListArgs>;
};


export type QueryUserArgs = {
  id: Scalars['ID']['input'];
};


export type QueryUsersPageArgs = {
  args?: InputMaybe<UserListArgs>;
};

export type Quest = {
  __typename?: 'Quest';
  _count: QuestCount;
  author: User;
  authorId: Scalars['String']['output'];
  createdAt: Scalars['DateTime']['output'];
  description: Scalars['String']['output'];
  id: Scalars['ID']['output'];
  isDraft: Scalars['Boolean']['output'];
  questions?: Maybe<Array<Question>>;
  resultArchive?: Maybe<Array<QuestResultArchive>>;
  results?: Maybe<Array<QuestResult>>;
  /**
   * Business invariant: quest titles must stay unique without case sensitivity.
   * Current slice intentionally relies on API create/update enforcement; DB-level hardening is tracked separately in docs/development/development-plan.md (5.2.1.1).
   */
  title: Scalars['String']['output'];
};

export type QuestCount = {
  __typename?: 'QuestCount';
  questions: Scalars['Int']['output'];
  resultArchive: Scalars['Int']['output'];
  results: Scalars['Int']['output'];
};

export type QuestCountAggregate = {
  __typename?: 'QuestCountAggregate';
  _all: Scalars['Int']['output'];
  authorId: Scalars['Int']['output'];
  createdAt: Scalars['Int']['output'];
  description: Scalars['Int']['output'];
  id: Scalars['Int']['output'];
  isDraft: Scalars['Int']['output'];
  title: Scalars['Int']['output'];
};

export type QuestCreateInput = {
  description: Scalars['String']['input'];
  title: Scalars['String']['input'];
};

export type QuestFilterInput = {
  authorId?: InputMaybe<Scalars['ID']['input']>;
  isDraft?: InputMaybe<Scalars['Boolean']['input']>;
  titleContains?: InputMaybe<Scalars['String']['input']>;
};

export type QuestForPassAnswerDto = {
  __typename?: 'QuestForPassAnswerDto';
  id: Scalars['ID']['output'];
  questionId: Scalars['ID']['output'];
  text: Scalars['String']['output'];
};

export type QuestForPassDto = {
  __typename?: 'QuestForPassDto';
  description: Scalars['String']['output'];
  id: Scalars['ID']['output'];
  questions: Array<QuestForPassQuestionDto>;
  title: Scalars['String']['output'];
};

export type QuestForPassQuestionDto = {
  __typename?: 'QuestForPassQuestionDto';
  answers: Array<QuestForPassAnswerDto>;
  id: Scalars['ID']['output'];
  multiCorrect: Scalars['Boolean']['output'];
  order: Scalars['Int']['output'];
  questId: Scalars['ID']['output'];
  text: Scalars['String']['output'];
};

export type QuestImportInput = {
  content: Scalars['String']['input'];
};

export type QuestImportIssue = {
  __typename?: 'QuestImportIssue';
  code: Scalars['String']['output'];
  message: Scalars['String']['output'];
  path: Scalars['String']['output'];
};

export type QuestImportPayload = {
  __typename?: 'QuestImportPayload';
  importedCount: Scalars['Int']['output'];
  quests: Array<Quest>;
};

export type QuestImportPreviewPayload = {
  __typename?: 'QuestImportPreviewPayload';
  answersCount: Scalars['Int']['output'];
  errors: Array<QuestImportIssue>;
  preview: Array<QuestImportPreviewQuest>;
  questionsCount: Scalars['Int']['output'];
  questsCount: Scalars['Int']['output'];
  valid: Scalars['Boolean']['output'];
  warnings: Array<QuestImportIssue>;
};

export type QuestImportPreviewQuest = {
  __typename?: 'QuestImportPreviewQuest';
  answersCount: Scalars['Int']['output'];
  correctAnswersCount: Scalars['Int']['output'];
  description: Scalars['String']['output'];
  questions: Array<QuestImportPreviewQuestion>;
  questionsCount: Scalars['Int']['output'];
  title: Scalars['String']['output'];
};

export type QuestImportPreviewQuestion = {
  __typename?: 'QuestImportPreviewQuestion';
  answersCount: Scalars['Int']['output'];
  correctAnswersCount: Scalars['Int']['output'];
  text: Scalars['String']['output'];
};

export type QuestListArgs = {
  filter?: InputMaybe<QuestFilterInput>;
  orderBy?: InputMaybe<Array<QuestOrderByInput>>;
  skip?: InputMaybe<Scalars['Int']['input']>;
  take?: InputMaybe<Scalars['Int']['input']>;
};

export type QuestMaxAggregate = {
  __typename?: 'QuestMaxAggregate';
  authorId?: Maybe<Scalars['String']['output']>;
  createdAt?: Maybe<Scalars['DateTime']['output']>;
  description?: Maybe<Scalars['String']['output']>;
  id?: Maybe<Scalars['String']['output']>;
  isDraft?: Maybe<Scalars['Boolean']['output']>;
  title?: Maybe<Scalars['String']['output']>;
};

export type QuestMinAggregate = {
  __typename?: 'QuestMinAggregate';
  authorId?: Maybe<Scalars['String']['output']>;
  createdAt?: Maybe<Scalars['DateTime']['output']>;
  description?: Maybe<Scalars['String']['output']>;
  id?: Maybe<Scalars['String']['output']>;
  isDraft?: Maybe<Scalars['Boolean']['output']>;
  title?: Maybe<Scalars['String']['output']>;
};

export type QuestOrderByInput = {
  direction?: SortOrder;
  field: QuestOrderField;
};

export enum QuestOrderField {
  CreatedAt = 'CreatedAt',
  Title = 'Title'
}

export type QuestPage = {
  __typename?: 'QuestPage';
  items: Array<Quest>;
  totalCount: Scalars['Int']['output'];
};

export enum QuestPassAvailabilityStatus {
  AlreadyCompleted = 'ALREADY_COMPLETED',
  Available = 'AVAILABLE',
  DraftAdminPreview = 'DRAFT_ADMIN_PREVIEW'
}

export type QuestPassStatusDto = {
  __typename?: 'QuestPassStatusDto';
  canStart: Scalars['Boolean']['output'];
  existingResultId?: Maybe<Scalars['ID']['output']>;
  persistedOnComplete: Scalars['Boolean']['output'];
  questId: Scalars['ID']['output'];
  status: QuestPassAvailabilityStatus;
};

export type QuestResult = {
  __typename?: 'QuestResult';
  completedAt: Scalars['DateTime']['output'];
  id: Scalars['ID']['output'];
  quest: Quest;
  questId: Scalars['String']['output'];
  score: Scalars['Int']['output'];
  user: User;
  userId: Scalars['String']['output'];
};

export type QuestResultArchive = {
  __typename?: 'QuestResultArchive';
  archivedAt: Scalars['DateTime']['output'];
  archivedBy?: Maybe<User>;
  archivedById?: Maybe<Scalars['String']['output']>;
  completedAt: Scalars['DateTime']['output'];
  id: Scalars['ID']['output'];
  quest: Quest;
  questId: Scalars['String']['output'];
  reason?: Maybe<Scalars['String']['output']>;
  score: Scalars['Int']['output'];
  user: User;
  userId: Scalars['String']['output'];
};

export type QuestResultArchiveAvgAggregate = {
  __typename?: 'QuestResultArchiveAvgAggregate';
  score?: Maybe<Scalars['Float']['output']>;
};

export type QuestResultArchiveCountAggregate = {
  __typename?: 'QuestResultArchiveCountAggregate';
  _all: Scalars['Int']['output'];
  archivedAt: Scalars['Int']['output'];
  archivedById: Scalars['Int']['output'];
  completedAt: Scalars['Int']['output'];
  id: Scalars['Int']['output'];
  questId: Scalars['Int']['output'];
  reason: Scalars['Int']['output'];
  score: Scalars['Int']['output'];
  userId: Scalars['Int']['output'];
};

export type QuestResultArchiveCreateInput = {
  questResultId: Scalars['ID']['input'];
  reason?: InputMaybe<Scalars['String']['input']>;
};

export type QuestResultArchiveFilterInput = {
  archivedById?: InputMaybe<Scalars['ID']['input']>;
  archivedByUserNameContains?: InputMaybe<Scalars['String']['input']>;
  questId?: InputMaybe<Scalars['ID']['input']>;
  questTitleContains?: InputMaybe<Scalars['String']['input']>;
  reasonContains?: InputMaybe<Scalars['String']['input']>;
  userId?: InputMaybe<Scalars['ID']['input']>;
  userNameContains?: InputMaybe<Scalars['String']['input']>;
};

export type QuestResultArchiveListArgs = {
  filter?: InputMaybe<QuestResultArchiveFilterInput>;
  orderBy?: InputMaybe<Array<QuestResultArchiveOrderByInput>>;
  skip?: InputMaybe<Scalars['Int']['input']>;
  take?: InputMaybe<Scalars['Int']['input']>;
};

export type QuestResultArchiveMaxAggregate = {
  __typename?: 'QuestResultArchiveMaxAggregate';
  archivedAt?: Maybe<Scalars['DateTime']['output']>;
  archivedById?: Maybe<Scalars['String']['output']>;
  completedAt?: Maybe<Scalars['DateTime']['output']>;
  id?: Maybe<Scalars['String']['output']>;
  questId?: Maybe<Scalars['String']['output']>;
  reason?: Maybe<Scalars['String']['output']>;
  score?: Maybe<Scalars['Int']['output']>;
  userId?: Maybe<Scalars['String']['output']>;
};

export type QuestResultArchiveMinAggregate = {
  __typename?: 'QuestResultArchiveMinAggregate';
  archivedAt?: Maybe<Scalars['DateTime']['output']>;
  archivedById?: Maybe<Scalars['String']['output']>;
  completedAt?: Maybe<Scalars['DateTime']['output']>;
  id?: Maybe<Scalars['String']['output']>;
  questId?: Maybe<Scalars['String']['output']>;
  reason?: Maybe<Scalars['String']['output']>;
  score?: Maybe<Scalars['Int']['output']>;
  userId?: Maybe<Scalars['String']['output']>;
};

export type QuestResultArchiveOrderByInput = {
  direction?: SortOrder;
  field: QuestResultArchiveOrderField;
};

export enum QuestResultArchiveOrderField {
  ArchivedAt = 'ArchivedAt',
  CompletedAt = 'CompletedAt',
  Id = 'Id',
  Score = 'Score'
}

export type QuestResultArchivePage = {
  __typename?: 'QuestResultArchivePage';
  items: Array<QuestResultArchive>;
  totalCount: Scalars['Int']['output'];
};

export type QuestResultArchiveSumAggregate = {
  __typename?: 'QuestResultArchiveSumAggregate';
  score?: Maybe<Scalars['Int']['output']>;
};

export type QuestResultAvgAggregate = {
  __typename?: 'QuestResultAvgAggregate';
  score?: Maybe<Scalars['Float']['output']>;
};

export type QuestResultCountAggregate = {
  __typename?: 'QuestResultCountAggregate';
  _all: Scalars['Int']['output'];
  completedAt: Scalars['Int']['output'];
  id: Scalars['Int']['output'];
  questId: Scalars['Int']['output'];
  score: Scalars['Int']['output'];
  userId: Scalars['Int']['output'];
};

export type QuestResultFilterInput = {
  questId?: InputMaybe<Scalars['ID']['input']>;
  scoreMax?: InputMaybe<Scalars['Int']['input']>;
  scoreMin?: InputMaybe<Scalars['Int']['input']>;
  userId?: InputMaybe<Scalars['ID']['input']>;
};

export type QuestResultListArgs = {
  filter?: InputMaybe<QuestResultFilterInput>;
  orderBy?: InputMaybe<Array<QuestResultOrderByInput>>;
  skip?: InputMaybe<Scalars['Int']['input']>;
  take?: InputMaybe<Scalars['Int']['input']>;
};

export type QuestResultMaxAggregate = {
  __typename?: 'QuestResultMaxAggregate';
  completedAt?: Maybe<Scalars['DateTime']['output']>;
  id?: Maybe<Scalars['String']['output']>;
  questId?: Maybe<Scalars['String']['output']>;
  score?: Maybe<Scalars['Int']['output']>;
  userId?: Maybe<Scalars['String']['output']>;
};

export type QuestResultMinAggregate = {
  __typename?: 'QuestResultMinAggregate';
  completedAt?: Maybe<Scalars['DateTime']['output']>;
  id?: Maybe<Scalars['String']['output']>;
  questId?: Maybe<Scalars['String']['output']>;
  score?: Maybe<Scalars['Int']['output']>;
  userId?: Maybe<Scalars['String']['output']>;
};

export type QuestResultOrderByInput = {
  direction?: SortOrder;
  field: QuestResultOrderField;
};

export enum QuestResultOrderField {
  CompletedAt = 'CompletedAt',
  Id = 'Id',
  Score = 'Score'
}

export type QuestResultPage = {
  __typename?: 'QuestResultPage';
  items: Array<QuestResult>;
  totalCount: Scalars['Int']['output'];
};

export type QuestResultSumAggregate = {
  __typename?: 'QuestResultSumAggregate';
  score?: Maybe<Scalars['Int']['output']>;
};

export type QuestUpdateInput = {
  description?: InputMaybe<Scalars['String']['input']>;
  isDraft?: InputMaybe<Scalars['Boolean']['input']>;
  title?: InputMaybe<Scalars['String']['input']>;
};

export type Question = {
  __typename?: 'Question';
  _count: QuestionCount;
  answers?: Maybe<Array<Answer>>;
  id: Scalars['ID']['output'];
  order: Scalars['Int']['output'];
  quest: Quest;
  questId: Scalars['String']['output'];
  text: Scalars['String']['output'];
};

export type QuestionAvgAggregate = {
  __typename?: 'QuestionAvgAggregate';
  order?: Maybe<Scalars['Float']['output']>;
};

export type QuestionCount = {
  __typename?: 'QuestionCount';
  answers: Scalars['Int']['output'];
};

export type QuestionCountAggregate = {
  __typename?: 'QuestionCountAggregate';
  _all: Scalars['Int']['output'];
  id: Scalars['Int']['output'];
  order: Scalars['Int']['output'];
  questId: Scalars['Int']['output'];
  text: Scalars['Int']['output'];
};

export type QuestionCreateInput = {
  order: Scalars['Int']['input'];
  questId: Scalars['ID']['input'];
  text: Scalars['String']['input'];
};

export type QuestionFilterInput = {
  order?: InputMaybe<Scalars['Int']['input']>;
  questId?: InputMaybe<Scalars['ID']['input']>;
  textContains?: InputMaybe<Scalars['String']['input']>;
};

export type QuestionListArgs = {
  filter?: InputMaybe<QuestionFilterInput>;
  orderBy?: InputMaybe<Array<QuestionOrderByInput>>;
  skip?: InputMaybe<Scalars['Int']['input']>;
  take?: InputMaybe<Scalars['Int']['input']>;
};

export type QuestionMaxAggregate = {
  __typename?: 'QuestionMaxAggregate';
  id?: Maybe<Scalars['String']['output']>;
  order?: Maybe<Scalars['Int']['output']>;
  questId?: Maybe<Scalars['String']['output']>;
  text?: Maybe<Scalars['String']['output']>;
};

export type QuestionMinAggregate = {
  __typename?: 'QuestionMinAggregate';
  id?: Maybe<Scalars['String']['output']>;
  order?: Maybe<Scalars['Int']['output']>;
  questId?: Maybe<Scalars['String']['output']>;
  text?: Maybe<Scalars['String']['output']>;
};

export type QuestionOrderByInput = {
  direction?: SortOrder;
  field: QuestionOrderField;
};

export enum QuestionOrderField {
  Order = 'Order',
  QuestId = 'QuestId',
  Text = 'Text'
}

export type QuestionSumAggregate = {
  __typename?: 'QuestionSumAggregate';
  order?: Maybe<Scalars['Int']['output']>;
};

export type QuestionUpdateInput = {
  order?: InputMaybe<Scalars['Int']['input']>;
  text?: InputMaybe<Scalars['String']['input']>;
};

export enum Role {
  Admin = 'ADMIN',
  User = 'USER'
}

export enum SortOrder {
  Asc = 'asc',
  Desc = 'desc'
}

export type User = {
  __typename?: 'User';
  _count: UserCount;
  archivedResults?: Maybe<Array<QuestResultArchive>>;
  authoredQuests?: Maybe<Array<Quest>>;
  credentials?: Maybe<UserCredentials>;
  email: Scalars['String']['output'];
  id: Scalars['ID']['output'];
  resultArchive?: Maybe<Array<QuestResultArchive>>;
  results?: Maybe<Array<QuestResult>>;
  role: Role;
  userName: Scalars['String']['output'];
};

export type UserCount = {
  __typename?: 'UserCount';
  archivedResults: Scalars['Int']['output'];
  authoredQuests: Scalars['Int']['output'];
  resultArchive: Scalars['Int']['output'];
  results: Scalars['Int']['output'];
};

export type UserCountAggregate = {
  __typename?: 'UserCountAggregate';
  _all: Scalars['Int']['output'];
  email: Scalars['Int']['output'];
  id: Scalars['Int']['output'];
  role: Scalars['Int']['output'];
  userName: Scalars['Int']['output'];
};

export type UserCredentials = {
  __typename?: 'UserCredentials';
  passwordHash: Scalars['String']['output'];
  user: User;
  userId: Scalars['ID']['output'];
};

export type UserCredentialsCountAggregate = {
  __typename?: 'UserCredentialsCountAggregate';
  _all: Scalars['Int']['output'];
  passwordHash: Scalars['Int']['output'];
  userId: Scalars['Int']['output'];
};

export type UserCredentialsMaxAggregate = {
  __typename?: 'UserCredentialsMaxAggregate';
  passwordHash?: Maybe<Scalars['String']['output']>;
  userId?: Maybe<Scalars['String']['output']>;
};

export type UserCredentialsMinAggregate = {
  __typename?: 'UserCredentialsMinAggregate';
  passwordHash?: Maybe<Scalars['String']['output']>;
  userId?: Maybe<Scalars['String']['output']>;
};

export type UserFilterInput = {
  emailContains?: InputMaybe<Scalars['String']['input']>;
  role?: InputMaybe<Role>;
  userNameContains?: InputMaybe<Scalars['String']['input']>;
};

export type UserListArgs = {
  filter?: InputMaybe<UserFilterInput>;
  orderBy?: InputMaybe<Array<UserOrderByInput>>;
  skip?: InputMaybe<Scalars['Int']['input']>;
  take?: InputMaybe<Scalars['Int']['input']>;
};

export type UserMaxAggregate = {
  __typename?: 'UserMaxAggregate';
  email?: Maybe<Scalars['String']['output']>;
  id?: Maybe<Scalars['String']['output']>;
  role?: Maybe<Role>;
  userName?: Maybe<Scalars['String']['output']>;
};

export type UserMinAggregate = {
  __typename?: 'UserMinAggregate';
  email?: Maybe<Scalars['String']['output']>;
  id?: Maybe<Scalars['String']['output']>;
  role?: Maybe<Role>;
  userName?: Maybe<Scalars['String']['output']>;
};

export type UserOrderByInput = {
  direction?: SortOrder;
  field: UserOrderField;
};

export enum UserOrderField {
  Email = 'Email',
  Id = 'Id',
  Role = 'Role',
  UserName = 'UserName'
}

export type UserPage = {
  __typename?: 'UserPage';
  items: Array<User>;
  totalCount: Scalars['Int']['output'];
};

export type QuestResultArchiveListItemFragment = { __typename?: 'QuestResultArchive', id: string, score: number, completedAt: any, archivedAt: any, reason?: string | null, user: { __typename?: 'User', id: string, userName: string }, quest: { __typename?: 'Quest', id: string, title: string }, archivedBy?: { __typename?: 'User', userName: string } | null } & { ' $fragmentName'?: 'QuestResultArchiveListItemFragment' };

export type QuestResultArchivesQueryVariables = Exact<{
  args?: InputMaybe<QuestResultArchiveListArgs>;
}>;


export type QuestResultArchivesQuery = { __typename?: 'Query', questResultArchivesPage: { __typename?: 'QuestResultArchivePage', totalCount: number, items: Array<(
      { __typename?: 'QuestResultArchive' }
      & { ' $fragmentRefs'?: { 'QuestResultArchiveListItemFragment': QuestResultArchiveListItemFragment } }
    )> } };

export type ChangeMyPasswordMutationVariables = Exact<{
  input: ChangeMyPasswordInput;
}>;


export type ChangeMyPasswordMutation = { __typename?: 'Mutation', changeMyPassword: boolean };

export type LoginMutationVariables = Exact<{
  input: LoginInput;
}>;


export type LoginMutation = { __typename?: 'Mutation', login: { __typename?: 'AuthPayload', accessToken: string } };

export type MeQueryVariables = Exact<{ [key: string]: never; }>;


export type MeQuery = { __typename?: 'Query', me: { __typename?: 'User', id: string, email: string, userName: string, role: Role } };

export type MyQuestTotalResultsQueryVariables = Exact<{
  args?: InputMaybe<MyQuestTotalResultsArgs>;
}>;


export type MyQuestTotalResultsQuery = { __typename?: 'Query', myQuestTotalResults: Array<{ __typename?: 'QuestResult', id: string, completedAt: any, score: number, questId: string, quest: { __typename?: 'Quest', title: string } }> };

export type AnswerAdminFieldsFragment = { __typename?: 'Answer', id: string, questionId: string, text: string, isCorrect: boolean } & { ' $fragmentName'?: 'AnswerAdminFieldsFragment' };

export type AnswerCreateMutationVariables = Exact<{
  input: AnswerCreateInput;
}>;


export type AnswerCreateMutation = { __typename?: 'Mutation', answerCreate: (
    { __typename?: 'Answer' }
    & { ' $fragmentRefs'?: { 'AnswerAdminFieldsFragment': AnswerAdminFieldsFragment } }
  ) };

export type AnswerDeleteMutationVariables = Exact<{
  id: Scalars['ID']['input'];
}>;


export type AnswerDeleteMutation = { __typename?: 'Mutation', answerDelete: { __typename?: 'Answer', id: string, questionId: string } };

export type AnswerUpdateMutationVariables = Exact<{
  id: Scalars['ID']['input'];
  input: AnswerUpdateInput;
}>;


export type AnswerUpdateMutation = { __typename?: 'Mutation', answerUpdate: (
    { __typename?: 'Answer' }
    & { ' $fragmentRefs'?: { 'AnswerAdminFieldsFragment': AnswerAdminFieldsFragment } }
  ) };

export type AnswerQueryVariables = Exact<{
  id: Scalars['ID']['input'];
}>;


export type AnswerQuery = { __typename?: 'Query', answer?: (
    { __typename?: 'Answer' }
    & { ' $fragmentRefs'?: { 'AnswerAdminFieldsFragment': AnswerAdminFieldsFragment } }
  ) | null };

export type AnswersQueryVariables = Exact<{
  args?: InputMaybe<AnswerListArgs>;
}>;


export type AnswersQuery = { __typename?: 'Query', answers: Array<(
    { __typename?: 'Answer' }
    & { ' $fragmentRefs'?: { 'AnswerAdminFieldsFragment': AnswerAdminFieldsFragment } }
  )> };

export type QuestCreateMutationVariables = Exact<{
  input: QuestCreateInput;
}>;


export type QuestCreateMutation = { __typename?: 'Mutation', questCreate: { __typename?: 'Quest', id: string, title: string, description: string, createdAt: any, isDraft: boolean } };

export type QuestDeleteMutationVariables = Exact<{
  id: Scalars['ID']['input'];
}>;


export type QuestDeleteMutation = { __typename?: 'Mutation', questDelete: { __typename?: 'Quest', id: string } };

export type QuestForPassQueryVariables = Exact<{
  id: Scalars['ID']['input'];
}>;


export type QuestForPassQuery = { __typename?: 'Query', questForPass: { __typename?: 'QuestForPassDto', id: string, title: string, description: string, questions: Array<{ __typename?: 'QuestForPassQuestionDto', id: string, questId: string, order: number, text: string, multiCorrect: boolean, answers: Array<{ __typename?: 'QuestForPassAnswerDto', id: string, questionId: string, text: string }> }> } };

export type QuestImportPreviewMutationVariables = Exact<{
  input: QuestImportInput;
}>;


export type QuestImportPreviewMutation = { __typename?: 'Mutation', questImportPreview: { __typename?: 'QuestImportPreviewPayload', valid: boolean, questsCount: number, questionsCount: number, answersCount: number, errors: Array<{ __typename?: 'QuestImportIssue', code: string, message: string, path: string }>, warnings: Array<{ __typename?: 'QuestImportIssue', code: string, message: string, path: string }>, preview: Array<{ __typename?: 'QuestImportPreviewQuest', title: string, description: string, questionsCount: number, answersCount: number, correctAnswersCount: number, questions: Array<{ __typename?: 'QuestImportPreviewQuestion', text: string, answersCount: number, correctAnswersCount: number }> }> } };

export type QuestImportMutationVariables = Exact<{
  input: QuestImportInput;
}>;


export type QuestImportMutation = { __typename?: 'Mutation', questImport: { __typename?: 'QuestImportPayload', importedCount: number, quests: Array<{ __typename?: 'Quest', id: string, title: string, description: string, createdAt: any, isDraft: boolean }> } };

export type QuestPassStatusQueryVariables = Exact<{
  id: Scalars['ID']['input'];
}>;


export type QuestPassStatusQuery = { __typename?: 'Query', questPassStatus: { __typename?: 'QuestPassStatusDto', questId: string, canStart: boolean, status: QuestPassAvailabilityStatus, persistedOnComplete: boolean, existingResultId?: string | null } };

export type QuestPassMutationVariables = Exact<{
  input: PassQuestInput;
}>;


export type QuestPassMutation = { __typename?: 'Mutation', questPass: { __typename?: 'PassQuestPayload', persisted: boolean, questResultId?: string | null, score: number, total: number } };

export type QuestUpdateMutationVariables = Exact<{
  id: Scalars['ID']['input'];
  input: QuestUpdateInput;
}>;


export type QuestUpdateMutation = { __typename?: 'Mutation', questUpdate: { __typename?: 'Quest', id: string, title: string, description: string, createdAt: any, isDraft: boolean } };

export type QuestQueryVariables = Exact<{
  id: Scalars['ID']['input'];
}>;


export type QuestQuery = { __typename?: 'Query', quest: { __typename?: 'Quest', id: string, title: string, description: string, createdAt: any, isDraft: boolean, author: { __typename?: 'User', id: string, userName: string, email: string }, _count: { __typename?: 'QuestCount', questions: number } } };

export type QuestionAdminFieldsFragment = { __typename?: 'Question', id: string, questId: string, order: number, text: string } & { ' $fragmentName'?: 'QuestionAdminFieldsFragment' };

export type QuestionCreateMutationVariables = Exact<{
  input: QuestionCreateInput;
}>;


export type QuestionCreateMutation = { __typename?: 'Mutation', questionCreate: (
    { __typename?: 'Question' }
    & { ' $fragmentRefs'?: { 'QuestionAdminFieldsFragment': QuestionAdminFieldsFragment } }
  ) };

export type QuestionDeleteMutationVariables = Exact<{
  id: Scalars['ID']['input'];
}>;


export type QuestionDeleteMutation = { __typename?: 'Mutation', questionDelete: { __typename?: 'Question', id: string, questId: string } };

export type QuestionUpdateMutationVariables = Exact<{
  id: Scalars['ID']['input'];
  input: QuestionUpdateInput;
}>;


export type QuestionUpdateMutation = { __typename?: 'Mutation', questionUpdate: (
    { __typename?: 'Question' }
    & { ' $fragmentRefs'?: { 'QuestionAdminFieldsFragment': QuestionAdminFieldsFragment } }
  ) };

export type QuestionQueryVariables = Exact<{
  id: Scalars['ID']['input'];
}>;


export type QuestionQuery = { __typename?: 'Query', question?: (
    { __typename?: 'Question' }
    & { ' $fragmentRefs'?: { 'QuestionAdminFieldsFragment': QuestionAdminFieldsFragment } }
  ) | null };

export type QuestionsQueryVariables = Exact<{
  args?: InputMaybe<QuestionListArgs>;
}>;


export type QuestionsQuery = { __typename?: 'Query', questions: Array<(
    { __typename?: 'Question' }
    & { ' $fragmentRefs'?: { 'QuestionAdminFieldsFragment': QuestionAdminFieldsFragment } }
  )> };

export type QuestsQueryVariables = Exact<{
  args?: InputMaybe<QuestListArgs>;
}>;


export type QuestsQuery = { __typename?: 'Query', questsPage: { __typename?: 'QuestPage', totalCount: number, items: Array<{ __typename?: 'Quest', id: string, title: string, description: string, createdAt: any, isDraft: boolean, author: { __typename?: 'User', id: string, userName: string }, _count: { __typename?: 'QuestCount', questions: number } }> } };

export type AdminCreateUserMutationVariables = Exact<{
  input: AdminCreateUserInput;
}>;


export type AdminCreateUserMutation = { __typename?: 'Mutation', adminCreateUser: { __typename?: 'User', id: string, userName: string, email: string, role: Role } };

export type AdminResetPasswordMutationVariables = Exact<{
  input: AdminResetPasswordInput;
}>;


export type AdminResetPasswordMutation = { __typename?: 'Mutation', adminResetPassword: boolean };

export type AdminUpdateUserMutationVariables = Exact<{
  input: AdminUpdateUserInput;
}>;


export type AdminUpdateUserMutation = { __typename?: 'Mutation', adminUpdateUser: { __typename?: 'User', id: string, userName: string, email: string, role: Role } };

export type UserQueryVariables = Exact<{
  id: Scalars['ID']['input'];
}>;


export type UserQuery = { __typename?: 'Query', user: { __typename?: 'User', id: string, userName: string, email: string, role: Role, _count: { __typename?: 'UserCount', results: number, archivedResults: number, authoredQuests: number } } };

export type UsersQueryVariables = Exact<{
  args?: InputMaybe<UserListArgs>;
}>;


export type UsersQuery = { __typename?: 'Query', usersPage: { __typename?: 'UserPage', totalCount: number, items: Array<{ __typename?: 'User', id: string, userName: string, email: string, role: Role }> } };

export const QuestResultArchiveListItemFragmentDoc = {"kind":"Document","definitions":[{"kind":"FragmentDefinition","name":{"kind":"Name","value":"QuestResultArchiveListItem"},"typeCondition":{"kind":"NamedType","name":{"kind":"Name","value":"QuestResultArchive"}},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"score"}},{"kind":"Field","name":{"kind":"Name","value":"completedAt"}},{"kind":"Field","name":{"kind":"Name","value":"archivedAt"}},{"kind":"Field","name":{"kind":"Name","value":"reason"}},{"kind":"Field","name":{"kind":"Name","value":"user"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"userName"}}]}},{"kind":"Field","name":{"kind":"Name","value":"quest"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"title"}}]}},{"kind":"Field","name":{"kind":"Name","value":"archivedBy"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"userName"}}]}}]}}]} as unknown as DocumentNode<QuestResultArchiveListItemFragment, unknown>;
export const AnswerAdminFieldsFragmentDoc = {"kind":"Document","definitions":[{"kind":"FragmentDefinition","name":{"kind":"Name","value":"AnswerAdminFields"},"typeCondition":{"kind":"NamedType","name":{"kind":"Name","value":"Answer"}},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"questionId"}},{"kind":"Field","name":{"kind":"Name","value":"text"}},{"kind":"Field","name":{"kind":"Name","value":"isCorrect"}}]}}]} as unknown as DocumentNode<AnswerAdminFieldsFragment, unknown>;
export const QuestionAdminFieldsFragmentDoc = {"kind":"Document","definitions":[{"kind":"FragmentDefinition","name":{"kind":"Name","value":"QuestionAdminFields"},"typeCondition":{"kind":"NamedType","name":{"kind":"Name","value":"Question"}},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"questId"}},{"kind":"Field","name":{"kind":"Name","value":"order"}},{"kind":"Field","name":{"kind":"Name","value":"text"}}]}}]} as unknown as DocumentNode<QuestionAdminFieldsFragment, unknown>;
export const QuestResultArchivesDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"query","name":{"kind":"Name","value":"QuestResultArchives"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"args"}},"type":{"kind":"NamedType","name":{"kind":"Name","value":"QuestResultArchiveListArgs"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"questResultArchivesPage"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"args"},"value":{"kind":"Variable","name":{"kind":"Name","value":"args"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"items"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"FragmentSpread","name":{"kind":"Name","value":"QuestResultArchiveListItem"}}]}},{"kind":"Field","name":{"kind":"Name","value":"totalCount"}}]}}]}},{"kind":"FragmentDefinition","name":{"kind":"Name","value":"QuestResultArchiveListItem"},"typeCondition":{"kind":"NamedType","name":{"kind":"Name","value":"QuestResultArchive"}},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"score"}},{"kind":"Field","name":{"kind":"Name","value":"completedAt"}},{"kind":"Field","name":{"kind":"Name","value":"archivedAt"}},{"kind":"Field","name":{"kind":"Name","value":"reason"}},{"kind":"Field","name":{"kind":"Name","value":"user"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"userName"}}]}},{"kind":"Field","name":{"kind":"Name","value":"quest"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"title"}}]}},{"kind":"Field","name":{"kind":"Name","value":"archivedBy"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"userName"}}]}}]}}]} as unknown as DocumentNode<QuestResultArchivesQuery, QuestResultArchivesQueryVariables>;
export const ChangeMyPasswordDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"mutation","name":{"kind":"Name","value":"ChangeMyPassword"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"input"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"ChangeMyPasswordInput"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"changeMyPassword"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"input"},"value":{"kind":"Variable","name":{"kind":"Name","value":"input"}}}]}]}}]} as unknown as DocumentNode<ChangeMyPasswordMutation, ChangeMyPasswordMutationVariables>;
export const LoginDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"mutation","name":{"kind":"Name","value":"Login"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"input"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"LoginInput"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"login"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"input"},"value":{"kind":"Variable","name":{"kind":"Name","value":"input"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"accessToken"}}]}}]}}]} as unknown as DocumentNode<LoginMutation, LoginMutationVariables>;
export const MeDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"query","name":{"kind":"Name","value":"Me"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"me"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"email"}},{"kind":"Field","name":{"kind":"Name","value":"userName"}},{"kind":"Field","name":{"kind":"Name","value":"role"}}]}}]}}]} as unknown as DocumentNode<MeQuery, MeQueryVariables>;
export const MyQuestTotalResultsDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"query","name":{"kind":"Name","value":"MyQuestTotalResults"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"args"}},"type":{"kind":"NamedType","name":{"kind":"Name","value":"MyQuestTotalResultsArgs"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"myQuestTotalResults"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"args"},"value":{"kind":"Variable","name":{"kind":"Name","value":"args"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"completedAt"}},{"kind":"Field","name":{"kind":"Name","value":"score"}},{"kind":"Field","name":{"kind":"Name","value":"questId"}},{"kind":"Field","name":{"kind":"Name","value":"quest"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"title"}}]}}]}}]}}]} as unknown as DocumentNode<MyQuestTotalResultsQuery, MyQuestTotalResultsQueryVariables>;
export const AnswerCreateDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"mutation","name":{"kind":"Name","value":"AnswerCreate"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"input"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"AnswerCreateInput"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"answerCreate"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"input"},"value":{"kind":"Variable","name":{"kind":"Name","value":"input"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"FragmentSpread","name":{"kind":"Name","value":"AnswerAdminFields"}}]}}]}},{"kind":"FragmentDefinition","name":{"kind":"Name","value":"AnswerAdminFields"},"typeCondition":{"kind":"NamedType","name":{"kind":"Name","value":"Answer"}},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"questionId"}},{"kind":"Field","name":{"kind":"Name","value":"text"}},{"kind":"Field","name":{"kind":"Name","value":"isCorrect"}}]}}]} as unknown as DocumentNode<AnswerCreateMutation, AnswerCreateMutationVariables>;
export const AnswerDeleteDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"mutation","name":{"kind":"Name","value":"AnswerDelete"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"id"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"ID"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"answerDelete"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"id"},"value":{"kind":"Variable","name":{"kind":"Name","value":"id"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"questionId"}}]}}]}}]} as unknown as DocumentNode<AnswerDeleteMutation, AnswerDeleteMutationVariables>;
export const AnswerUpdateDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"mutation","name":{"kind":"Name","value":"AnswerUpdate"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"id"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"ID"}}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"input"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"AnswerUpdateInput"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"answerUpdate"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"id"},"value":{"kind":"Variable","name":{"kind":"Name","value":"id"}}},{"kind":"Argument","name":{"kind":"Name","value":"input"},"value":{"kind":"Variable","name":{"kind":"Name","value":"input"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"FragmentSpread","name":{"kind":"Name","value":"AnswerAdminFields"}}]}}]}},{"kind":"FragmentDefinition","name":{"kind":"Name","value":"AnswerAdminFields"},"typeCondition":{"kind":"NamedType","name":{"kind":"Name","value":"Answer"}},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"questionId"}},{"kind":"Field","name":{"kind":"Name","value":"text"}},{"kind":"Field","name":{"kind":"Name","value":"isCorrect"}}]}}]} as unknown as DocumentNode<AnswerUpdateMutation, AnswerUpdateMutationVariables>;
export const AnswerDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"query","name":{"kind":"Name","value":"Answer"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"id"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"ID"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"answer"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"id"},"value":{"kind":"Variable","name":{"kind":"Name","value":"id"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"FragmentSpread","name":{"kind":"Name","value":"AnswerAdminFields"}}]}}]}},{"kind":"FragmentDefinition","name":{"kind":"Name","value":"AnswerAdminFields"},"typeCondition":{"kind":"NamedType","name":{"kind":"Name","value":"Answer"}},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"questionId"}},{"kind":"Field","name":{"kind":"Name","value":"text"}},{"kind":"Field","name":{"kind":"Name","value":"isCorrect"}}]}}]} as unknown as DocumentNode<AnswerQuery, AnswerQueryVariables>;
export const AnswersDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"query","name":{"kind":"Name","value":"Answers"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"args"}},"type":{"kind":"NamedType","name":{"kind":"Name","value":"AnswerListArgs"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"answers"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"args"},"value":{"kind":"Variable","name":{"kind":"Name","value":"args"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"FragmentSpread","name":{"kind":"Name","value":"AnswerAdminFields"}}]}}]}},{"kind":"FragmentDefinition","name":{"kind":"Name","value":"AnswerAdminFields"},"typeCondition":{"kind":"NamedType","name":{"kind":"Name","value":"Answer"}},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"questionId"}},{"kind":"Field","name":{"kind":"Name","value":"text"}},{"kind":"Field","name":{"kind":"Name","value":"isCorrect"}}]}}]} as unknown as DocumentNode<AnswersQuery, AnswersQueryVariables>;
export const QuestCreateDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"mutation","name":{"kind":"Name","value":"QuestCreate"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"input"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"QuestCreateInput"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"questCreate"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"input"},"value":{"kind":"Variable","name":{"kind":"Name","value":"input"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"title"}},{"kind":"Field","name":{"kind":"Name","value":"description"}},{"kind":"Field","name":{"kind":"Name","value":"createdAt"}},{"kind":"Field","name":{"kind":"Name","value":"isDraft"}}]}}]}}]} as unknown as DocumentNode<QuestCreateMutation, QuestCreateMutationVariables>;
export const QuestDeleteDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"mutation","name":{"kind":"Name","value":"QuestDelete"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"id"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"ID"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"questDelete"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"id"},"value":{"kind":"Variable","name":{"kind":"Name","value":"id"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}}]}}]}}]} as unknown as DocumentNode<QuestDeleteMutation, QuestDeleteMutationVariables>;
export const QuestForPassDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"query","name":{"kind":"Name","value":"QuestForPass"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"id"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"ID"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"questForPass"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"id"},"value":{"kind":"Variable","name":{"kind":"Name","value":"id"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"title"}},{"kind":"Field","name":{"kind":"Name","value":"description"}},{"kind":"Field","name":{"kind":"Name","value":"questions"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"questId"}},{"kind":"Field","name":{"kind":"Name","value":"order"}},{"kind":"Field","name":{"kind":"Name","value":"text"}},{"kind":"Field","name":{"kind":"Name","value":"multiCorrect"}},{"kind":"Field","name":{"kind":"Name","value":"answers"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"questionId"}},{"kind":"Field","name":{"kind":"Name","value":"text"}}]}}]}}]}}]}}]} as unknown as DocumentNode<QuestForPassQuery, QuestForPassQueryVariables>;
export const QuestImportPreviewDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"mutation","name":{"kind":"Name","value":"QuestImportPreview"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"input"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"QuestImportInput"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"questImportPreview"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"input"},"value":{"kind":"Variable","name":{"kind":"Name","value":"input"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"valid"}},{"kind":"Field","name":{"kind":"Name","value":"questsCount"}},{"kind":"Field","name":{"kind":"Name","value":"questionsCount"}},{"kind":"Field","name":{"kind":"Name","value":"answersCount"}},{"kind":"Field","name":{"kind":"Name","value":"errors"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"code"}},{"kind":"Field","name":{"kind":"Name","value":"message"}},{"kind":"Field","name":{"kind":"Name","value":"path"}}]}},{"kind":"Field","name":{"kind":"Name","value":"warnings"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"code"}},{"kind":"Field","name":{"kind":"Name","value":"message"}},{"kind":"Field","name":{"kind":"Name","value":"path"}}]}},{"kind":"Field","name":{"kind":"Name","value":"preview"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"title"}},{"kind":"Field","name":{"kind":"Name","value":"description"}},{"kind":"Field","name":{"kind":"Name","value":"questionsCount"}},{"kind":"Field","name":{"kind":"Name","value":"answersCount"}},{"kind":"Field","name":{"kind":"Name","value":"correctAnswersCount"}},{"kind":"Field","name":{"kind":"Name","value":"questions"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"text"}},{"kind":"Field","name":{"kind":"Name","value":"answersCount"}},{"kind":"Field","name":{"kind":"Name","value":"correctAnswersCount"}}]}}]}}]}}]}}]} as unknown as DocumentNode<QuestImportPreviewMutation, QuestImportPreviewMutationVariables>;
export const QuestImportDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"mutation","name":{"kind":"Name","value":"QuestImport"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"input"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"QuestImportInput"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"questImport"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"input"},"value":{"kind":"Variable","name":{"kind":"Name","value":"input"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"importedCount"}},{"kind":"Field","name":{"kind":"Name","value":"quests"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"title"}},{"kind":"Field","name":{"kind":"Name","value":"description"}},{"kind":"Field","name":{"kind":"Name","value":"createdAt"}},{"kind":"Field","name":{"kind":"Name","value":"isDraft"}}]}}]}}]}}]} as unknown as DocumentNode<QuestImportMutation, QuestImportMutationVariables>;
export const QuestPassStatusDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"query","name":{"kind":"Name","value":"QuestPassStatus"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"id"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"ID"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"questPassStatus"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"id"},"value":{"kind":"Variable","name":{"kind":"Name","value":"id"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"questId"}},{"kind":"Field","name":{"kind":"Name","value":"canStart"}},{"kind":"Field","name":{"kind":"Name","value":"status"}},{"kind":"Field","name":{"kind":"Name","value":"persistedOnComplete"}},{"kind":"Field","name":{"kind":"Name","value":"existingResultId"}}]}}]}}]} as unknown as DocumentNode<QuestPassStatusQuery, QuestPassStatusQueryVariables>;
export const QuestPassDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"mutation","name":{"kind":"Name","value":"QuestPass"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"input"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"PassQuestInput"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"questPass"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"input"},"value":{"kind":"Variable","name":{"kind":"Name","value":"input"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"persisted"}},{"kind":"Field","name":{"kind":"Name","value":"questResultId"}},{"kind":"Field","name":{"kind":"Name","value":"score"}},{"kind":"Field","name":{"kind":"Name","value":"total"}}]}}]}}]} as unknown as DocumentNode<QuestPassMutation, QuestPassMutationVariables>;
export const QuestUpdateDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"mutation","name":{"kind":"Name","value":"QuestUpdate"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"id"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"ID"}}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"input"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"QuestUpdateInput"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"questUpdate"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"id"},"value":{"kind":"Variable","name":{"kind":"Name","value":"id"}}},{"kind":"Argument","name":{"kind":"Name","value":"input"},"value":{"kind":"Variable","name":{"kind":"Name","value":"input"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"title"}},{"kind":"Field","name":{"kind":"Name","value":"description"}},{"kind":"Field","name":{"kind":"Name","value":"createdAt"}},{"kind":"Field","name":{"kind":"Name","value":"isDraft"}}]}}]}}]} as unknown as DocumentNode<QuestUpdateMutation, QuestUpdateMutationVariables>;
export const QuestDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"query","name":{"kind":"Name","value":"Quest"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"id"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"ID"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"quest"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"id"},"value":{"kind":"Variable","name":{"kind":"Name","value":"id"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"title"}},{"kind":"Field","name":{"kind":"Name","value":"description"}},{"kind":"Field","name":{"kind":"Name","value":"createdAt"}},{"kind":"Field","name":{"kind":"Name","value":"isDraft"}},{"kind":"Field","name":{"kind":"Name","value":"author"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"userName"}},{"kind":"Field","name":{"kind":"Name","value":"email"}}]}},{"kind":"Field","name":{"kind":"Name","value":"_count"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"questions"}}]}}]}}]}}]} as unknown as DocumentNode<QuestQuery, QuestQueryVariables>;
export const QuestionCreateDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"mutation","name":{"kind":"Name","value":"QuestionCreate"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"input"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"QuestionCreateInput"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"questionCreate"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"input"},"value":{"kind":"Variable","name":{"kind":"Name","value":"input"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"FragmentSpread","name":{"kind":"Name","value":"QuestionAdminFields"}}]}}]}},{"kind":"FragmentDefinition","name":{"kind":"Name","value":"QuestionAdminFields"},"typeCondition":{"kind":"NamedType","name":{"kind":"Name","value":"Question"}},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"questId"}},{"kind":"Field","name":{"kind":"Name","value":"order"}},{"kind":"Field","name":{"kind":"Name","value":"text"}}]}}]} as unknown as DocumentNode<QuestionCreateMutation, QuestionCreateMutationVariables>;
export const QuestionDeleteDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"mutation","name":{"kind":"Name","value":"QuestionDelete"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"id"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"ID"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"questionDelete"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"id"},"value":{"kind":"Variable","name":{"kind":"Name","value":"id"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"questId"}}]}}]}}]} as unknown as DocumentNode<QuestionDeleteMutation, QuestionDeleteMutationVariables>;
export const QuestionUpdateDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"mutation","name":{"kind":"Name","value":"QuestionUpdate"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"id"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"ID"}}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"input"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"QuestionUpdateInput"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"questionUpdate"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"id"},"value":{"kind":"Variable","name":{"kind":"Name","value":"id"}}},{"kind":"Argument","name":{"kind":"Name","value":"input"},"value":{"kind":"Variable","name":{"kind":"Name","value":"input"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"FragmentSpread","name":{"kind":"Name","value":"QuestionAdminFields"}}]}}]}},{"kind":"FragmentDefinition","name":{"kind":"Name","value":"QuestionAdminFields"},"typeCondition":{"kind":"NamedType","name":{"kind":"Name","value":"Question"}},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"questId"}},{"kind":"Field","name":{"kind":"Name","value":"order"}},{"kind":"Field","name":{"kind":"Name","value":"text"}}]}}]} as unknown as DocumentNode<QuestionUpdateMutation, QuestionUpdateMutationVariables>;
export const QuestionDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"query","name":{"kind":"Name","value":"Question"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"id"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"ID"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"question"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"id"},"value":{"kind":"Variable","name":{"kind":"Name","value":"id"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"FragmentSpread","name":{"kind":"Name","value":"QuestionAdminFields"}}]}}]}},{"kind":"FragmentDefinition","name":{"kind":"Name","value":"QuestionAdminFields"},"typeCondition":{"kind":"NamedType","name":{"kind":"Name","value":"Question"}},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"questId"}},{"kind":"Field","name":{"kind":"Name","value":"order"}},{"kind":"Field","name":{"kind":"Name","value":"text"}}]}}]} as unknown as DocumentNode<QuestionQuery, QuestionQueryVariables>;
export const QuestionsDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"query","name":{"kind":"Name","value":"Questions"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"args"}},"type":{"kind":"NamedType","name":{"kind":"Name","value":"QuestionListArgs"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"questions"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"args"},"value":{"kind":"Variable","name":{"kind":"Name","value":"args"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"FragmentSpread","name":{"kind":"Name","value":"QuestionAdminFields"}}]}}]}},{"kind":"FragmentDefinition","name":{"kind":"Name","value":"QuestionAdminFields"},"typeCondition":{"kind":"NamedType","name":{"kind":"Name","value":"Question"}},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"questId"}},{"kind":"Field","name":{"kind":"Name","value":"order"}},{"kind":"Field","name":{"kind":"Name","value":"text"}}]}}]} as unknown as DocumentNode<QuestionsQuery, QuestionsQueryVariables>;
export const QuestsDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"query","name":{"kind":"Name","value":"Quests"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"args"}},"type":{"kind":"NamedType","name":{"kind":"Name","value":"QuestListArgs"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"questsPage"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"args"},"value":{"kind":"Variable","name":{"kind":"Name","value":"args"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"items"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"title"}},{"kind":"Field","name":{"kind":"Name","value":"description"}},{"kind":"Field","name":{"kind":"Name","value":"createdAt"}},{"kind":"Field","name":{"kind":"Name","value":"isDraft"}},{"kind":"Field","name":{"kind":"Name","value":"author"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"userName"}}]}},{"kind":"Field","name":{"kind":"Name","value":"_count"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"questions"}}]}}]}},{"kind":"Field","name":{"kind":"Name","value":"totalCount"}}]}}]}}]} as unknown as DocumentNode<QuestsQuery, QuestsQueryVariables>;
export const AdminCreateUserDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"mutation","name":{"kind":"Name","value":"AdminCreateUser"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"input"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"AdminCreateUserInput"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"adminCreateUser"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"input"},"value":{"kind":"Variable","name":{"kind":"Name","value":"input"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"userName"}},{"kind":"Field","name":{"kind":"Name","value":"email"}},{"kind":"Field","name":{"kind":"Name","value":"role"}}]}}]}}]} as unknown as DocumentNode<AdminCreateUserMutation, AdminCreateUserMutationVariables>;
export const AdminResetPasswordDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"mutation","name":{"kind":"Name","value":"AdminResetPassword"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"input"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"AdminResetPasswordInput"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"adminResetPassword"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"input"},"value":{"kind":"Variable","name":{"kind":"Name","value":"input"}}}]}]}}]} as unknown as DocumentNode<AdminResetPasswordMutation, AdminResetPasswordMutationVariables>;
export const AdminUpdateUserDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"mutation","name":{"kind":"Name","value":"AdminUpdateUser"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"input"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"AdminUpdateUserInput"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"adminUpdateUser"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"input"},"value":{"kind":"Variable","name":{"kind":"Name","value":"input"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"userName"}},{"kind":"Field","name":{"kind":"Name","value":"email"}},{"kind":"Field","name":{"kind":"Name","value":"role"}}]}}]}}]} as unknown as DocumentNode<AdminUpdateUserMutation, AdminUpdateUserMutationVariables>;
export const UserDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"query","name":{"kind":"Name","value":"User"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"id"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"ID"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"user"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"id"},"value":{"kind":"Variable","name":{"kind":"Name","value":"id"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"userName"}},{"kind":"Field","name":{"kind":"Name","value":"email"}},{"kind":"Field","name":{"kind":"Name","value":"role"}},{"kind":"Field","name":{"kind":"Name","value":"_count"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"results"}},{"kind":"Field","name":{"kind":"Name","value":"archivedResults"}},{"kind":"Field","name":{"kind":"Name","value":"authoredQuests"}}]}}]}}]}}]} as unknown as DocumentNode<UserQuery, UserQueryVariables>;
export const UsersDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"query","name":{"kind":"Name","value":"Users"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"args"}},"type":{"kind":"NamedType","name":{"kind":"Name","value":"UserListArgs"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"usersPage"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"args"},"value":{"kind":"Variable","name":{"kind":"Name","value":"args"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"items"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"userName"}},{"kind":"Field","name":{"kind":"Name","value":"email"}},{"kind":"Field","name":{"kind":"Name","value":"role"}}]}},{"kind":"Field","name":{"kind":"Name","value":"totalCount"}}]}}]}}]} as unknown as DocumentNode<UsersQuery, UsersQueryVariables>;