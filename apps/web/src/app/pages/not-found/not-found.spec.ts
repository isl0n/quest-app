import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { NotFound } from './not-found';

describe('NotFound', () => {
  it('renders the shared not-found block', () => {
    const fixture = TestBed.configureTestingModule({
      imports: [NotFound],
      providers: [provideRouter([])]
    }).createComponent(NotFound);

    fixture.detectChanges();

    expect(
      (fixture.nativeElement as HTMLElement).querySelector('qa-not-found-block')
    ).toBeTruthy();
  });
});
