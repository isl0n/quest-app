import { Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';

import { QaLoadingBlockComponent } from '@quest-app/web-ui';
import { AuthSessionService } from '@quest-app/web-util-auth';

@Component({
  imports: [RouterOutlet, QaLoadingBlockComponent],
  selector: 'app-root',
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {
  readonly authSession = inject(AuthSessionService);

  constructor() {
    void this.authSession.ensureHydrated();
  }
}
