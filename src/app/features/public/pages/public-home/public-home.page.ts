import { NgOptimizedImage } from '@angular/common';
import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';

import { icons } from '@core/icons/fontawesome.icons';

@Component({
  selector: 'app-public-home-page',
  imports: [RouterLink, FaIconComponent, NgOptimizedImage],
  templateUrl: './public-home.page.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PublicHomePage {
  protected readonly icons = icons;
  
}
