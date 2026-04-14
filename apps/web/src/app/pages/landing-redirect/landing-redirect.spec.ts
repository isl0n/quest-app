import { TestBed } from '@angular/core/testing';

import { LandingRedirect } from './landing-redirect';

describe('LandingRedirect', () => {
  it('renders an intentionally empty page because navigation is guard-driven', () => {
    const fixture = TestBed.configureTestingModule({
      imports: [LandingRedirect]
    }).createComponent(LandingRedirect);

    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).textContent?.trim()).toBe('');
  });
});
