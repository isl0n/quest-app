import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideRouter, RouterLink } from '@angular/router';

import { QaNotFoundBlockComponent } from './not-found-block';

describe('QaNotFoundBlockComponent', () => {
  it('renders custom copy and a home action link', () => {
    const fixture = TestBed.configureTestingModule({
      imports: [QaNotFoundBlockComponent],
      providers: [provideRouter([])]
    }).createComponent(QaNotFoundBlockComponent);

    fixture.componentRef.setInput('title', 'Ничего не найдено');
    fixture.componentRef.setInput('message', 'Такой страницы больше нет');
    fixture.componentRef.setInput('homeLink', '/profile');
    fixture.componentRef.setInput('actionLabel', 'В профиль');
    fixture.detectChanges();

    const text = fixture.nativeElement.textContent as string;
    const linkDebug = fixture.debugElement.query(By.directive(RouterLink));

    expect(text).toContain('Ничего не найдено');
    expect(text).toContain('Такой страницы больше нет');
    expect(text).toContain('В профиль');
    expect(linkDebug).toBeTruthy();
  });
});
