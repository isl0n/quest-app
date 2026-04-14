import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  signal,
  untracked
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatPaginatorModule, type PageEvent } from '@angular/material/paginator';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { Apollo } from 'apollo-angular';
import { firstValueFrom } from 'rxjs';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { map } from 'rxjs';

import {
  AdminResetPasswordDocument,
  QUEST_RESULT_ARCHIVE_CREATE_MUTATION,
  type QuestResultArchiveCreateMutation,
  type QuestResultArchiveCreateMutationVariables,
  Role
} from '@quest-app/web-data-access-gql';
import {
  QaCardComponent,
  QaErrorBlockComponent,
  QaLoadingBlockComponent,
  QaNotFoundBlockComponent,
  QaPageHeaderComponent,
  QaResultArchiveDialogComponent,
  QaResultCardComponent,
  QaToastService,
  type ResultArchiveDialogData,
  type ResultArchiveDialogResult
} from '@quest-app/web-ui';

import { UserDetailsStore } from '../../data-access/user-details.store';
import {
  UserResultsStore,
  type UserActiveResultItem
} from '../../data-access/user-results.store';
import {
  AdminResetPasswordDialogComponent,
  type AdminResetPasswordDialogData
} from '../../ui/admin-reset-password-dialog/admin-reset-password-dialog';
import { toAdminActionErrorMessage } from '../../util/admin-form-error.utils';

@Component({
  selector: 'qa-user-card',
  standalone: true,
  imports: [
    RouterLink,
    MatButtonModule,
    MatIconModule,
    MatPaginatorModule,
    QaCardComponent,
    QaErrorBlockComponent,
    QaLoadingBlockComponent,
    QaNotFoundBlockComponent,
    QaPageHeaderComponent,
    QaResultCardComponent
  ],
  templateUrl: './user-card.html',
  styleUrl: './user-card.css',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class UserCard {
  private readonly route = inject(ActivatedRoute);
  private readonly dialog = inject(MatDialog);
  private readonly apollo = inject(Apollo);
  private readonly toast = inject(QaToastService);

  protected readonly store = inject(UserDetailsStore);
  protected readonly resultsStore = inject(UserResultsStore);
  protected readonly pageSizeOptions = [5, 10, 20, 50] as const;
  protected readonly isResetPasswordPending = signal(false);
  protected readonly archivePendingResultId = signal<string | null>(null);
  protected readonly isArchivePending = computed(
    () => this.archivePendingResultId() !== null
  );
  protected readonly userId = toSignal(
    this.route.paramMap.pipe(map((paramMap) => paramMap.get('id') ?? '')),
    {
      initialValue: this.route.snapshot.paramMap.get('id') ?? ''
    }
  );
  protected readonly roleLabel = computed(() =>
    this.store.user()?.role === Role.Admin ? 'Администратор' : 'Пользователь'
  );

  constructor() {
    effect(() => {
      const userId = this.userId();

      untracked(() => {
        if (!userId) {
          this.archivePendingResultId.set(null);
          this.store.reset();
          this.resultsStore.reset();
          return;
        }

        this.archivePendingResultId.set(null);
        void this.store.load(userId);
        void this.resultsStore.load(userId);
      });
    });
  }

  protected reload(): void {
    void this.store.reload();
    void this.resultsStore.reload();
  }

  protected reloadResults(): void {
    void this.resultsStore.reload();
  }

  protected onPageChange(event: PageEvent): void {
    if (event.pageSize !== this.resultsStore.pageSize()) {
      void this.resultsStore.setPageSize(event.pageSize);
      return;
    }

    if (event.pageIndex !== this.resultsStore.pageIndex()) {
      void this.resultsStore.setPageIndex(event.pageIndex);
    }
  }

  protected async archiveResult(result: UserActiveResultItem): Promise<void> {
    if (this.isArchivePending()) {
      return;
    }

    const dialogRef = this.dialog.open<
      QaResultArchiveDialogComponent,
      ResultArchiveDialogData,
      ResultArchiveDialogResult | undefined
    >(QaResultArchiveDialogComponent, {
      width: '32rem',
      maxWidth: 'calc(100vw - 2rem)',
      data: {
        title: result.quest.title,
        completedAt: result.completedAt,
        score: result.score
      }
    });

    const dialogResult = await firstValueFrom(dialogRef.afterClosed());

    if (!dialogResult) {
      return;
    }

    this.archivePendingResultId.set(result.id);

    try {
      const response = await firstValueFrom(
        this.apollo.mutate<
          QuestResultArchiveCreateMutation,
          QuestResultArchiveCreateMutationVariables
        >({
          mutation: QUEST_RESULT_ARCHIVE_CREATE_MUTATION,
          variables: {
            input: dialogResult.reason
              ? {
                  questResultId: result.id,
                  reason: dialogResult.reason
                }
              : {
                  questResultId: result.id
                }
          }
        })
      );

      if (!response.data?.questResultArchiveCreate) {
        throw new Error('Не удалось подтвердить перенос результата в архив.');
      }

      await this.reloadAfterArchive();
      await this.store.reload();
      this.toast.success(`Результат по квесту «${result.quest.title}» перенесён в архив.`);
    } catch (error) {
      this.toast.error(
        toAdminActionErrorMessage(error, 'Не получилось перенести результат в архив.')
      );
    } finally {
      this.archivePendingResultId.set(null);
    }
  }

  protected async changePassword(): Promise<void> {
    const user = this.store.user();

    if (!user || this.isResetPasswordPending()) {
      return;
    }

    const dialogRef = this.dialog.open<
      AdminResetPasswordDialogComponent,
      AdminResetPasswordDialogData,
      string | undefined
    >(AdminResetPasswordDialogComponent, {
      width: '26rem',
      maxWidth: 'calc(100vw - 2rem)',
      data: {
        userId: user.id,
        userName: user.userName,
        email: user.email
      }
    });

    const password = await firstValueFrom(dialogRef.afterClosed());

    if (typeof password !== 'string' || !password.trim()) {
      return;
    }

    this.isResetPasswordPending.set(true);

    try {
      const result = await firstValueFrom(
        this.apollo.mutate({
          mutation: AdminResetPasswordDocument,
          variables: {
            input: {
              userId: user.id,
              newPassword: password
            }
          }
        })
      );

      if (!result.data?.adminResetPassword) {
        throw new Error('Не удалось подтвердить смену пароля.');
      }

      this.toast.success(`Пароль для пользователя «${user.userName}» обновлён.`);
    } catch (error) {
      this.toast.error(
        toAdminActionErrorMessage(error, 'Не получилось обновить пароль.')
      );
    } finally {
      this.isResetPasswordPending.set(false);
    }
  }

  private async reloadAfterArchive(): Promise<void> {
    if (
      this.resultsStore.items().length <= 1 &&
      this.resultsStore.canGoPreviousPage()
    ) {
      await this.resultsStore.goToPreviousPage();
      return;
    }

    await this.resultsStore.reload();
  }
}
