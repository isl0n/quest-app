import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  signal
} from '@angular/core';
import {
  FormField,
  email,
  form,
  readonly,
  required,
  submit
} from '@angular/forms/signals';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { ActivatedRoute, Router } from '@angular/router';

import {
  LoginDocument,
  type LoginMutationVariables
} from '@quest-app/web-data-access-gql';
import { QaCardComponent, ThemeService } from '@quest-app/web-ui';
import {
  AuthSessionService,
  getPostLoginRedirectUrl
} from '@quest-app/web-util-auth';

interface LoginFormModel {
  email: string;
  password: string;
}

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

function isRateLimitedLoginError(error: unknown): boolean {
  const messages = collectErrorMessages(error).map((message) =>
    message.toLowerCase()
  );
  const codes = collectErrorCodes(error);
  const statuses = collectStatusCodes(error);

  if (codes.includes('RATE_LIMITED') || statuses.includes(429)) {
    return true;
  }

  return messages.some(
    (message) =>
      message.includes('too many requests') ||
      message.includes('rate limit') ||
      message.includes('throttl')
  );
}

function isInvalidCredentialsLoginError(error: unknown): boolean {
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
      message.includes('invalid credentials') ||
      message.includes('unauthorized')
  );
}

function toLoginErrorMessage(error: unknown): string {
  if (isRateLimitedLoginError(error)) {
    return 'Слишком много попыток входа. Попробуйте позже.';
  }

  if (isInvalidCredentialsLoginError(error)) {
    return 'Неверный email или пароль.';
  }

  return 'Не удалось войти. Проверьте данные и попробуйте ещё раз.';
}

@Component({
  selector: 'qa-login',
  standalone: true,
  imports: [
    FormField,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule,
    MatProgressSpinnerModule,
    QaCardComponent
  ],
  templateUrl: './login.html',
  styleUrl: './login.css',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class Login {
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly themeService = inject(ThemeService);

  protected readonly authSession = inject(AuthSessionService);
  protected readonly loginDocument = LoginDocument;

  protected readonly loginVariablesExample: LoginMutationVariables = {
    input: {
      email: '',
      password: ''
    }
  };

  protected readonly hidePassword = signal(true);
  protected readonly submitErrorMessage = signal<string | null>(null);
  protected readonly isDarkTheme = computed(
    () => this.themeService.theme() === 'dark'
  );
  protected readonly themeToggleAriaLabel = computed(() =>
    this.isDarkTheme()
      ? 'Переключить на светлую тему'
      : 'Переключить на тёмную тему'
  );

  protected readonly loginModel = signal<LoginFormModel>({
    email: '',
    password: ''
  });

  protected readonly loginForm = form(this.loginModel, (path) => {
    required(path.email, {
      message: 'Укажи email.'
    });

    email(path.email, {
      message: 'Укажи корректный email.'
    });

    required(path.password, {
      message: 'Укажи пароль.'
    });

    readonly(path.email, () => this.authSession.isLoginPending());
    readonly(path.password, () => this.authSession.isLoginPending());
  });

  protected readonly isBusy = computed(
    () => this.loginForm().submitting() || this.authSession.isLoginPending()
  );

  protected readonly emailErrorMessage = computed(() => {
    const field = this.loginForm.email();

    if (!field.touched() || !field.invalid()) {
      return null;
    }

    return field.errors()[0]?.message ?? null;
  });

  protected readonly passwordErrorMessage = computed(() => {
    const field = this.loginForm.password();

    if (!field.touched() || !field.invalid()) {
      return null;
    }

    return field.errors()[0]?.message ?? null;
  });

  protected async doLogin(event: Event): Promise<void> {
    event.preventDefault();

    if (this.isBusy()) {
      return;
    }

    this.submitErrorMessage.set(null);

    await submit(this.loginForm, async () => {
      try {
        await this.authSession.login(this.loginModel());

        await this.router.navigateByUrl(
          getPostLoginRedirectUrl({
            returnUrl: this.route.snapshot.queryParamMap.get('returnUrl')
          })
        );
      } catch (error: unknown) {
        this.submitErrorMessage.set(toLoginErrorMessage(error));
      }
    });
  }

  protected togglePasswordVisibility(): void {
    this.hidePassword.update((value) => !value);
  }

  protected toggleTheme(): void {
    this.themeService.toggleTheme();
  }
}
