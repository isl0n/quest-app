import { BreakpointObserver, Breakpoints } from '@angular/cdk/layout';
import { Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatListModule } from '@angular/material/list';
import { MatSidenavModule } from '@angular/material/sidenav';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatTooltipModule } from '@angular/material/tooltip';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { map } from 'rxjs/operators';

import { AuthSessionService, LogoutService } from '@quest-app/web-util-auth';

import { ThemeService } from '../theme/theme.service';

@Component({
  selector: 'qa-app-shell',
  standalone: true,
  imports: [
    RouterLink,
    RouterLinkActive,
    RouterOutlet,
    MatSidenavModule,
    MatToolbarModule,
    MatListModule,
    MatButtonModule,
    MatIconModule,
    MatTooltipModule
  ],
  templateUrl: './app-shell.html',
  styleUrl: './app-shell.scss'
})
export class AppShellComponent {
  private readonly breakpoints = inject(BreakpointObserver);
  private readonly logoutService = inject(LogoutService);

  readonly authSession = inject(AuthSessionService);
  readonly theme = inject(ThemeService);
  readonly appTitle = 'Квесты';
  readonly currentYear = new Date().getFullYear();
  readonly supportEmail = 'support@example.com';
  readonly supportMailto = 'mailto:support@example.com';
  readonly isHandset = toSignal(
    this.breakpoints.observe(Breakpoints.Handset).pipe(map((r) => r.matches)),
    { initialValue: false }
  );

  readonly sidenavMode = computed(() => (this.isHandset() ? 'over' : 'side'));
  readonly sidenavOpened = computed(() => !this.isHandset());
  readonly themeToggleIcon = computed(() =>
    this.theme.isDark() ? 'light_mode' : 'dark_mode'
  );
  readonly themeToggleLabel = computed(() =>
    this.theme.isDark() ? 'Включить светлую тему' : 'Включить тёмную тему'
  );

  closeOnMobile(drawer: { close: () => void }): void {
    if (this.isHandset()) {
      drawer.close();
    }
  }

  toggleTheme(): void {
    this.theme.toggle();
  }

  async logout(): Promise<void> {
    await this.logoutService.logout({ reason: 'manual' });
  }
}
