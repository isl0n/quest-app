import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideRouter, RouterLink } from '@angular/router';
import { vi } from 'vitest';

import { QaResultCardComponent } from './result-card';

describe('QaResultCardComponent', () => {
  it('renders result meta plus link and emits archive requests when enabled', () => {
    const fixture = TestBed.configureTestingModule({
      imports: [QaResultCardComponent],
      providers: [provideRouter([])]
    }).createComponent(QaResultCardComponent);

    fixture.componentRef.setInput('title', 'Квест про космос');
    fixture.componentRef.setInput('subtitle', 'Финальный прогон');
    fixture.componentRef.setInput('completedAt', '2026-03-29T10:15:00.000Z');
    fixture.componentRef.setInput('score', 9);
    fixture.componentRef.setInput('archiveVisible', true);
    fixture.componentRef.setInput('link', ['/quests', 'quest-1']);
    fixture.detectChanges();

    const archiveSpy = vi.fn();
    fixture.componentInstance.archiveRequested.subscribe(archiveSpy);

    const buttons = Array.from(
      fixture.nativeElement.querySelectorAll('button')
    ) as HTMLButtonElement[];
    buttons[0]?.click();

    const linkDebug = fixture.debugElement.query(By.directive(RouterLink));
    const text = fixture.nativeElement.textContent as string;

    expect(text).toContain('Квест про космос');
    expect(text).toContain('Финальный прогон');
    expect(text).toContain('Баллы: 9');
    expect(archiveSpy).toHaveBeenCalledTimes(1);
    expect(linkDebug).toBeTruthy();
  });

  it('does not emit archive requests while disabled', () => {
    const fixture = TestBed.configureTestingModule({
      imports: [QaResultCardComponent],
      providers: [provideRouter([])]
    }).createComponent(QaResultCardComponent);

    fixture.componentRef.setInput('title', 'Квест');
    fixture.componentRef.setInput('completedAt', '2026-03-29T10:15:00.000Z');
    fixture.componentRef.setInput('score', 1);
    fixture.componentRef.setInput('archiveVisible', true);
    fixture.componentRef.setInput('archiveDisabled', true);
    fixture.detectChanges();

    const archiveSpy = vi.fn();
    fixture.componentInstance.archiveRequested.subscribe(archiveSpy);

    const button = fixture.nativeElement.querySelector('button') as HTMLButtonElement;
    expect(button.disabled).toBe(true);

    button.click();

    expect(archiveSpy).not.toHaveBeenCalled();
  });

  it('hides optional subtitle/actions when they are absent and renders custom archive/link labels', () => {
    const fixture = TestBed.configureTestingModule({
      imports: [QaResultCardComponent],
      providers: [provideRouter([])]
    }).createComponent(QaResultCardComponent);

    fixture.componentRef.setInput('title', 'Квест без действий');
    fixture.componentRef.setInput('completedAt', '2026-03-29T10:15:00.000Z');
    fixture.componentRef.setInput('score', 3);
    fixture.detectChanges();

    expect(
      fixture.nativeElement.querySelector('.qa-result-card__subtitle')
    ).toBeNull();
    expect(
      fixture.nativeElement.querySelector('.qa-result-card__actions')
    ).toBeNull();

    fixture.componentRef.setInput('archiveVisible', true);
    fixture.componentRef.setInput('archiveAriaLabel', 'Перенести');
    fixture.componentRef.setInput('archiveTitle', 'Перенести');
    fixture.componentRef.setInput('link', '/profile');
    fixture.componentRef.setInput('linkAriaLabel', 'Открыть профиль');
    fixture.componentRef.setInput('linkTitle', 'Открыть профиль');
    fixture.detectChanges();

    const archiveButton = fixture.nativeElement.querySelector(
      'button[aria-label="Перенести"]'
    ) as HTMLButtonElement | null;
    const link = fixture.nativeElement.querySelector(
      'a[aria-label="Открыть профиль"]'
    ) as HTMLAnchorElement | null;

    expect(archiveButton?.title).toBe('Перенести');
    expect(link?.title).toBe('Открыть профиль');
  });

  it('renders archive-only actions with default labels and emits requests once', () => {
    const fixture = TestBed.configureTestingModule({
      imports: [QaResultCardComponent],
      providers: [provideRouter([])]
    }).createComponent(QaResultCardComponent);

    fixture.componentRef.setInput('title', 'Квест только с архивом');
    fixture.componentRef.setInput('completedAt', '2026-03-29T10:15:00.000Z');
    fixture.componentRef.setInput('score', 7);
    fixture.componentRef.setInput('archiveVisible', true);
    fixture.detectChanges();

    const archiveSpy = vi.fn();
    fixture.componentInstance.archiveRequested.subscribe(archiveSpy);

    const archiveButton = fixture.nativeElement.querySelector(
      'button[aria-label="Архивировать результат"]'
    ) as HTMLButtonElement | null;
    const link = fixture.nativeElement.querySelector('a');

    archiveButton?.click();

    expect(archiveButton?.title).toBe('Архивировать результат');
    expect(link).toBeNull();
    expect(archiveSpy).toHaveBeenCalledTimes(1);
  });

  it('renders link-only actions with routerLink array binding and no archive button', () => {
    const fixture = TestBed.configureTestingModule({
      imports: [QaResultCardComponent],
      providers: [provideRouter([])]
    }).createComponent(QaResultCardComponent);

    fixture.componentRef.setInput('title', 'Квест только со ссылкой');
    fixture.componentRef.setInput('completedAt', '2026-03-29T10:15:00.000Z');
    fixture.componentRef.setInput('score', 5);
    fixture.componentRef.setInput('link', ['/results', 'result-42']);
    fixture.detectChanges();

    const archiveButton = fixture.nativeElement.querySelector('button');
    const linkDebug = fixture.debugElement.query(By.directive(RouterLink));
    const link = fixture.nativeElement.querySelector(
      'a[aria-label="Открыть"]'
    ) as HTMLAnchorElement | null;
    const routerLink = linkDebug.injector.get(RouterLink);

    expect(archiveButton).toBeNull();
    expect(linkDebug).toBeTruthy();
    expect(routerLink.href).toContain('/results/result-42');
    expect(link?.title).toBe('Открыть');
  });

  it('hides subtitle and actions when optional values are empty strings', () => {
    const fixture = TestBed.configureTestingModule({
      imports: [QaResultCardComponent],
      providers: [provideRouter([])]
    }).createComponent(QaResultCardComponent);

    fixture.componentRef.setInput('title', 'Пустые опциональные значения');
    fixture.componentRef.setInput('subtitle', '');
    fixture.componentRef.setInput('completedAt', '2026-03-29T10:15:00.000Z');
    fixture.componentRef.setInput('score', 4);
    fixture.componentRef.setInput('link', '');
    fixture.detectChanges();

    expect(
      fixture.nativeElement.querySelector('.qa-result-card__subtitle')
    ).toBeNull();
    expect(
      fixture.nativeElement.querySelector('.qa-result-card__actions')
    ).toBeNull();
  });

  it('renders a string routerLink target with custom labels and no archive action', () => {
    const fixture = TestBed.configureTestingModule({
      imports: [QaResultCardComponent],
      providers: [provideRouter([])]
    }).createComponent(QaResultCardComponent);

    fixture.componentRef.setInput('title', 'Переход к профилю');
    fixture.componentRef.setInput('completedAt', '2026-03-29T10:15:00.000Z');
    fixture.componentRef.setInput('score', 6);
    fixture.componentRef.setInput('link', '/profile');
    fixture.componentRef.setInput('linkAriaLabel', 'Открыть профиль');
    fixture.componentRef.setInput('linkTitle', 'К профилю');
    fixture.detectChanges();

    const archiveButton = fixture.nativeElement.querySelector('button');
    const linkDebug = fixture.debugElement.query(By.directive(RouterLink));
    const link = fixture.nativeElement.querySelector(
      'a[aria-label="Открыть профиль"]'
    ) as HTMLAnchorElement | null;
    const routerLink = linkDebug.injector.get(RouterLink);

    expect(archiveButton).toBeNull();
    expect(routerLink.href).toContain('/profile');
    expect(link?.title).toBe('К профилю');
  });

  it('guards archive requests when the component method is invoked while disabled', () => {
    const fixture = TestBed.configureTestingModule({
      imports: [QaResultCardComponent],
      providers: [provideRouter([])]
    }).createComponent(QaResultCardComponent);

    fixture.componentRef.setInput('title', 'Защищённый архив');
    fixture.componentRef.setInput('completedAt', '2026-03-29T10:15:00.000Z');
    fixture.componentRef.setInput('score', 2);
    fixture.componentRef.setInput('archiveVisible', true);
    fixture.componentRef.setInput('archiveDisabled', true);
    fixture.detectChanges();

    const archiveSpy = vi.fn();
    fixture.componentInstance.archiveRequested.subscribe(archiveSpy);

    (fixture.componentInstance as unknown as { requestArchive(): void }).requestArchive();

    expect(archiveSpy).not.toHaveBeenCalled();

    fixture.componentRef.setInput('archiveDisabled', false);
    fixture.detectChanges();

    (fixture.componentInstance as unknown as { requestArchive(): void }).requestArchive();

    expect(archiveSpy).toHaveBeenCalledTimes(1);
  });
});
