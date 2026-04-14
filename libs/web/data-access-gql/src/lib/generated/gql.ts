/* eslint-disable */
import * as types from './graphql';
import { TypedDocumentNode as DocumentNode } from '@graphql-typed-document-node/core';

/**
 * Map of all GraphQL operations in the project.
 *
 * This map has several performance disadvantages:
 * 1. It is not tree-shakeable, so it will include all operations in the project.
 * 2. It is not minifiable, so the string of a GraphQL query will be multiple times inside the bundle.
 * 3. It does not support dead code elimination, so it will add unused operations.
 *
 * Therefore it is highly recommended to use the babel or swc plugin for production.
 * Learn more about it here: https://the-guild.dev/graphql/codegen/plugins/presets/preset-client#reducing-bundle-size
 */
type Documents = {
    "fragment QuestResultArchiveListItem on QuestResultArchive {\n  id\n  score\n  completedAt\n  archivedAt\n  reason\n  user {\n    id\n    userName\n  }\n  quest {\n    id\n    title\n  }\n  archivedBy {\n    userName\n  }\n}\n\nquery QuestResultArchives($args: QuestResultArchiveListArgs) {\n  questResultArchivesPage(args: $args) {\n    items {\n      ...QuestResultArchiveListItem\n    }\n    totalCount\n  }\n}": typeof types.QuestResultArchiveListItemFragmentDoc,
    "mutation ChangeMyPassword($input: ChangeMyPasswordInput!) {\n  changeMyPassword(input: $input)\n}": typeof types.ChangeMyPasswordDocument,
    "mutation Login($input: LoginInput!) {\n  login(input: $input) {\n    accessToken\n  }\n}": typeof types.LoginDocument,
    "query Me {\n  me {\n    id\n    email\n    userName\n    role\n  }\n}": typeof types.MeDocument,
    "query MyQuestTotalResults($args: MyQuestTotalResultsArgs) {\n  myQuestTotalResults(args: $args) {\n    id\n    completedAt\n    score\n    questId\n    quest {\n      title\n    }\n  }\n}": typeof types.MyQuestTotalResultsDocument,
    "fragment AnswerAdminFields on Answer {\n  id\n  questionId\n  text\n  isCorrect\n}": typeof types.AnswerAdminFieldsFragmentDoc,
    "mutation AnswerCreate($input: AnswerCreateInput!) {\n  answerCreate(input: $input) {\n    ...AnswerAdminFields\n  }\n}": typeof types.AnswerCreateDocument,
    "mutation AnswerDelete($id: ID!) {\n  answerDelete(id: $id) {\n    id\n    questionId\n  }\n}": typeof types.AnswerDeleteDocument,
    "mutation AnswerUpdate($id: ID!, $input: AnswerUpdateInput!) {\n  answerUpdate(id: $id, input: $input) {\n    ...AnswerAdminFields\n  }\n}": typeof types.AnswerUpdateDocument,
    "query Answer($id: ID!) {\n  answer(id: $id) {\n    ...AnswerAdminFields\n  }\n}": typeof types.AnswerDocument,
    "query Answers($args: AnswerListArgs) {\n  answers(args: $args) {\n    ...AnswerAdminFields\n  }\n}": typeof types.AnswersDocument,
    "mutation QuestCreate($input: QuestCreateInput!) {\n  questCreate(input: $input) {\n    id\n    title\n    description\n    createdAt\n    isDraft\n  }\n}": typeof types.QuestCreateDocument,
    "mutation QuestDelete($id: ID!) {\n  questDelete(id: $id) {\n    id\n  }\n}": typeof types.QuestDeleteDocument,
    "query QuestForPass($id: ID!) {\n  questForPass(id: $id) {\n    id\n    title\n    description\n    questions {\n      id\n      questId\n      order\n      text\n      multiCorrect\n      answers {\n        id\n        questionId\n        text\n      }\n    }\n  }\n}": typeof types.QuestForPassDocument,
    "mutation QuestImportPreview($input: QuestImportInput!) {\n  questImportPreview(input: $input) {\n    valid\n    questsCount\n    questionsCount\n    answersCount\n    errors {\n      code\n      message\n      path\n    }\n    warnings {\n      code\n      message\n      path\n    }\n    preview {\n      title\n      description\n      questionsCount\n      answersCount\n      correctAnswersCount\n      questions {\n        text\n        answersCount\n        correctAnswersCount\n      }\n    }\n  }\n}": typeof types.QuestImportPreviewDocument,
    "mutation QuestImport($input: QuestImportInput!) {\n  questImport(input: $input) {\n    importedCount\n    quests {\n      id\n      title\n      description\n      createdAt\n      isDraft\n    }\n  }\n}": typeof types.QuestImportDocument,
    "query QuestPassStatus($id: ID!) {\n  questPassStatus(id: $id) {\n    questId\n    canStart\n    status\n    persistedOnComplete\n    existingResultId\n  }\n}": typeof types.QuestPassStatusDocument,
    "mutation QuestPass($input: PassQuestInput!) {\n  questPass(input: $input) {\n    persisted\n    questResultId\n    score\n    total\n  }\n}": typeof types.QuestPassDocument,
    "mutation QuestUpdate($id: ID!, $input: QuestUpdateInput!) {\n  questUpdate(id: $id, input: $input) {\n    id\n    title\n    description\n    createdAt\n    isDraft\n  }\n}": typeof types.QuestUpdateDocument,
    "query Quest($id: ID!) {\n  quest(id: $id) {\n    id\n    title\n    description\n    createdAt\n    isDraft\n    author {\n      id\n      userName\n      email\n    }\n    _count {\n      questions\n    }\n  }\n}": typeof types.QuestDocument,
    "fragment QuestionAdminFields on Question {\n  id\n  questId\n  order\n  text\n}": typeof types.QuestionAdminFieldsFragmentDoc,
    "mutation QuestionCreate($input: QuestionCreateInput!) {\n  questionCreate(input: $input) {\n    ...QuestionAdminFields\n  }\n}": typeof types.QuestionCreateDocument,
    "mutation QuestionDelete($id: ID!) {\n  questionDelete(id: $id) {\n    id\n    questId\n  }\n}": typeof types.QuestionDeleteDocument,
    "mutation QuestionUpdate($id: ID!, $input: QuestionUpdateInput!) {\n  questionUpdate(id: $id, input: $input) {\n    ...QuestionAdminFields\n  }\n}": typeof types.QuestionUpdateDocument,
    "query Question($id: ID!) {\n  question(id: $id) {\n    ...QuestionAdminFields\n  }\n}": typeof types.QuestionDocument,
    "query Questions($args: QuestionListArgs) {\n  questions(args: $args) {\n    ...QuestionAdminFields\n  }\n}": typeof types.QuestionsDocument,
    "query Quests($args: QuestListArgs) {\n  questsPage(args: $args) {\n    items {\n      id\n      title\n      description\n      createdAt\n      isDraft\n      author {\n        id\n        userName\n      }\n      _count {\n        questions\n      }\n    }\n    totalCount\n  }\n}": typeof types.QuestsDocument,
    "mutation AdminCreateUser($input: AdminCreateUserInput!) {\n  adminCreateUser(input: $input) {\n    id\n    userName\n    email\n    role\n  }\n}": typeof types.AdminCreateUserDocument,
    "mutation AdminResetPassword($input: AdminResetPasswordInput!) {\n  adminResetPassword(input: $input)\n}": typeof types.AdminResetPasswordDocument,
    "mutation AdminUpdateUser($input: AdminUpdateUserInput!) {\n  adminUpdateUser(input: $input) {\n    id\n    userName\n    email\n    role\n  }\n}": typeof types.AdminUpdateUserDocument,
    "query User($id: ID!) {\n  user(id: $id) {\n    id\n    userName\n    email\n    role\n    _count {\n      results\n      archivedResults\n      authoredQuests\n    }\n  }\n}": typeof types.UserDocument,
    "query Users($args: UserListArgs) {\n  usersPage(args: $args) {\n    items {\n      id\n      userName\n      email\n      role\n    }\n    totalCount\n  }\n}": typeof types.UsersDocument,
};
const documents: Documents = {
    "fragment QuestResultArchiveListItem on QuestResultArchive {\n  id\n  score\n  completedAt\n  archivedAt\n  reason\n  user {\n    id\n    userName\n  }\n  quest {\n    id\n    title\n  }\n  archivedBy {\n    userName\n  }\n}\n\nquery QuestResultArchives($args: QuestResultArchiveListArgs) {\n  questResultArchivesPage(args: $args) {\n    items {\n      ...QuestResultArchiveListItem\n    }\n    totalCount\n  }\n}": types.QuestResultArchiveListItemFragmentDoc,
    "mutation ChangeMyPassword($input: ChangeMyPasswordInput!) {\n  changeMyPassword(input: $input)\n}": types.ChangeMyPasswordDocument,
    "mutation Login($input: LoginInput!) {\n  login(input: $input) {\n    accessToken\n  }\n}": types.LoginDocument,
    "query Me {\n  me {\n    id\n    email\n    userName\n    role\n  }\n}": types.MeDocument,
    "query MyQuestTotalResults($args: MyQuestTotalResultsArgs) {\n  myQuestTotalResults(args: $args) {\n    id\n    completedAt\n    score\n    questId\n    quest {\n      title\n    }\n  }\n}": types.MyQuestTotalResultsDocument,
    "fragment AnswerAdminFields on Answer {\n  id\n  questionId\n  text\n  isCorrect\n}": types.AnswerAdminFieldsFragmentDoc,
    "mutation AnswerCreate($input: AnswerCreateInput!) {\n  answerCreate(input: $input) {\n    ...AnswerAdminFields\n  }\n}": types.AnswerCreateDocument,
    "mutation AnswerDelete($id: ID!) {\n  answerDelete(id: $id) {\n    id\n    questionId\n  }\n}": types.AnswerDeleteDocument,
    "mutation AnswerUpdate($id: ID!, $input: AnswerUpdateInput!) {\n  answerUpdate(id: $id, input: $input) {\n    ...AnswerAdminFields\n  }\n}": types.AnswerUpdateDocument,
    "query Answer($id: ID!) {\n  answer(id: $id) {\n    ...AnswerAdminFields\n  }\n}": types.AnswerDocument,
    "query Answers($args: AnswerListArgs) {\n  answers(args: $args) {\n    ...AnswerAdminFields\n  }\n}": types.AnswersDocument,
    "mutation QuestCreate($input: QuestCreateInput!) {\n  questCreate(input: $input) {\n    id\n    title\n    description\n    createdAt\n    isDraft\n  }\n}": types.QuestCreateDocument,
    "mutation QuestDelete($id: ID!) {\n  questDelete(id: $id) {\n    id\n  }\n}": types.QuestDeleteDocument,
    "query QuestForPass($id: ID!) {\n  questForPass(id: $id) {\n    id\n    title\n    description\n    questions {\n      id\n      questId\n      order\n      text\n      multiCorrect\n      answers {\n        id\n        questionId\n        text\n      }\n    }\n  }\n}": types.QuestForPassDocument,
    "mutation QuestImportPreview($input: QuestImportInput!) {\n  questImportPreview(input: $input) {\n    valid\n    questsCount\n    questionsCount\n    answersCount\n    errors {\n      code\n      message\n      path\n    }\n    warnings {\n      code\n      message\n      path\n    }\n    preview {\n      title\n      description\n      questionsCount\n      answersCount\n      correctAnswersCount\n      questions {\n        text\n        answersCount\n        correctAnswersCount\n      }\n    }\n  }\n}": types.QuestImportPreviewDocument,
    "mutation QuestImport($input: QuestImportInput!) {\n  questImport(input: $input) {\n    importedCount\n    quests {\n      id\n      title\n      description\n      createdAt\n      isDraft\n    }\n  }\n}": types.QuestImportDocument,
    "query QuestPassStatus($id: ID!) {\n  questPassStatus(id: $id) {\n    questId\n    canStart\n    status\n    persistedOnComplete\n    existingResultId\n  }\n}": types.QuestPassStatusDocument,
    "mutation QuestPass($input: PassQuestInput!) {\n  questPass(input: $input) {\n    persisted\n    questResultId\n    score\n    total\n  }\n}": types.QuestPassDocument,
    "mutation QuestUpdate($id: ID!, $input: QuestUpdateInput!) {\n  questUpdate(id: $id, input: $input) {\n    id\n    title\n    description\n    createdAt\n    isDraft\n  }\n}": types.QuestUpdateDocument,
    "query Quest($id: ID!) {\n  quest(id: $id) {\n    id\n    title\n    description\n    createdAt\n    isDraft\n    author {\n      id\n      userName\n      email\n    }\n    _count {\n      questions\n    }\n  }\n}": types.QuestDocument,
    "fragment QuestionAdminFields on Question {\n  id\n  questId\n  order\n  text\n}": types.QuestionAdminFieldsFragmentDoc,
    "mutation QuestionCreate($input: QuestionCreateInput!) {\n  questionCreate(input: $input) {\n    ...QuestionAdminFields\n  }\n}": types.QuestionCreateDocument,
    "mutation QuestionDelete($id: ID!) {\n  questionDelete(id: $id) {\n    id\n    questId\n  }\n}": types.QuestionDeleteDocument,
    "mutation QuestionUpdate($id: ID!, $input: QuestionUpdateInput!) {\n  questionUpdate(id: $id, input: $input) {\n    ...QuestionAdminFields\n  }\n}": types.QuestionUpdateDocument,
    "query Question($id: ID!) {\n  question(id: $id) {\n    ...QuestionAdminFields\n  }\n}": types.QuestionDocument,
    "query Questions($args: QuestionListArgs) {\n  questions(args: $args) {\n    ...QuestionAdminFields\n  }\n}": types.QuestionsDocument,
    "query Quests($args: QuestListArgs) {\n  questsPage(args: $args) {\n    items {\n      id\n      title\n      description\n      createdAt\n      isDraft\n      author {\n        id\n        userName\n      }\n      _count {\n        questions\n      }\n    }\n    totalCount\n  }\n}": types.QuestsDocument,
    "mutation AdminCreateUser($input: AdminCreateUserInput!) {\n  adminCreateUser(input: $input) {\n    id\n    userName\n    email\n    role\n  }\n}": types.AdminCreateUserDocument,
    "mutation AdminResetPassword($input: AdminResetPasswordInput!) {\n  adminResetPassword(input: $input)\n}": types.AdminResetPasswordDocument,
    "mutation AdminUpdateUser($input: AdminUpdateUserInput!) {\n  adminUpdateUser(input: $input) {\n    id\n    userName\n    email\n    role\n  }\n}": types.AdminUpdateUserDocument,
    "query User($id: ID!) {\n  user(id: $id) {\n    id\n    userName\n    email\n    role\n    _count {\n      results\n      archivedResults\n      authoredQuests\n    }\n  }\n}": types.UserDocument,
    "query Users($args: UserListArgs) {\n  usersPage(args: $args) {\n    items {\n      id\n      userName\n      email\n      role\n    }\n    totalCount\n  }\n}": types.UsersDocument,
};

/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 *
 *
 * @example
 * ```ts
 * const query = gql(`query GetUser($id: ID!) { user(id: $id) { name } }`);
 * ```
 *
 * The query argument is unknown!
 * Please regenerate the types.
 */
export function gql(source: string): unknown;

/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "fragment QuestResultArchiveListItem on QuestResultArchive {\n  id\n  score\n  completedAt\n  archivedAt\n  reason\n  user {\n    id\n    userName\n  }\n  quest {\n    id\n    title\n  }\n  archivedBy {\n    userName\n  }\n}\n\nquery QuestResultArchives($args: QuestResultArchiveListArgs) {\n  questResultArchivesPage(args: $args) {\n    items {\n      ...QuestResultArchiveListItem\n    }\n    totalCount\n  }\n}"): (typeof documents)["fragment QuestResultArchiveListItem on QuestResultArchive {\n  id\n  score\n  completedAt\n  archivedAt\n  reason\n  user {\n    id\n    userName\n  }\n  quest {\n    id\n    title\n  }\n  archivedBy {\n    userName\n  }\n}\n\nquery QuestResultArchives($args: QuestResultArchiveListArgs) {\n  questResultArchivesPage(args: $args) {\n    items {\n      ...QuestResultArchiveListItem\n    }\n    totalCount\n  }\n}"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "mutation ChangeMyPassword($input: ChangeMyPasswordInput!) {\n  changeMyPassword(input: $input)\n}"): (typeof documents)["mutation ChangeMyPassword($input: ChangeMyPasswordInput!) {\n  changeMyPassword(input: $input)\n}"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "mutation Login($input: LoginInput!) {\n  login(input: $input) {\n    accessToken\n  }\n}"): (typeof documents)["mutation Login($input: LoginInput!) {\n  login(input: $input) {\n    accessToken\n  }\n}"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "query Me {\n  me {\n    id\n    email\n    userName\n    role\n  }\n}"): (typeof documents)["query Me {\n  me {\n    id\n    email\n    userName\n    role\n  }\n}"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "query MyQuestTotalResults($args: MyQuestTotalResultsArgs) {\n  myQuestTotalResults(args: $args) {\n    id\n    completedAt\n    score\n    questId\n    quest {\n      title\n    }\n  }\n}"): (typeof documents)["query MyQuestTotalResults($args: MyQuestTotalResultsArgs) {\n  myQuestTotalResults(args: $args) {\n    id\n    completedAt\n    score\n    questId\n    quest {\n      title\n    }\n  }\n}"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "fragment AnswerAdminFields on Answer {\n  id\n  questionId\n  text\n  isCorrect\n}"): (typeof documents)["fragment AnswerAdminFields on Answer {\n  id\n  questionId\n  text\n  isCorrect\n}"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "mutation AnswerCreate($input: AnswerCreateInput!) {\n  answerCreate(input: $input) {\n    ...AnswerAdminFields\n  }\n}"): (typeof documents)["mutation AnswerCreate($input: AnswerCreateInput!) {\n  answerCreate(input: $input) {\n    ...AnswerAdminFields\n  }\n}"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "mutation AnswerDelete($id: ID!) {\n  answerDelete(id: $id) {\n    id\n    questionId\n  }\n}"): (typeof documents)["mutation AnswerDelete($id: ID!) {\n  answerDelete(id: $id) {\n    id\n    questionId\n  }\n}"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "mutation AnswerUpdate($id: ID!, $input: AnswerUpdateInput!) {\n  answerUpdate(id: $id, input: $input) {\n    ...AnswerAdminFields\n  }\n}"): (typeof documents)["mutation AnswerUpdate($id: ID!, $input: AnswerUpdateInput!) {\n  answerUpdate(id: $id, input: $input) {\n    ...AnswerAdminFields\n  }\n}"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "query Answer($id: ID!) {\n  answer(id: $id) {\n    ...AnswerAdminFields\n  }\n}"): (typeof documents)["query Answer($id: ID!) {\n  answer(id: $id) {\n    ...AnswerAdminFields\n  }\n}"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "query Answers($args: AnswerListArgs) {\n  answers(args: $args) {\n    ...AnswerAdminFields\n  }\n}"): (typeof documents)["query Answers($args: AnswerListArgs) {\n  answers(args: $args) {\n    ...AnswerAdminFields\n  }\n}"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "mutation QuestCreate($input: QuestCreateInput!) {\n  questCreate(input: $input) {\n    id\n    title\n    description\n    createdAt\n    isDraft\n  }\n}"): (typeof documents)["mutation QuestCreate($input: QuestCreateInput!) {\n  questCreate(input: $input) {\n    id\n    title\n    description\n    createdAt\n    isDraft\n  }\n}"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "mutation QuestDelete($id: ID!) {\n  questDelete(id: $id) {\n    id\n  }\n}"): (typeof documents)["mutation QuestDelete($id: ID!) {\n  questDelete(id: $id) {\n    id\n  }\n}"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "query QuestForPass($id: ID!) {\n  questForPass(id: $id) {\n    id\n    title\n    description\n    questions {\n      id\n      questId\n      order\n      text\n      multiCorrect\n      answers {\n        id\n        questionId\n        text\n      }\n    }\n  }\n}"): (typeof documents)["query QuestForPass($id: ID!) {\n  questForPass(id: $id) {\n    id\n    title\n    description\n    questions {\n      id\n      questId\n      order\n      text\n      multiCorrect\n      answers {\n        id\n        questionId\n        text\n      }\n    }\n  }\n}"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "mutation QuestImportPreview($input: QuestImportInput!) {\n  questImportPreview(input: $input) {\n    valid\n    questsCount\n    questionsCount\n    answersCount\n    errors {\n      code\n      message\n      path\n    }\n    warnings {\n      code\n      message\n      path\n    }\n    preview {\n      title\n      description\n      questionsCount\n      answersCount\n      correctAnswersCount\n      questions {\n        text\n        answersCount\n        correctAnswersCount\n      }\n    }\n  }\n}"): (typeof documents)["mutation QuestImportPreview($input: QuestImportInput!) {\n  questImportPreview(input: $input) {\n    valid\n    questsCount\n    questionsCount\n    answersCount\n    errors {\n      code\n      message\n      path\n    }\n    warnings {\n      code\n      message\n      path\n    }\n    preview {\n      title\n      description\n      questionsCount\n      answersCount\n      correctAnswersCount\n      questions {\n        text\n        answersCount\n        correctAnswersCount\n      }\n    }\n  }\n}"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "mutation QuestImport($input: QuestImportInput!) {\n  questImport(input: $input) {\n    importedCount\n    quests {\n      id\n      title\n      description\n      createdAt\n      isDraft\n    }\n  }\n}"): (typeof documents)["mutation QuestImport($input: QuestImportInput!) {\n  questImport(input: $input) {\n    importedCount\n    quests {\n      id\n      title\n      description\n      createdAt\n      isDraft\n    }\n  }\n}"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "query QuestPassStatus($id: ID!) {\n  questPassStatus(id: $id) {\n    questId\n    canStart\n    status\n    persistedOnComplete\n    existingResultId\n  }\n}"): (typeof documents)["query QuestPassStatus($id: ID!) {\n  questPassStatus(id: $id) {\n    questId\n    canStart\n    status\n    persistedOnComplete\n    existingResultId\n  }\n}"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "mutation QuestPass($input: PassQuestInput!) {\n  questPass(input: $input) {\n    persisted\n    questResultId\n    score\n    total\n  }\n}"): (typeof documents)["mutation QuestPass($input: PassQuestInput!) {\n  questPass(input: $input) {\n    persisted\n    questResultId\n    score\n    total\n  }\n}"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "mutation QuestUpdate($id: ID!, $input: QuestUpdateInput!) {\n  questUpdate(id: $id, input: $input) {\n    id\n    title\n    description\n    createdAt\n    isDraft\n  }\n}"): (typeof documents)["mutation QuestUpdate($id: ID!, $input: QuestUpdateInput!) {\n  questUpdate(id: $id, input: $input) {\n    id\n    title\n    description\n    createdAt\n    isDraft\n  }\n}"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "query Quest($id: ID!) {\n  quest(id: $id) {\n    id\n    title\n    description\n    createdAt\n    isDraft\n    author {\n      id\n      userName\n      email\n    }\n    _count {\n      questions\n    }\n  }\n}"): (typeof documents)["query Quest($id: ID!) {\n  quest(id: $id) {\n    id\n    title\n    description\n    createdAt\n    isDraft\n    author {\n      id\n      userName\n      email\n    }\n    _count {\n      questions\n    }\n  }\n}"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "fragment QuestionAdminFields on Question {\n  id\n  questId\n  order\n  text\n}"): (typeof documents)["fragment QuestionAdminFields on Question {\n  id\n  questId\n  order\n  text\n}"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "mutation QuestionCreate($input: QuestionCreateInput!) {\n  questionCreate(input: $input) {\n    ...QuestionAdminFields\n  }\n}"): (typeof documents)["mutation QuestionCreate($input: QuestionCreateInput!) {\n  questionCreate(input: $input) {\n    ...QuestionAdminFields\n  }\n}"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "mutation QuestionDelete($id: ID!) {\n  questionDelete(id: $id) {\n    id\n    questId\n  }\n}"): (typeof documents)["mutation QuestionDelete($id: ID!) {\n  questionDelete(id: $id) {\n    id\n    questId\n  }\n}"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "mutation QuestionUpdate($id: ID!, $input: QuestionUpdateInput!) {\n  questionUpdate(id: $id, input: $input) {\n    ...QuestionAdminFields\n  }\n}"): (typeof documents)["mutation QuestionUpdate($id: ID!, $input: QuestionUpdateInput!) {\n  questionUpdate(id: $id, input: $input) {\n    ...QuestionAdminFields\n  }\n}"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "query Question($id: ID!) {\n  question(id: $id) {\n    ...QuestionAdminFields\n  }\n}"): (typeof documents)["query Question($id: ID!) {\n  question(id: $id) {\n    ...QuestionAdminFields\n  }\n}"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "query Questions($args: QuestionListArgs) {\n  questions(args: $args) {\n    ...QuestionAdminFields\n  }\n}"): (typeof documents)["query Questions($args: QuestionListArgs) {\n  questions(args: $args) {\n    ...QuestionAdminFields\n  }\n}"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "query Quests($args: QuestListArgs) {\n  questsPage(args: $args) {\n    items {\n      id\n      title\n      description\n      createdAt\n      isDraft\n      author {\n        id\n        userName\n      }\n      _count {\n        questions\n      }\n    }\n    totalCount\n  }\n}"): (typeof documents)["query Quests($args: QuestListArgs) {\n  questsPage(args: $args) {\n    items {\n      id\n      title\n      description\n      createdAt\n      isDraft\n      author {\n        id\n        userName\n      }\n      _count {\n        questions\n      }\n    }\n    totalCount\n  }\n}"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "mutation AdminCreateUser($input: AdminCreateUserInput!) {\n  adminCreateUser(input: $input) {\n    id\n    userName\n    email\n    role\n  }\n}"): (typeof documents)["mutation AdminCreateUser($input: AdminCreateUserInput!) {\n  adminCreateUser(input: $input) {\n    id\n    userName\n    email\n    role\n  }\n}"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "mutation AdminResetPassword($input: AdminResetPasswordInput!) {\n  adminResetPassword(input: $input)\n}"): (typeof documents)["mutation AdminResetPassword($input: AdminResetPasswordInput!) {\n  adminResetPassword(input: $input)\n}"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "mutation AdminUpdateUser($input: AdminUpdateUserInput!) {\n  adminUpdateUser(input: $input) {\n    id\n    userName\n    email\n    role\n  }\n}"): (typeof documents)["mutation AdminUpdateUser($input: AdminUpdateUserInput!) {\n  adminUpdateUser(input: $input) {\n    id\n    userName\n    email\n    role\n  }\n}"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "query User($id: ID!) {\n  user(id: $id) {\n    id\n    userName\n    email\n    role\n    _count {\n      results\n      archivedResults\n      authoredQuests\n    }\n  }\n}"): (typeof documents)["query User($id: ID!) {\n  user(id: $id) {\n    id\n    userName\n    email\n    role\n    _count {\n      results\n      archivedResults\n      authoredQuests\n    }\n  }\n}"];
/**
 * The gql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function gql(source: "query Users($args: UserListArgs) {\n  usersPage(args: $args) {\n    items {\n      id\n      userName\n      email\n      role\n    }\n    totalCount\n  }\n}"): (typeof documents)["query Users($args: UserListArgs) {\n  usersPage(args: $args) {\n    items {\n      id\n      userName\n      email\n      role\n    }\n    totalCount\n  }\n}"];

export function gql(source: string) {
  return (documents as any)[source] ?? {};
}

export type DocumentType<TDocumentNode extends DocumentNode<any, any>> = TDocumentNode extends DocumentNode<  infer TType,  any>  ? TType  : never;