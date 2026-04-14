import axios from 'axios';

type Role = 'USER' | 'ADMIN';

interface GraphQlError {
  message: string;
  extensions?: {
    code?: string;
  };
}

interface GraphQlResponseBody<T> {
  data?: T;
  errors?: GraphQlError[];
}

interface LoginMutationData {
  login: {
    accessToken: string;
  } | null;
}

interface MeQueryData {
  me: {
    id: string;
    email: string;
    userName: string;
    role: Role;
  } | null;
}

interface QuestResultsPageQueryData {
  questResultsPage: {
    totalCount: number;
    items: Array<{
      id: string;
      score: number;
      user: {
        id: string;
        email: string;
        userName: string;
        role: Role;
      };
      quest: {
        id: string;
        title: string;
      };
    }>;
  } | null;
}

interface QuestPassStatusQueryData {
  questPassStatus: {
    questId: string;
    canStart: boolean;
    status: 'AVAILABLE' | 'ALREADY_COMPLETED' | 'DRAFT_ADMIN_PREVIEW';
    persistedOnComplete: boolean;
    existingResultId: string | null;
  } | null;
}

interface QuestForPassQueryData {
  questForPass: {
    id: string;
    title: string;
    description: string;
    questions: Array<{
      id: string;
      order: number;
      text: string;
      multiCorrect: boolean;
      answers: Array<{
        id: string;
        questionId: string;
        text: string;
      }>;
    }>;
  } | null;
}

interface QuestPassMutationData {
  questPass: {
    persisted: boolean;
    questResultId: string | null;
    score: number;
    total: number;
  } | null;
}

interface QuestMutationData {
  questCreate?: {
    id: string;
    title: string;
    description: string;
    isDraft: boolean;
    authorId: string;
  } | null;
  questUpdate?: {
    id: string;
    title: string;
    description: string;
    isDraft: boolean;
    authorId: string;
  } | null;
}

interface QuestQueryData {
  quest: {
    id: string;
    title: string;
    description: string;
    isDraft: boolean;
    authorId: string;
  } | null;
}

interface QuestResultArchivesPageQueryData {
  questResultArchivesPage: {
    totalCount: number;
    items: Array<{
      id: string;
      score: number;
      reason: string | null;
      userId: string;
      archivedById: string | null;
      user: {
        id: string;
        userName: string;
      };
      quest: {
        id: string;
        title: string;
      };
      archivedBy: {
        id: string;
        userName: string;
      } | null;
    }>;
  } | null;
}

interface MyQuestResultArchivesQueryData {
  myQuestResultArchives: Array<{
    id: string;
    score: number;
    reason: string | null;
    userId: string;
    archivedById: string | null;
    questId: string;
    quest: {
      id: string;
      title: string;
    };
    archivedBy: {
      id: string;
      userName: string;
    } | null;
  }>;
}

interface QuestResultArchiveMutationData {
  questResultArchiveCreate: {
    id: string;
    score: number;
    reason: string | null;
    userId: string;
    archivedById: string | null;
    questId: string;
  } | null;
}

interface QuestImportPreviewData {
  questImportPreview: {
    valid: boolean;
    questsCount: number;
    questionsCount: number;
    answersCount: number;
    errors: Array<{
      code: string;
      message: string;
      path: string;
    }>;
    warnings: Array<{
      code: string;
      message: string;
      path: string;
    }>;
    preview: Array<{
      title: string;
      description: string;
      questionsCount: number;
      answersCount: number;
      correctAnswersCount: number;
      questions: Array<{
        text: string;
        answersCount: number;
        correctAnswersCount: number;
      }>;
    }>;
  } | null;
}

interface QuestImportMutationData {
  questImport: {
    importedCount: number;
    quests: Array<{
      id: string;
      title: string;
      description: string;
      isDraft: boolean;
      authorId: string;
    }>;
  } | null;
}

const ADMIN_CREDENTIALS = {
  email: 'admin@quest.app',
  password: 'admin123',
} as const;

const USER_CREDENTIALS = {
  email: 'user@quest.app',
  password: 'user123',
} as const;

const loginTokenCache = new Map<string, string>();

const LOGIN_MUTATION = `
  mutation Login($input: LoginInput!) {
    login(input: $input) {
      accessToken
    }
  }
`;

const ME_QUERY = `
  query Me {
    me {
      id
      email
      userName
      role
    }
  }
`;

const QUEST_RESULTS_PAGE_QUERY = `
  query QuestResultsPage($args: QuestResultListArgs) {
    questResultsPage(args: $args) {
      totalCount
      items {
        id
        score
        user {
          id
          email
          userName
          role
        }
        quest {
          id
          title
        }
      }
    }
  }
`;

const QUEST_PASS_STATUS_QUERY = `
  query QuestPassStatus($id: ID!) {
    questPassStatus(id: $id) {
      questId
      canStart
      status
      persistedOnComplete
      existingResultId
    }
  }
`;

const QUEST_FOR_PASS_QUERY = `
  query QuestForPass($id: ID!) {
    questForPass(id: $id) {
      id
      title
      description
      questions {
        id
        order
        text
        multiCorrect
        answers {
          id
          questionId
          text
        }
      }
    }
  }
`;

const QUEST_PASS_MUTATION = `
  mutation QuestPass($input: PassQuestInput!) {
    questPass(input: $input) {
      persisted
      questResultId
      score
      total
    }
  }
`;

const QUEST_CREATE_MUTATION = `
  mutation QuestCreate($input: QuestCreateInput!) {
    questCreate(input: $input) {
      id
      title
      description
      isDraft
      authorId
    }
  }
`;

const QUEST_UPDATE_MUTATION = `
  mutation QuestUpdate($id: ID!, $input: QuestUpdateInput!) {
    questUpdate(id: $id, input: $input) {
      id
      title
      description
      isDraft
      authorId
    }
  }
`;

const QUEST_QUERY = `
  query Quest($id: ID!) {
    quest(id: $id) {
      id
      title
      description
      isDraft
      authorId
    }
  }
`;

const QUEST_RESULT_ARCHIVE_CREATE_MUTATION = `
  mutation QuestResultArchiveCreate($input: QuestResultArchiveCreateInput!) {
    questResultArchiveCreate(input: $input) {
      id
      score
      reason
      userId
      archivedById
      questId
    }
  }
`;

const QUEST_RESULT_ARCHIVES_PAGE_QUERY = `
  query QuestResultArchivesPage($args: QuestResultArchiveListArgs) {
    questResultArchivesPage(args: $args) {
      totalCount
      items {
        id
        score
        reason
        userId
        archivedById
        user {
          id
          userName
        }
        quest {
          id
          title
        }
        archivedBy {
          id
          userName
        }
      }
    }
  }
`;

const MY_QUEST_RESULT_ARCHIVES_QUERY = `
  query MyQuestResultArchives($args: MyQuestResultArchivesArgs) {
    myQuestResultArchives(args: $args) {
      id
      score
      reason
      userId
      archivedById
      questId
      quest {
        id
        title
      }
      archivedBy {
        id
        userName
      }
    }
  }
`;

const QUEST_IMPORT_PREVIEW_MUTATION = `
  mutation QuestImportPreview($input: QuestImportInput!) {
    questImportPreview(input: $input) {
      valid
      questsCount
      questionsCount
      answersCount
      errors {
        code
        message
        path
      }
      warnings {
        code
        message
        path
      }
      preview {
        title
        description
        questionsCount
        answersCount
        correctAnswersCount
        questions {
          text
          answersCount
          correctAnswersCount
        }
      }
    }
  }
`;

const QUEST_IMPORT_MUTATION = `
  mutation QuestImport($input: QuestImportInput!) {
    questImport(input: $input) {
      importedCount
      quests {
        id
        title
        description
        isDraft
        authorId
      }
    }
  }
`;

async function graphQlRequest<TData>(
  query: string,
  variables?: Record<string, unknown>,
  token?: string,
) {
  return axios.post<GraphQlResponseBody<TData>>(
    '/api/graphql',
    {
      query,
      variables,
    },
    {
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      validateStatus: () => true,
    },
  );
}

async function login(email: string, password: string): Promise<string> {
  const cacheKey = `${email}:${password}`;
  const cachedToken = loginTokenCache.get(cacheKey);

  if (cachedToken) {
    return cachedToken;
  }

  const response = await graphQlRequest<LoginMutationData>(LOGIN_MUTATION, {
    input: { email, password },
  });

  expect(response.status).toBe(200);
  expect(response.data.errors).toBeUndefined();
  expect(response.data.data?.login?.accessToken).toEqual(expect.any(String));

  const accessToken = response.data.data?.login?.accessToken;

  if (!accessToken) {
    throw new Error('Login token was not returned.');
  }

  loginTokenCache.set(cacheKey, accessToken);

  return accessToken;
}

async function createPublishedQuestForUserPlay(
  adminToken: string,
): Promise<{
  id: string;
  title: string;
}> {
  const adminId = (await getCurrentUser(adminToken)).id;
  const title = createUniqueQuestTitle('API e2e playable quest');
  const importContent = createQuestImportContent(title);

  const importResponse = await graphQlRequest<QuestImportMutationData>(
    QUEST_IMPORT_MUTATION,
    {
      input: {
        content: importContent,
      },
    },
    adminToken,
  );

  expect(importResponse.status).toBe(200);
  expect(importResponse.data.errors).toBeUndefined();

  const importedQuest = importResponse.data.data?.questImport?.quests[0];
  if (!importedQuest) {
    throw new Error('Playable quest import did not return a quest payload.');
  }

  const publishResponse = await graphQlRequest<QuestMutationData>(
    QUEST_UPDATE_MUTATION,
    {
      id: importedQuest.id,
      input: {
        title,
        description: 'Imported description',
        isDraft: false,
      },
    },
    adminToken,
  );

  expect(publishResponse.status).toBe(200);
  expect(publishResponse.data.errors).toBeUndefined();
  expect(publishResponse.data.data?.questUpdate).toEqual({
    id: importedQuest.id,
    title,
    description: 'Imported description',
    isDraft: false,
    authorId: adminId,
  });

  return {
    id: importedQuest.id,
    title,
  };
}

function createUniqueQuestTitle(prefix: string): string {
  return `${prefix} ${Date.now()}-${Math.round(Math.random() * 100000)}`;
}

function createQuestImportContent(title: string): string {
  return JSON.stringify({
    version: 1,
    quests: [
      {
        title: `  ${title}  `,
        description: '  Imported description  ',
        questions: [
          {
            text: '  Imported question  ',
            answers: [
              { text: '  Correct answer  ', isCorrect: true },
              { text: '  Wrong answer  ', isCorrect: false },
            ],
          },
        ],
      },
    ],
  });
}

async function getCurrentUser(token: string) {
  const response = await graphQlRequest<MeQueryData>(ME_QUERY, undefined, token);

  expect(response.status).toBe(200);
  expect(response.data.errors).toBeUndefined();

  const me = response.data.data?.me;

  if (!me) {
    throw new Error('Current user profile was not returned.');
  }

  return me;
}

describe('API e2e — wave A1', () => {
  it('logs in with seeded credentials and returns a JWT token', async () => {
    const response = await graphQlRequest<LoginMutationData>(LOGIN_MUTATION, {
      input: ADMIN_CREDENTIALS,
    });

    expect(response.status).toBe(200);
    expect(response.data.errors).toBeUndefined();
    expect(response.data.data?.login).toEqual({
      accessToken: expect.any(String),
    });
  });

  it('rejects login with invalid credentials', async () => {
    const response = await graphQlRequest<LoginMutationData>(LOGIN_MUTATION, {
      input: {
        email: USER_CREDENTIALS.email,
        password: 'wrong-password',
      },
    });

    expect(response.status).toBe(200);
    expect(response.data.data).toBeNull();
    expect(response.data.errors?.[0]?.message).toContain('Invalid credentials');
  });

  it('returns current user profile for authenticated me query', async () => {
    const token = await login(
      USER_CREDENTIALS.email,
      USER_CREDENTIALS.password,
    );

    const response = await graphQlRequest<MeQueryData>(ME_QUERY, undefined, token);

    expect(response.status).toBe(200);
    expect(response.data.errors).toBeUndefined();
    expect(response.data.data?.me).toEqual({
      id: expect.any(String),
      email: USER_CREDENTIALS.email,
      userName: 'user',
      role: 'USER',
    });
  });

  it('rejects unauthenticated access to me', async () => {
    const response = await graphQlRequest<MeQueryData>(ME_QUERY);

    expect(response.status).toBe(200);
    expect(response.data.data).toBeNull();
    expect(response.data.errors?.[0]?.message).toContain('Unauthorized');
  });

  it('keeps USER result reads scoped to the current user even when admin-only filters are passed', async () => {
    const [adminToken, userToken] = await Promise.all([
      login(ADMIN_CREDENTIALS.email, ADMIN_CREDENTIALS.password),
      login(USER_CREDENTIALS.email, USER_CREDENTIALS.password),
    ]);

    const [adminMeResponse, userMeResponse] = await Promise.all([
      graphQlRequest<MeQueryData>(ME_QUERY, undefined, adminToken),
      graphQlRequest<MeQueryData>(ME_QUERY, undefined, userToken),
    ]);

    const adminId = adminMeResponse.data.data?.me?.id;
    const userId = userMeResponse.data.data?.me?.id;

    expect(adminId).toEqual(expect.any(String));
    expect(userId).toEqual(expect.any(String));
    expect(adminId).not.toBe(userId);

    const response = await graphQlRequest<QuestResultsPageQueryData>(
      QUEST_RESULTS_PAGE_QUERY,
      {
        args: {
          take: 20,
          filter: {
            userId: adminId,
          },
        },
      },
      userToken,
    );

    expect(response.status).toBe(200);
    expect(response.data.errors).toBeUndefined();
    expect(response.data.data?.questResultsPage).toBeTruthy();

    const page = response.data.data?.questResultsPage;

    if (!page || !userId) {
      throw new Error('Seeded user results were not returned.');
    }

    expect(page.totalCount).toBeGreaterThan(0);
    expect(page.items.length).toBeGreaterThan(0);
    expect(page.items.every((item) => item.user.id === userId)).toBe(true);
  });

  it('allows ADMIN to read the same results area globally and see multiple users', async () => {
    const adminToken = await login(
      ADMIN_CREDENTIALS.email,
      ADMIN_CREDENTIALS.password,
    );

    const adminMeResponse = await graphQlRequest<MeQueryData>(
      ME_QUERY,
      undefined,
      adminToken,
    );
    const adminId = adminMeResponse.data.data?.me?.id;

    expect(adminId).toEqual(expect.any(String));

    const response = await graphQlRequest<QuestResultsPageQueryData>(
      QUEST_RESULTS_PAGE_QUERY,
      {
        args: {
          take: 20,
        },
      },
      adminToken,
    );

    expect(response.status).toBe(200);
    expect(response.data.errors).toBeUndefined();
    expect(response.data.data?.questResultsPage).toBeTruthy();

    const page = response.data.data?.questResultsPage;

    if (!page || !adminId) {
      throw new Error('Admin result page was not returned.');
    }

    expect(page.totalCount).toBeGreaterThan(0);

    const visibleUserIds = new Set(page.items.map((item) => item.user.id));

    expect(visibleUserIds.size).toBeGreaterThan(1);
    expect(visibleUserIds.has(adminId)).toBe(true);
  });
});

describe('API e2e — wave A2', () => {
  it('completes the quest pass flow for an available published quest and blocks the second pass', async () => {
    const [adminToken, userToken] = await Promise.all([
      login(ADMIN_CREDENTIALS.email, ADMIN_CREDENTIALS.password),
      login(USER_CREDENTIALS.email, USER_CREDENTIALS.password),
    ]);
    const quest = await createPublishedQuestForUserPlay(adminToken);
    const questId = quest.id;

    const initialStatusResponse = await graphQlRequest<QuestPassStatusQueryData>(
      QUEST_PASS_STATUS_QUERY,
      { id: questId },
      userToken,
    );

    expect(initialStatusResponse.status).toBe(200);
    expect(initialStatusResponse.data.errors).toBeUndefined();
    expect(initialStatusResponse.data.data?.questPassStatus).toEqual({
      questId,
      canStart: true,
      status: 'AVAILABLE',
      persistedOnComplete: true,
      existingResultId: null,
    });

    const questForPassResponse = await graphQlRequest<QuestForPassQueryData>(
      QUEST_FOR_PASS_QUERY,
      { id: questId },
      userToken,
    );

    expect(questForPassResponse.status).toBe(200);
    expect(questForPassResponse.data.errors).toBeUndefined();
    expect(questForPassResponse.data.data?.questForPass?.title).toBe(quest.title);

    const questForPass = questForPassResponse.data.data?.questForPass;

    if (!questForPass) {
      throw new Error('Quest pass payload was not returned.');
    }

    expect(questForPass.questions.length).toBeGreaterThan(0);
    expect(questForPass.questions[0]?.answers.length).toBeGreaterThan(0);

    const firstQuestion = questForPass.questions[0];

    if (!firstQuestion) {
      throw new Error('Seeded quest did not return any questions.');
    }

    const firstAnswer = firstQuestion.answers[0];

    if (!firstAnswer) {
      throw new Error('Seeded quest question did not return any answers.');
    }

    const passResponse = await graphQlRequest<QuestPassMutationData>(
      QUEST_PASS_MUTATION,
      {
        input: {
          questId,
          answers: [],
        },
      },
      userToken,
    );

    expect(passResponse.status).toBe(200);
    expect(passResponse.data.errors).toBeUndefined();
    expect(passResponse.data.data?.questPass).toEqual({
      persisted: true,
      questResultId: expect.any(String),
      score: 0,
      total: questForPass.questions.length,
    });

    const questResultId = passResponse.data.data?.questPass?.questResultId;

    if (!questResultId) {
      throw new Error('Quest result id was not returned after pass.');
    }

    const completedStatusResponse = await graphQlRequest<QuestPassStatusQueryData>(
      QUEST_PASS_STATUS_QUERY,
      { id: questId },
      userToken,
    );

    expect(completedStatusResponse.status).toBe(200);
    expect(completedStatusResponse.data.errors).toBeUndefined();
    expect(completedStatusResponse.data.data?.questPassStatus).toEqual({
      questId,
      canStart: false,
      status: 'ALREADY_COMPLETED',
      persistedOnComplete: true,
      existingResultId: questResultId,
    });

    const repeatedPassResponse = await graphQlRequest<QuestPassMutationData>(
      QUEST_PASS_MUTATION,
      {
        input: {
          questId,
          answers: [
            {
              questionId: firstQuestion.id,
              answerId: firstAnswer.id,
            },
          ],
        },
      },
      userToken,
    );

    expect(repeatedPassResponse.status).toBe(200);
    expect(repeatedPassResponse.data.data).toBeNull();
    expect(repeatedPassResponse.data.errors?.[0]?.message).toContain(
      'Quest already completed',
    );
  });

  it('allows ADMIN to create a draft quest, update it, and publish it for USER reads', async () => {
    const [adminToken, userToken] = await Promise.all([
      login(ADMIN_CREDENTIALS.email, ADMIN_CREDENTIALS.password),
      login(USER_CREDENTIALS.email, USER_CREDENTIALS.password),
    ]);

    const adminId = (await getCurrentUser(adminToken)).id;

    const createdTitle = createUniqueQuestTitle('API e2e admin quest');
    const updatedTitle = createUniqueQuestTitle('API e2e published quest');

    const createResponse = await graphQlRequest<QuestMutationData>(
      QUEST_CREATE_MUTATION,
      {
        input: {
          title: `  ${createdTitle}  `,
          description: 'Initial draft description',
        },
      },
      adminToken,
    );

    expect(createResponse.status).toBe(200);
    expect(createResponse.data.errors).toBeUndefined();

    const createdQuest = createResponse.data.data?.questCreate;

    expect(createdQuest).toEqual({
      id: expect.any(String),
      title: createdTitle,
      description: 'Initial draft description',
      isDraft: true,
      authorId: adminId,
    });

    if (!createdQuest) {
      throw new Error('Created quest payload was not returned.');
    }

    const hiddenFromUserResponse = await graphQlRequest<QuestQueryData>(
      QUEST_QUERY,
      { id: createdQuest.id },
      userToken,
    );

    expect(hiddenFromUserResponse.status).toBe(200);
    expect(hiddenFromUserResponse.data.data).toBeNull();
    expect(hiddenFromUserResponse.data.errors?.[0]?.message).toContain(
      'Quest not found',
    );

    const updateResponse = await graphQlRequest<QuestMutationData>(
      QUEST_UPDATE_MUTATION,
      {
        id: createdQuest.id,
        input: {
          title: `  ${updatedTitle}  `,
          description: 'Published description',
          isDraft: false,
        },
      },
      adminToken,
    );

    expect(updateResponse.status).toBe(200);
    expect(updateResponse.data.errors).toBeUndefined();
    expect(updateResponse.data.data?.questUpdate).toEqual({
      id: createdQuest.id,
      title: updatedTitle,
      description: 'Published description',
      isDraft: false,
      authorId: adminId,
    });

    const visibleToUserResponse = await graphQlRequest<QuestQueryData>(
      QUEST_QUERY,
      { id: createdQuest.id },
      userToken,
    );

    expect(visibleToUserResponse.status).toBe(200);
    expect(visibleToUserResponse.data.errors).toBeUndefined();
    expect(visibleToUserResponse.data.data?.quest).toEqual({
      id: createdQuest.id,
      title: updatedTitle,
      description: 'Published description',
      isDraft: false,
      authorId: adminId,
    });
  });

  it('allows ADMIN to archive a result and exposes it through archive reads for both ADMIN and the owning USER', async () => {
    const [adminToken, userToken] = await Promise.all([
      login(ADMIN_CREDENTIALS.email, ADMIN_CREDENTIALS.password),
      login(USER_CREDENTIALS.email, USER_CREDENTIALS.password),
    ]);

    const [admin, user] = await Promise.all([
      getCurrentUser(adminToken),
      getCurrentUser(userToken),
    ]);

    const quest = await createPublishedQuestForUserPlay(adminToken);
    const archiveReason = `api-e2e archive ${Date.now()}`;

    const passResponse = await graphQlRequest<QuestPassMutationData>(
      QUEST_PASS_MUTATION,
      {
        input: {
          questId: quest.id,
          answers: [],
        },
      },
      userToken,
    );

    expect(passResponse.status).toBe(200);
    expect(passResponse.data.errors).toBeUndefined();

    const questResultId = passResponse.data.data?.questPass?.questResultId;
    const score = passResponse.data.data?.questPass?.score;

    if (!questResultId || typeof score !== 'number') {
      throw new Error('Quest result was not created before archiving.');
    }

    const archiveCreateResponse =
      await graphQlRequest<QuestResultArchiveMutationData>(
        QUEST_RESULT_ARCHIVE_CREATE_MUTATION,
        {
          input: {
            questResultId,
            reason: archiveReason,
          },
        },
        adminToken,
      );

    expect(archiveCreateResponse.status).toBe(200);
    expect(archiveCreateResponse.data.errors).toBeUndefined();
    expect(archiveCreateResponse.data.data?.questResultArchiveCreate).toEqual({
      id: expect.any(String),
      score,
      reason: archiveReason,
      userId: user.id,
      archivedById: admin.id,
      questId: quest.id,
    });

    const archiveId = archiveCreateResponse.data.data?.questResultArchiveCreate?.id;

    if (!archiveId) {
      throw new Error('Archive id was not returned after archiving.');
    }

    const activeResultsResponse = await graphQlRequest<QuestResultsPageQueryData>(
      QUEST_RESULTS_PAGE_QUERY,
      {
        args: {
          take: 50,
          filter: {
            questId: quest.id,
            userId: user.id,
          },
        },
      },
      adminToken,
    );

    expect(activeResultsResponse.status).toBe(200);
    expect(activeResultsResponse.data.errors).toBeUndefined();
    expect(
      activeResultsResponse.data.data?.questResultsPage?.items.some(
        (item) => item.id === questResultId,
      ),
    ).toBe(false);

    const adminArchivesResponse =
      await graphQlRequest<QuestResultArchivesPageQueryData>(
        QUEST_RESULT_ARCHIVES_PAGE_QUERY,
        {
          args: {
            take: 50,
            filter: {
              userId: user.id,
              questId: quest.id,
              archivedById: admin.id,
              reasonContains: archiveReason,
            },
          },
        },
        adminToken,
      );

    expect(adminArchivesResponse.status).toBe(200);
    expect(adminArchivesResponse.data.errors).toBeUndefined();

    const archivedItem = adminArchivesResponse.data.data?.questResultArchivesPage?.items.find(
      (item) => item.id === archiveId,
    );

    expect(archivedItem).toEqual({
      id: archiveId,
      score,
      reason: archiveReason,
      userId: user.id,
      archivedById: admin.id,
      user: {
        id: user.id,
        userName: user.userName,
      },
      quest: {
        id: quest.id,
        title: quest.title,
      },
      archivedBy: {
        id: admin.id,
        userName: admin.userName,
      },
    });

    const userArchivesResponse = await graphQlRequest<MyQuestResultArchivesQueryData>(
      MY_QUEST_RESULT_ARCHIVES_QUERY,
      {
        args: {
          questId: quest.id,
          take: 50,
        },
      },
      userToken,
    );

    expect(userArchivesResponse.status).toBe(200);
    expect(userArchivesResponse.data.errors).toBeUndefined();

    const ownArchivedItem = userArchivesResponse.data.data?.myQuestResultArchives.find(
      (item) => item.id === archiveId,
    );

    expect(ownArchivedItem).toEqual({
      id: archiveId,
      score,
      reason: archiveReason,
      userId: user.id,
      archivedById: admin.id,
      questId: quest.id,
      quest: {
        id: quest.id,
        title: quest.title,
      },
      archivedBy: {
        id: admin.id,
        userName: admin.userName,
      },
    });
  });

  it('allows ADMIN to preview and import a valid quest package as draft content', async () => {
    const [adminToken, userToken] = await Promise.all([
      login(ADMIN_CREDENTIALS.email, ADMIN_CREDENTIALS.password),
      login(USER_CREDENTIALS.email, USER_CREDENTIALS.password),
    ]);

    const admin = await getCurrentUser(adminToken);
    const importedTitle = createUniqueQuestTitle('API e2e imported quest');
    const importContent = createQuestImportContent(importedTitle);

    const previewResponse = await graphQlRequest<QuestImportPreviewData>(
      QUEST_IMPORT_PREVIEW_MUTATION,
      {
        input: {
          content: importContent,
        },
      },
      adminToken,
    );

    expect(previewResponse.status).toBe(200);
    expect(previewResponse.data.errors).toBeUndefined();
    expect(previewResponse.data.data?.questImportPreview).toEqual({
      valid: true,
      questsCount: 1,
      questionsCount: 1,
      answersCount: 2,
      errors: [],
      warnings: [],
      preview: [
        {
          title: importedTitle,
          description: 'Imported description',
          questionsCount: 1,
          answersCount: 2,
          correctAnswersCount: 1,
          questions: [
            {
              text: 'Imported question',
              answersCount: 2,
              correctAnswersCount: 1,
            },
          ],
        },
      ],
    });

    const importResponse = await graphQlRequest<QuestImportMutationData>(
      QUEST_IMPORT_MUTATION,
      {
        input: {
          content: importContent,
        },
      },
      adminToken,
    );

    expect(importResponse.status).toBe(200);
    expect(importResponse.data.errors).toBeUndefined();

    const importedQuest = importResponse.data.data?.questImport?.quests[0];

    expect(importResponse.data.data?.questImport).toEqual({
      importedCount: 1,
      quests: [
        {
          id: expect.any(String),
          title: importedTitle,
          description: 'Imported description',
          isDraft: true,
          authorId: admin.id,
        },
      ],
    });

    if (!importedQuest) {
      throw new Error('Imported quest payload was not returned.');
    }

    const hiddenFromUserResponse = await graphQlRequest<QuestQueryData>(
      QUEST_QUERY,
      { id: importedQuest.id },
      userToken,
    );

    expect(hiddenFromUserResponse.status).toBe(200);
    expect(hiddenFromUserResponse.data.data).toBeNull();
    expect(hiddenFromUserResponse.data.errors?.[0]?.message).toContain(
      'Quest not found',
    );
  });

  it('blocks invalid import packages in preview and rejects questImport execution', async () => {
    const adminToken = await login(
      ADMIN_CREDENTIALS.email,
      ADMIN_CREDENTIALS.password,
    );

    const invalidImportContent = JSON.stringify({
      version: 1,
      quests: [
        {
          title: 'Русский алфавит',
          description: 'Conflicts with seeded data',
          questions: [
            {
              text: 'Only invalid question',
              answers: [{ text: 'Single wrong answer', isCorrect: false }],
            },
          ],
        },
      ],
    });

    const previewResponse = await graphQlRequest<QuestImportPreviewData>(
      QUEST_IMPORT_PREVIEW_MUTATION,
      {
        input: {
          content: invalidImportContent,
        },
      },
      adminToken,
    );

    expect(previewResponse.status).toBe(200);
    expect(previewResponse.data.errors).toBeUndefined();
    expect(previewResponse.data.data?.questImportPreview?.valid).toBe(false);
    expect(previewResponse.data.data?.questImportPreview?.errors).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          code: 'QUEST_TITLE_ALREADY_EXISTS',
          path: '$.quests[0].title',
        }),
        expect.objectContaining({
          code: 'QUESTION_NEEDS_MORE_ANSWERS',
          path: '$.quests[0].questions[0].answers',
        }),
        expect.objectContaining({
          code: 'QUESTION_NEEDS_CORRECT_ANSWER',
          path: '$.quests[0].questions[0].answers',
        }),
      ]),
    );

    const importResponse = await graphQlRequest<QuestImportMutationData>(
      QUEST_IMPORT_MUTATION,
      {
        input: {
          content: invalidImportContent,
        },
      },
      adminToken,
    );

    expect(importResponse.status).toBe(200);
    expect(importResponse.data.data).toBeNull();
    expect(importResponse.data.errors?.[0]?.message).toContain(
      'Quest import validation failed',
    );
  });
});
