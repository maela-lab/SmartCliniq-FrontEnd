import { ChangeDetectionStrategy, Component } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';

import { icons } from '@core/icons/fontawesome.icons';

@Component({
  selector: 'app-public-login-page',
  imports: [ReactiveFormsModule, RouterLink, FaIconComponent],
  templateUrl: './public-login.page.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PublicLoginPage {
  protected readonly icons = icons;

  protected readonly loginForm = new FormGroup({
    email: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.email],
    }),
    password: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.minLength(8)],
    }),
    rememberMe: new FormControl(false, { nonNullable: true }),
  });

  protected onSubmit(): void {
    this.loginForm.markAllAsTouched();
    if (this.loginForm.invalid) {
      return;
    }
    // Phase 1 : authentification patient a brancher en phase suivante.
    console.log('Connexion patient (mock):', this.loginForm.getRawValue());
  }
}
