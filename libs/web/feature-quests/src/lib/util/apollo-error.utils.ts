type UnknownRecord = Record<string, unknown>;

function isRecord(value: unknown): value is UnknownRecord {
  return typeof value === 'object' && value !== null;
}

function collectErrorMessages(error: unknown): string[] {
  const messages = new Set<string>();

  const visit = (value: unknown): void => {
    if (typeof value === 'string') {
      const normalized = value.trim();

      if (normalized) {
        messages.add(normalized);
      }

      return;
    }

    if (Array.isArray(value)) {
      value.forEach(visit);
      return;
    }

    if (!isRecord(value)) {
      return;
    }

    if (typeof value['message'] === 'string') {
      const normalized = value['message'].trim();

      if (normalized) {
        messages.add(normalized);
      }
    }

    visit(value['errors']);
    visit(value['graphQLErrors']);
    visit(value['networkError']);
    visit(value['result']);
    visit(value['extensions']);
    visit(value['cause']);
  };

  visit(error);

  return [...messages];
}

function collectErrorCodes(error: unknown): string[] {
  const codes = new Set<string>();

  const visit = (value: unknown): void => {
    if (Array.isArray(value)) {
      value.forEach(visit);
      return;
    }

    if (!isRecord(value)) {
      return;
    }

    if (typeof value['code'] === 'string') {
      codes.add(value['code']);
    }

    visit(value['errors']);
    visit(value['graphQLErrors']);
    visit(value['networkError']);
    visit(value['result']);
    visit(value['extensions']);
    visit(value['cause']);
  };

  visit(error);

  return [...codes];
}

function collectStatusCodes(error: unknown): number[] {
  const statuses = new Set<number>();

  const visit = (value: unknown): void => {
    if (Array.isArray(value)) {
      value.forEach(visit);
      return;
    }

    if (!isRecord(value)) {
      return;
    }

    if (typeof value['status'] === 'number') {
      statuses.add(value['status']);
    }

    if (typeof value['statusCode'] === 'number') {
      statuses.add(value['statusCode']);
    }

    visit(value['http']);
    visit(value['errors']);
    visit(value['graphQLErrors']);
    visit(value['networkError']);
    visit(value['result']);
    visit(value['extensions']);
    visit(value['cause']);
  };

  visit(error);

  return [...statuses];
}


function isDuplicateConstraintGraphQlError(error: unknown): boolean {
  const messages = collectErrorMessages(error).map((message) =>
    message.toLowerCase()
  );
  const codes = collectErrorCodes(error);
  const statuses = collectStatusCodes(error);

  if (codes.includes('P2002') || codes.includes('CONFLICT') || statuses.includes(409)) {
    return true;
  }

  return messages.some(
    (message) =>
      message.includes('unique constraint') ||
      message.includes('already exists') ||
      message.includes('duplicate') ||
      message.includes('уже существует') ||
      message.includes('уже используется')
  );
}

export interface QuestDuplicateFieldError {
  field: 'title' | null;
  message: string;
}

export function resolveQuestCreateDuplicateError(
  error: unknown
): QuestDuplicateFieldError | null {
  if (!isDuplicateConstraintGraphQlError(error)) {
    return null;
  }

  const fragments = collectErrorMessages(error).map((message) =>
    message.toLowerCase()
  );

  if (fragments.some((fragment) => fragment.includes('title'))) {
    return {
      field: 'title',
      message: 'Квест с таким названием уже существует.'
    };
  }

  return {
    field: null,
    message: 'Квест с такими данными уже существует.'
  };
}

export function resolveQuestUpdateDuplicateError(
  error: unknown
): QuestDuplicateFieldError | null {
  return resolveQuestCreateDuplicateError(error);
}

export function isNotFoundGraphQlError(error: unknown): boolean {
  const messages = collectErrorMessages(error).map((message) =>
    message.toLowerCase()
  );
  const codes = collectErrorCodes(error);
  const statuses = collectStatusCodes(error);

  if (codes.includes('NOT_FOUND') || statuses.includes(404)) {
    return true;
  }

  return messages.some(
    (message) => message.includes('not found') || message.includes('не найден')
  );
}

export function isUnauthenticatedGraphQlError(error: unknown): boolean {
  const messages = collectErrorMessages(error).map((message) =>
    message.toLowerCase()
  );
  const codes = collectErrorCodes(error);
  const statuses = collectStatusCodes(error);

  if (codes.includes('UNAUTHENTICATED') || statuses.includes(401)) {
    return true;
  }

  return messages.some(
    (message) =>
      message.includes('unauthenticated') ||
      message.includes('unauthorized') ||
      message.includes('session expired') ||
      message.includes('сессия истекла')
  );
}

export function isQuestAlreadyCompletedGraphQlError(error: unknown): boolean {
  const messages = collectErrorMessages(error).map((message) =>
    message.toLowerCase()
  );
  const codes = collectErrorCodes(error);
  const statuses = collectStatusCodes(error);

  if (codes.includes('CONFLICT') || statuses.includes(409)) {
    return true;
  }

  return messages.some(
    (message) =>
      message.includes('quest already completed') ||
      message.includes('already completed') ||
      message.includes('квест уже пройден') ||
      message.includes('квест уже заверш')
  );
}

export function toGraphQlErrorMessage(
  error: unknown,
  fallbackMessage: string
): string {
  return collectErrorMessages(error)[0] ?? fallbackMessage;
}
