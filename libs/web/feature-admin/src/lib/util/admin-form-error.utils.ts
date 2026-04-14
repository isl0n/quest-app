type UnknownRecord = Record<string, unknown>;

export type AdminDuplicateField = 'email' | 'userName';

export interface AdminDuplicateFieldError {
  field: AdminDuplicateField | null;
  message: string;
}

function isRecord(value: unknown): value is UnknownRecord {
  return typeof value === 'object' && value !== null;
}

function walkValue(
  value: unknown,
  visit: (current: unknown) => void,
  seen = new WeakSet<object>()
): void {
  visit(value);

  if (Array.isArray(value)) {
    value.forEach((item) => walkValue(item, visit, seen));
    return;
  }

  if (!isRecord(value)) {
    return;
  }

  if (seen.has(value)) {
    return;
  }

  seen.add(value);

  Object.values(value).forEach((item) => walkValue(item, visit, seen));
}

function collectErrorMessages(error: unknown): string[] {
  const messages = new Set<string>();

  walkValue(error, (value) => {
    if (typeof value === 'string') {
      const normalized = value.trim();

      if (normalized) {
        messages.add(normalized);
      }

      return;
    }

    if (!isRecord(value) || typeof value['message'] !== 'string') {
      return;
    }

    const normalized = value['message'].trim();

    if (normalized) {
      messages.add(normalized);
    }
  });

  return [...messages];
}

function collectErrorCodes(error: unknown): string[] {
  const codes = new Set<string>();

  walkValue(error, (value) => {
    if (!isRecord(value) || typeof value['code'] !== 'string') {
      return;
    }

    codes.add(value['code']);
  });

  return [...codes];
}

function collectStatusCodes(error: unknown): number[] {
  const statuses = new Set<number>();

  walkValue(error, (value) => {
    if (!isRecord(value)) {
      return;
    }

    if (typeof value['status'] === 'number') {
      statuses.add(value['status']);
    }

    if (typeof value['statusCode'] === 'number') {
      statuses.add(value['statusCode']);
    }
  });

  return [...statuses];
}

function isDuplicateConstraintError(error: unknown): boolean {
  const messages = collectErrorMessages(error).map((message) =>
    message.toLowerCase()
  );
  const codes = collectErrorCodes(error);
  const statuses = collectStatusCodes(error);

  if (codes.includes('P2002') || statuses.includes(409)) {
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

export function resolveAdminUserDuplicateError(
  error: unknown
): AdminDuplicateFieldError | null {
  if (!isDuplicateConstraintError(error)) {
    return null;
  }

  const fragments = collectErrorMessages(error).map((message) =>
    message.toLowerCase()
  );

  if (fragments.some((fragment) => fragment.includes('email'))) {
    return {
      field: 'email',
      message: 'Пользователь с таким email уже существует.'
    };
  }

  if (
    fragments.some(
      (fragment) =>
        fragment.includes('username') ||
        fragment.includes('user name') ||
        fragment.includes('user_name') ||
        fragment.includes('имя пользователя')
    )
  ) {
    return {
      field: 'userName',
      message: 'Пользователь с таким именем уже существует.'
    };
  }

  return {
    field: null,
    message: 'Пользователь с такими данными уже существует.'
  };
}

export function resolveAdminCreateUserDuplicateError(
  error: unknown
): AdminDuplicateFieldError | null {
  return resolveAdminUserDuplicateError(error);
}


export function isAdminNotFoundError(error: unknown): boolean {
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

export function toAdminActionErrorMessage(
  error: unknown,
  fallbackMessage: string
): string {
  return collectErrorMessages(error)[0] ?? fallbackMessage;
}
