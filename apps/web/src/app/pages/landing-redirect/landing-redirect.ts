import { Component } from '@angular/core';

/**
 * This page should never be rendered.
 * Navigation is handled by `landingRedirectGuard` in app routes.
 */
@Component({
  selector: 'qa-landing-redirect',
  standalone: true,
  templateUrl: './landing-redirect.html'
})
export class LandingRedirect {}
