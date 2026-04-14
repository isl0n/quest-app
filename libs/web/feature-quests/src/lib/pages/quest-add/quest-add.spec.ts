import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { FormControl, FormGroup } from '@angular/forms';
import { Apollo } from 'apollo-angular';
import { Observable, of, throwError } from 'rxjs';
import { vi } from 'vitest';

import { QaToastService } from '@quest-app/web-ui';

import { QuestAdd } from './quest-add';

interface QuestAddComponentApi {
  form: FormGroup<{
    title: FormControl<string>;
    description: FormControl<string>;
  }>;
  isSubmitting(): boolean;
  titleControl: FormControl<string>;
  descriptionControl: FormControl<string>;
  submitErrorMessage(): string | null;
  getTitleErrorMessage(): string | null;
  getDescriptionErrorMessage(): string | null;
  submit(): Promise<void>;
}

describe('QuestAdd', () => {
  let apolloMock: { mutate: ReturnType<typeof vi.fn> };
  let toastMock: { success: ReturnType<typeof vi.fn> };
  let router: Router;
  let navigateSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(async () => {
    apolloMock = {
      mutate: vi.fn()
    };
    toastMock = {
      success: vi.fn()
    };

    await TestBed.configureTestingModule({
      imports: [QuestAdd],
      providers: [
        provideRouter([]),
        { provide: Apollo, useValue: apolloMock },
        { provide: QaToastService, useValue: toastMock }
      ]
    }).compileComponents();

    router = TestBed.inject(Router);
    navigateSpy = vi.spyOn(router, 'navigate').mockResolvedValue(true);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('submits trimmed values and navigates to the created draft quest', async () => {
    apolloMock.mutate.mockReturnValue(
      of({
        data: {
          questCreate: {
            id: 'quest-created',
            title: 'Новый квест'
          }
        }
      })
    );

    const fixture = TestBed.createComponent(QuestAdd);
    const component = fixture.componentInstance as unknown as QuestAddComponentApi;

    component.form.setValue({
      title: '  Новый квест  ',
      description: '  Описание для нового квеста  '
    });

    await component.submit();

    expect(apolloMock.mutate).toHaveBeenCalledWith(
      expect.objectContaining({
        variables: {
          input: {
            title: 'Новый квест',
            description: 'Описание для нового квеста'
          }
        }
      })
    );
    expect(toastMock.success).toHaveBeenCalledWith(
      'Квест «Новый квест» сохранён как черновик.'
    );
    expect(navigateSpy).toHaveBeenCalledWith(['/quests', 'quest-created']);
  });

  it('maps duplicate title errors to the title control', async () => {
    apolloMock.mutate.mockReturnValue(
      throwError(() => ({
        message: 'Quest title already exists',
        code: 'CONFLICT'
      }))
    );

    const fixture = TestBed.createComponent(QuestAdd);
    const component = fixture.componentInstance as unknown as QuestAddComponentApi;

    component.form.setValue({
      title: '  Дублирующийся квест  ',
      description: '  Любое описание  '
    });

    await component.submit();

    expect(component.titleControl.getError('api')).toBe(
      'Квест с таким названием уже существует.'
    );
    expect(component.submitErrorMessage()).toBeNull();
    expect(toastMock.success).not.toHaveBeenCalled();
    expect(navigateSpy).not.toHaveBeenCalled();
  });

  it('maps whitespace-only values to inline api errors before transport starts', async () => {
    const fixture = TestBed.createComponent(QuestAdd);
    const component = fixture.componentInstance as unknown as QuestAddComponentApi;

    component.form.setValue({
      title: '   ',
      description: '   ',
    });

    await component.submit();

    expect(apolloMock.mutate).not.toHaveBeenCalled();
    expect(component.titleControl.getError('api')).toBe('Укажи название квеста.');
    expect(component.submitErrorMessage()).toBeNull();
  });

  it('surfaces non-duplicate create failures as a page-level submit error', async () => {
    apolloMock.mutate.mockReturnValue(
      throwError(() => ({
        message: 'Network down',
      })),
    );

    const fixture = TestBed.createComponent(QuestAdd);
    const component = fixture.componentInstance as unknown as QuestAddComponentApi;

    component.form.setValue({
      title: 'Новый квест',
      description: 'Описание',
    });

    await component.submit();

    expect(component.submitErrorMessage()).toBe('Network down');
    expect(navigateSpy).not.toHaveBeenCalled();
  });

  it('shows required validation copy and skips transport when the form is invalid', async () => {
    const fixture = TestBed.createComponent(QuestAdd);
    const component = fixture.componentInstance as unknown as QuestAddComponentApi;

    component.form.setValue({
      title: '',
      description: '',
    });

    await component.submit();

    expect(apolloMock.mutate).not.toHaveBeenCalled();
    expect(component.getTitleErrorMessage()).toBe('Укажи название квеста.');
    expect(component.getDescriptionErrorMessage()).toBe('Укажи описание квеста.');
  });

  it('clears duplicate api errors after the user edits the title again', async () => {
    apolloMock.mutate.mockReturnValue(
      throwError(() => ({
        message: 'Quest title already exists',
        code: 'CONFLICT',
      })),
    );

    const fixture = TestBed.createComponent(QuestAdd);
    const component = fixture.componentInstance as unknown as QuestAddComponentApi;

    component.form.setValue({
      title: 'Дублирующийся квест',
      description: 'Описание',
    });

    await component.submit();
    component.titleControl.setValue('Новый заголовок');

    expect(component.titleControl.hasError('api')).toBe(false);
    expect(component.submitErrorMessage()).toBeNull();
  });

  it('ignores repeated submit attempts while the create request is still pending', async () => {
    let finishRequest: (() => void) | undefined;

    apolloMock.mutate.mockReturnValue(
      new Observable((subscriber) => {
        finishRequest = () => {
          subscriber.next({
            data: {
              questCreate: {
                id: 'quest-created',
                title: 'Новый квест'
              }
            }
          });
          subscriber.complete();
        };
      })
    );

    const fixture = TestBed.createComponent(QuestAdd);
    const component = fixture.componentInstance as unknown as QuestAddComponentApi;

    component.form.setValue({
      title: 'Новый квест',
      description: 'Описание для нового квеста'
    });

    const firstSubmit = component.submit();

    expect(component.isSubmitting()).toBe(true);

    await component.submit();

    expect(apolloMock.mutate).toHaveBeenCalledTimes(1);

    finishRequest?.();
    await firstSubmit;

    expect(component.isSubmitting()).toBe(false);
    expect(navigateSpy).toHaveBeenCalledWith(['/quests', 'quest-created']);
  });

  it('maps an empty successful payload to the generic page-level fallback', async () => {
    apolloMock.mutate.mockReturnValue(
      of({
        data: {
          questCreate: null
        }
      })
    );

    const fixture = TestBed.createComponent(QuestAdd);
    const component = fixture.componentInstance as unknown as QuestAddComponentApi;

    component.form.setValue({
      title: 'Новый квест',
      description: 'Описание'
    });

    await component.submit();

    expect(component.submitErrorMessage()).toBe(
      'Не удалось получить данные созданного квеста.'
    );
    expect(toastMock.success).not.toHaveBeenCalled();
    expect(navigateSpy).not.toHaveBeenCalled();
  });
});
