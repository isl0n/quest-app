import {
  ChangeDetectionStrategy,
  Component,
  effect,
  inject,
  untracked
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatRadioModule } from '@angular/material/radio';
import { map } from 'rxjs';

import {
  QaCardComponent,
  QaErrorBlockComponent,
  QaLoadingBlockComponent,
  QaNotFoundBlockComponent,
  QaPageHeaderComponent
} from '@quest-app/web-ui';

import { QuestPlayStore } from '../../data-access/quest-play.store';

@Component({
  selector: 'qa-quest-play',
  standalone: true,
  imports: [
    RouterLink,
    MatButtonModule,
    MatCheckboxModule,
    MatRadioModule,
    QaCardComponent,
    QaErrorBlockComponent,
    QaLoadingBlockComponent,
    QaNotFoundBlockComponent,
    QaPageHeaderComponent
  ],
  templateUrl: './quest-play.html',
  styleUrl: './quest-play.css',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class QuestPlay {
  private readonly route = inject(ActivatedRoute);

  protected readonly store = inject(QuestPlayStore);
  protected readonly questId = toSignal(
    this.route.paramMap.pipe(map((paramMap) => paramMap.get('id') ?? '')),
    {
      initialValue: this.route.snapshot.paramMap.get('id') ?? ''
    }
  );

  constructor() {
    effect(() => {
      const questId = this.questId();

      untracked(() => {
        if (!questId) {
          this.store.reset();
          return;
        }

        void this.store.load(questId);
      });
    });
  }

  protected reload(): void {
    void this.store.reload();
  }

  protected submitAnswers(): void {
    void this.store.submit();
  }

  protected confirmCurrentQuestion(): void {
    this.store.confirmCurrentQuestion();
  }

  protected getSelectedAnswersCount(questionId: string): number {
    return this.store.getAnswerIds(questionId).length;
  }

  protected getSelectedSingleAnswerId(questionId: string): string | null {
    return this.store.getAnswerIds(questionId)[0] ?? null;
  }

  protected selectSingleAnswer(questionId: string, answerId: string | null): void {
    this.store.selectSingleAnswer(questionId, answerId);
  }

  protected toggleMultiAnswer(questionId: string, answerId: string): void {
    this.store.toggleMultiAnswer(questionId, answerId);
  }

  protected clearQuestionAnswers(questionId: string): void {
    this.store.clearQuestionAnswers(questionId);
  }
}
