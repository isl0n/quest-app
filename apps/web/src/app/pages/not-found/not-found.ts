import { Component } from '@angular/core';
import { QaNotFoundBlockComponent } from '@quest-app/web-ui';

@Component({
  selector: 'qa-not-found',
  standalone: true,
  imports: [QaNotFoundBlockComponent],
  templateUrl: './not-found.html'
})
export class NotFound {}
