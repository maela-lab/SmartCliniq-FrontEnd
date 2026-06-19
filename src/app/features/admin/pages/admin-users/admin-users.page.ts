import { DatePipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  OnInit,
  computed,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { finalize } from 'rxjs';

import { Sexe, SEXE_OPTIONS } from '@core/models/sexe.models';
import {
  ADMIN_ROLE_LABELS,
  AdminUserRoleFilter,
  UtilisateurAdminDto,
} from '@core/models/admin-users.models';
import { UserRole } from '@core/models/auth.models';
import { icons } from '@core/icons/fontawesome.icons';
import { AuthService } from '@core/services/auth/auth.service';
import { AdminUsersService } from '@features/admin/services/admin-users.service';
import { ToastService } from '@shared/components/toast/toast.service';

type DialogMode = 'create-medecin' | 'create-admin' | 'edit' | null;

@Component({
  selector: 'app-admin-users-page',
  imports: [DatePipe, FaIconComponent, ReactiveFormsModule],
  templateUrl: './admin-users.page.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdminUsersPage implements OnInit {
  private readonly adminUsersService = inject(AdminUsersService);
  private readonly authService = inject(AuthService);
  private readonly toastService = inject(ToastService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly icons = icons;
  protected readonly UserRole = UserRole;
  protected readonly sexeOptions = SEXE_OPTIONS;
  protected readonly roleLabels = ADMIN_ROLE_LABELS;
  protected readonly roleFilters: { label: string; value: AdminUserRoleFilter }[] = [
    { label: 'Tous', value: 'all' },
    { label: 'Patients', value: UserRole.Patient },
    { label: 'Médecins', value: UserRole.Medecin },
    { label: 'Admins', value: UserRole.Admin },
  ];

  protected readonly isLoading = signal(true);
  protected readonly isSubmitting = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly users = signal<UtilisateurAdminDto[]>([]);
  protected readonly roleFilter = signal<AdminUserRoleFilter>('all');
  protected readonly search = signal('');
  protected readonly dialogMode = signal<DialogMode>(null);
  protected readonly editingUser = signal<UtilisateurAdminDto | null>(null);
  protected readonly actionUserId = signal<string | null>(null);

  protected readonly createMedecinForm = new FormGroup({
    nom: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.minLength(2)] }),
    prenom: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.minLength(2)] }),
    email: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.email] }),
    telephone: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.pattern(/^(\+33|0)[1-9](\d{2}){4}$/)],
    }),
    mot_de_passe: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.minLength(8)],
    }),
    specialite: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    sexe: new FormControl<Sexe | ''>('', {
      nonNullable: true,
      validators: [Validators.required],
    }),
  });

  protected readonly createAdminForm = new FormGroup({
    nom: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.minLength(2)] }),
    prenom: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.minLength(2)] }),
    email: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.email] }),
    telephone: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.pattern(/^(\+33|0)[1-9](\d{2}){4}$/)],
    }),
    mot_de_passe: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.minLength(8)],
    }),
  });

  protected readonly editForm = new FormGroup({
    nom: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.minLength(2)] }),
    prenom: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.minLength(2)] }),
    email: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.email] }),
    telephone: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    specialite: new FormControl('', { nonNullable: true }),
    numero_ordre: new FormControl('', { nonNullable: true }),
    birthday: new FormControl('', { nonNullable: true }),
    sexe: new FormControl<Sexe | ''>('', { nonNullable: true }),
  });

  protected readonly filteredUsers = computed(() => {
    const query = this.search().trim().toLowerCase();
    const role = this.roleFilter();
    return this.users().filter((user) => {
      const matchRole = role === 'all' || user.role === role;
      if (!matchRole) return false;
      if (!query) return true;
      const haystack = [
        user.nom,
        user.prenom,
        user.email,
        user.telephone,
        user.specialite ?? '',
        user.numero_ordre ?? '',
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(query);
    });
  });

  protected readonly stats = computed(() => {
    const list = this.users();
    return {
      total: list.length,
      patients: list.filter((u) => u.role === UserRole.Patient).length,
      medecins: list.filter((u) => u.role === UserRole.Medecin).length,
      admins: list.filter((u) => u.role === UserRole.Admin).length,
      inactive: list.filter((u) => !u.is_active).length,
    };
  });

  ngOnInit(): void {
    this.loadUsers();
  }

  protected setRoleFilter(value: AdminUserRoleFilter): void {
    this.roleFilter.set(value);
  }

  protected openCreateMedecin(): void {
    this.createMedecinForm.reset();
    this.dialogMode.set('create-medecin');
  }

  protected openCreateAdmin(): void {
    this.createAdminForm.reset();
    this.dialogMode.set('create-admin');
  }

  protected openEdit(user: UtilisateurAdminDto): void {
    this.editingUser.set(user);
    this.editForm.reset({
      nom: user.nom,
      prenom: user.prenom,
      email: user.email,
      telephone: user.telephone,
      specialite: user.specialite ?? '',
      numero_ordre: user.numero_ordre ?? '',
      birthday: user.birthday ?? '',
      sexe: user.sexe ?? '',
    });
    this.dialogMode.set('edit');
  }

  protected closeDialog(): void {
    this.dialogMode.set(null);
    this.editingUser.set(null);
  }

  protected submitCreateMedecin(): void {
    this.createMedecinForm.markAllAsTouched();
    if (this.createMedecinForm.invalid) return;

    const v = this.createMedecinForm.getRawValue();
    const { sexe, ...rest } = v;
    if (!sexe) {
      return;
    }
    this.isSubmitting.set(true);
    this.adminUsersService
      .createMedecin({
        ...rest,
        sexe,
        email: v.email.trim().toLowerCase(),
        telephone: v.telephone.replace(/\s/g, ''),
      })
      .pipe(
        finalize(() => this.isSubmitting.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (created) => {
          this.users.update((items) => [created, ...items]);
          this.closeDialog();
          this.toastService.success('Médecin créé avec succès.');
        },
        error: (err: Error) => this.toastService.error(err.message),
      });
  }

  protected submitCreateAdmin(): void {
    this.createAdminForm.markAllAsTouched();
    if (this.createAdminForm.invalid) return;

    const v = this.createAdminForm.getRawValue();
    this.isSubmitting.set(true);
    this.adminUsersService
      .createAdmin({
        ...v,
        email: v.email.trim().toLowerCase(),
        telephone: v.telephone.replace(/\s/g, ''),
      })
      .pipe(
        finalize(() => this.isSubmitting.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (created) => {
          this.users.update((items) => [created, ...items]);
          this.closeDialog();
          this.toastService.success('Administrateur créé avec succès.');
        },
        error: (err: Error) => this.toastService.error(err.message),
      });
  }

  protected submitEdit(): void {
    const user = this.editingUser();
    if (!user) return;

    this.editForm.markAllAsTouched();
    if (this.editForm.invalid) return;

    const v = this.editForm.getRawValue();
    const body: Record<string, string> = {
      nom: v.nom.trim(),
      prenom: v.prenom.trim(),
      email: v.email.trim().toLowerCase(),
      telephone: v.telephone.replace(/\s/g, ''),
    };

    if (user.role === UserRole.Medecin) {
      body['specialite'] = v.specialite.trim();
      body['numero_ordre'] = v.numero_ordre.trim();
    }
    if (user.role === UserRole.Patient && v.birthday) {
      body['birthday'] = v.birthday;
    }
    if (
      (user.role === UserRole.Patient || user.role === UserRole.Medecin) &&
      v.sexe
    ) {
      body['sexe'] = v.sexe;
    }

    this.isSubmitting.set(true);
    this.adminUsersService
      .updateUser(user.id, body)
      .pipe(
        finalize(() => this.isSubmitting.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (updated) => {
          this.users.update((items) => items.map((u) => (u.id === updated.id ? updated : u)));
          this.closeDialog();
          this.toastService.success('Utilisateur mis à jour.');
        },
        error: (err: Error) => this.toastService.error(err.message),
      });
  }

  protected toggleUser(user: UtilisateurAdminDto): void {
    if (this.isCurrentUser(user)) {
      this.toastService.warning('Vous ne pouvez pas désactiver votre propre compte.');
      return;
    }

    this.actionUserId.set(user.id);
    this.adminUsersService
      .toggleUser(user.id)
      .pipe(
        finalize(() => this.actionUserId.set(null)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (updated) => {
          this.users.update((items) => items.map((u) => (u.id === updated.id ? updated : u)));
          this.toastService.success(
            updated.is_active ? 'Compte réactivé.' : 'Compte désactivé.',
          );
        },
        error: (err: Error) => this.toastService.error(err.message),
      });
  }

  protected deleteUser(user: UtilisateurAdminDto): void {
    if (this.isCurrentUser(user)) {
      this.toastService.warning('Vous ne pouvez pas supprimer votre propre compte.');
      return;
    }

    const confirmed = confirm(
      `Supprimer définitivement ${user.prenom} ${user.nom} ? Cette action est irréversible.`,
    );
    if (!confirmed) return;

    this.actionUserId.set(user.id);
    this.adminUsersService
      .deleteUser(user.id)
      .pipe(
        finalize(() => this.actionUserId.set(null)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: () => {
          this.users.update((items) => items.filter((u) => u.id !== user.id));
          this.toastService.success('Utilisateur supprimé.');
        },
        error: (err: Error) => this.toastService.error(err.message),
      });
  }

  protected initials(user: UtilisateurAdminDto): string {
    return `${user.prenom.charAt(0)}${user.nom.charAt(0)}`.toUpperCase();
  }

  protected isCurrentUser(user: UtilisateurAdminDto): boolean {
    return this.authService.getCurrentUser()?.email === user.email;
  }

  protected refresh(): void {
    this.loadUsers();
  }

  private loadUsers(): void {
    this.isLoading.set(true);
    this.error.set(null);
    this.adminUsersService
      .listUsers({ limit: 500 })
      .pipe(
        finalize(() => this.isLoading.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (res) => this.users.set(res.users ?? []),
        error: (err: Error) => this.error.set(err.message),
      });
  }
}
