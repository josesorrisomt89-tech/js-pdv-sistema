import { ChangeDetectionStrategy, Component, output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'ClientLoginModal',
  standalone: true,
  template: `<!-- Client Login Not Implemented -->`,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, FormsModule],
})
export class ClientLoginModalComponent {
  close = output<void>();
}
