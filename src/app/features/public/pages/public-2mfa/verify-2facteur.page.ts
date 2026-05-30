import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import type { IconDefinition } from '@fortawesome/fontawesome-svg-core';
import { finalize } from 'rxjs';

import { icons } from '@core/icons/fontawesome.icons';
import { UserRole } from '@core/models/auth.models';
import { AuthService } from '@core/services/auth/auth.service';
import { ToastService } from '@shared/components/toast/toast.service';

interface TwoFactorPortalFeature {
  icon: IconDefinition;
  title: string;
  description: string;
}

interface TwoFactorPortalView {
  badgeIcon: IconDefinition;
  badgeLabel: string;
  title: string;
  description: string;
  features: TwoFactorPortalFeature[];
  submitIcon: IconDefinition;
  loginRoute: string;
}

@Component({
  selector: 'app-verify-2facteur-page',
  imports: [ReactiveFormsModule, FaIconComponent, RouterLink],
  templateUrl: './verify-2facteur.page.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Verify2FacteurPage {
  private readonly authService = inject(AuthService);
  private readonly toastService = inject(ToastService);
  private readonly route = inject(ActivatedRoute);

  protected readonly icons = icons;
  protected readonly isSubmitting = signal(false);
  protected readonly isResending = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly role = signal<UserRole>(this.resolveRole());

  protected readonly portalView = computed(() => this.buildPortalView(this.role()));

  protected readonly verifyForm = new FormGroup({
    code: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.minLength(8), Validators.maxLength(8)],
    }),
  });

  protected onSubmit(): void {
    this.verifyForm.markAllAsTouched();
    this.errorMessage.set(null);

    if (this.verifyForm.invalid) {
      return;
    }

    this.isSubmitting.set(true);
    const { code } = this.verifyForm.getRawValue();

    this.authService
      .verifyTwoFactorLogin(code)
      .pipe(finalize(() => this.isSubmitting.set(false)))
      .subscribe({
        next: (user) => {
          this.toastService.success('Connexion réussie.');
          this.authService.navigateToRoleHome(user.role);
        },
        error: (error: Error) => {
          if (this.authService.redirectPortalMismatch(error)) {
            return;
          }

          this.errorMessage.set(error.message);
          this.toastService.error(error.message);
        },
      });
  }

  protected onResendCode(): void {
    this.errorMessage.set(null);
    this.isResending.set(true);

    this.authService
      .resendTwoFactorCode()
      .pipe(finalize(() => this.isResending.set(false)))
      .subscribe({
        next: (message) => {
          this.verifyForm.controls.code.reset();
          this.toastService.success(message);
        },
        error: (error: Error) => {
          if (this.authService.redirectPortalMismatch(error)) {
            return;
          }

          this.errorMessage.set(error.message);
          this.toastService.error(error.message);
        },
      });
  }

  private resolveRole(): UserRole {
    const fromContext = this.authService.getTwoFactorExpectedRole();
    if (fromContext) {
      return fromContext;
    }

    const fromQuery = this.route.snapshot.queryParamMap.get('role');
    if (fromQuery && Object.values(UserRole).includes(fromQuery as UserRole)) {
      return fromQuery as UserRole;
    }

    return UserRole.Patient;
  }

  private buildPortalView(role: UserRole): TwoFactorPortalView {
    switch (role) {
      case UserRole.Admin:
        return {
          badgeIcon: icons.gear,
          badgeLabel: 'Espace administrateur',
          title: 'Vérification de votre accès administrateur',
          description:
            'Saisissez le code reçu par e-mail pour finaliser votre connexion au portail d\'administration SmartCliniq+.',
          features: [
            {
              icon: icons.gear,
              title: 'Gestion du centre',
              description: 'Paramètres, horaires et configuration générale.',
            },
            {
              icon: icons.user,
              title: 'Équipe et utilisateurs',
              description: 'Administrez les comptes médecins et du personnel.',
            },
            {
              icon: icons.calendarDays,
              title: 'Suivi de l\'activité',
              description: 'Consultez les rendez-vous et indicateurs du centre.',
            },
          ],
          submitIcon: icons.gear,
          loginRoute: '/auth/portail/administration',
        };
      case UserRole.Medecin:
        return {
          badgeIcon: icons.userDoctor,
          badgeLabel: 'Espace médecin',
          title: 'Vérification de votre accès praticien',
          description:
            'Saisissez le code reçu par e-mail pour finaliser votre connexion à l\'espace médecin SmartCliniq+.',
          features: [
            {
              icon: icons.calendarDays,
              title: 'Agenda médical',
              description: 'Visualisez et organisez vos rendez-vous du jour.',
            },
            {
              icon: icons.fileMedical,
              title: 'Dossiers patients',
              description: 'Accédez aux informations et historiques de consultation.',
            },
            {
              icon: icons.stethoscope,
              title: 'Suivi des consultations',
              description: 'Enregistrez vos comptes-rendus et prescriptions.',
            },
          ],
          submitIcon: icons.userDoctor,
          loginRoute: '/auth/portail/medecin',
        };
      default:
        return {
          badgeIcon: icons.user,
          badgeLabel: 'Espace patient',
          title: 'Vérification de votre accès patient',
          description:
            'Saisissez le code reçu par e-mail pour finaliser votre connexion à votre espace santé SmartCliniq+.',
          features: [
            {
              icon: icons.calendarCheck,
              title: 'Rendez-vous',
              description: 'Consultez et gérez vos prochains rendez-vous.',
            },
            {
              icon: icons.fileMedical,
              title: 'Dossier médical',
              description: 'Accédez à votre historique de consultations.',
            },
            {
              icon: icons.bell,
              title: 'Notifications',
              description: 'Recevez les rappels et messages importants.',
            },
          ],
          submitIcon: icons.user,
          loginRoute: '/auth/connexion',
        };
    }
  }
}
