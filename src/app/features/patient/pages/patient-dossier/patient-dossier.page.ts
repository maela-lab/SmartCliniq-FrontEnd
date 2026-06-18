import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';

import { icons } from '@core/icons/fontawesome.icons';
import { UtilisateurDto } from '@core/models/auth.models';
import { AuthService } from '@core/services/auth/auth.service';
import { MedicalRecordService } from '@core/services/dossier-medical/medical-record.service';
import { AnamnesisDto, ClinicalNoteDto, MedicalFileDto, PatientVisitDto, MedicalRecordDto } from '@core/models/medical-record.models';

interface PatientInfoItem {
    label: string;
    value: string;
}

@Component({
    selector: 'app-patient-dossier-page',
    imports: [FaIconComponent],
    templateUrl: './patient-dossier.page.html',
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PatientDossierPage {
    private readonly authService = inject(AuthService);
    private readonly medicalRecordService = inject(MedicalRecordService);
    private readonly destroyRef = inject(DestroyRef);
    protected readonly medicalRecord = signal<MedicalRecordDto | null>(null);
    protected readonly icons = icons;

    // Signals for loading states
    protected readonly isLoading = signal(false);
    protected readonly error = signal<string | null>(null);

    // User
    protected readonly user = signal<UtilisateurDto | null>(this.authService.getCurrentUser());
    protected readonly userInitials = computed(() => {
        const currentUser = this.user();
        return currentUser ? `${currentUser.prenom.charAt(0)}${currentUser.nom.charAt(0)}` : 'PT';
    });

    // Medical data
    protected readonly anamnesis = signal<AnamnesisDto | null>(null);
    protected readonly futureVisits = signal<PatientVisitDto[]>([]);
    protected readonly medicalFiles = signal<MedicalFileDto[]>([]);
    protected readonly notes = signal<ClinicalNoteDto[]>([]);

    protected readonly generalInformation = computed<PatientInfoItem[]>(() => {
        const currentUser = this.user();
        return [
            { label: 'Date de naissance', value: currentUser?.birthday ?? '23.07.1994' },
            { label: 'Adresse', value: 'Lviv, Chornovola street, 67' },
            {
                label: 'Date d’inscription',
                value: currentUser
                    ? new Date(currentUser.created_at).toLocaleDateString('fr-FR', {
                        day: '2-digit',
                        month: 'long',
                        year: 'numeric',
                    })
                    : 'En cours de chargement',
            },
        ];
    });

    protected readonly anamnesisItems = computed<PatientInfoItem[]>(() => {
        const record = this.medicalRecord();

        if (!record) {
            return [];
        }

        return [
            {
                label: 'Allergies',
                value: record.allergies.join(', ') || 'Non renseigné'
            },
            {
                label: 'Maladies chroniques',
                value: record.chronic_diseases.join(', ') || 'Non renseigné'
            },
            {
                label: 'Groupe sanguin',
                value: record.blood_type ?? 'Non renseigné'
            },
            {
                label: 'Historique médical',
                value: record.medical_history.join(', ') || 'Non renseigné'
            },
            {
                label: 'Traitements',
                value: record.traitments.join(', ') || 'Non renseigné'
            },
            {
                label: 'Antécédents',
                value: record.antecedents.join(', ') || 'Non renseigné'
            }
        ];
    });

    constructor() {
        this.loadMedicalData();
    }

    private loadMedicalData(): void {
        this.isLoading.set(true);
        this.error.set(null);

        // Load user from auth service
        this.authService
            .getMe()
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe({
                next: (me) => this.user.set(me),
                error: (err) => {
                    console.error('Error loading user:', err);
                    this.error.set('Erreur lors du chargement de l\'utilisateur');
                },
            });
        
        
        // const patientId = this.user()?.id;
        // this.isLoading.set(true);
        // this.error.set(null);

        // this.medicalRecordService
        //     .getMedicalRecord(patientId)
        //     .pipe(takeUntilDestroyed(this.destroyRef))
        //     .subscribe({
        //         next: (record: MedicalRecordDto) => {
        //             this.medicalRecord.set(record);
        //             this.isLoading.set(false);
        //         },
        //         error: (err) => {
        //             console.error('Error loading medical record:', err);
        //             this.error.set('Erreur lors du chargement du dossier médical');
        //             this.isLoading.set(false);
        //         }
        //     });

        // Load future visits
        this.medicalRecordService
            .getFutureVisits()
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe({
                next: (visits) => this.futureVisits.set(visits),
                error: (err) => {
                    console.error('Error loading visits:', err);
                },
            });

        // Load medical files
        this.medicalRecordService
            .getMedicalFiles()
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe({
                next: (files) => this.medicalFiles.set(files),
                error: (err) => {
                    console.error('Error loading medical files:', err);
                },
            });

        // Load clinical notes
        this.medicalRecordService
            .getClinicalNotes()
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe({
                next: (notes) => this.notes.set(notes),
                error: (err) => {
                    console.error('Error loading clinical notes:', err);
                },
                complete: () => this.isLoading.set(false),
            });
    }

    protected downloadFile(fileId: string, fileName: string): void {
        this.medicalRecordService
            .downloadFile(fileId)
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe({
                next: (blob) => this.triggerDownload(blob, fileName),
                error: (err) => {
                    console.error('Error downloading file:', err);
                    this.error.set('Erreur lors du téléchargement du fichier');
                },
            });
    }

    protected downloadNote(noteId: string, title: string): void {
        this.medicalRecordService
            .downloadNote(noteId)
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe({
                next: (blob) => this.triggerDownload(blob, `${title}.pdf`),
                error: (err) => {
                    console.error('Error downloading note:', err);
                    this.error.set('Erreur lors du téléchargement de la note');
                },
            });
    }

    private triggerDownload(blob: Blob, fileName: string): void {
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = fileName;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        window.URL.revokeObjectURL(url);
    }

    protected formatFileSize(bytes: number): string {
        if (bytes < 1024) {
            return `${bytes} B`;
        }
        if (bytes < 1024 * 1024) {
            return `${(bytes / 1024).toFixed(1)} ko`;
        }
        return `${(bytes / (1024 * 1024)).toFixed(1)} Mo`;
    }

    protected getVisitStatusBadgeClass(status: string): string {
        switch (status) {
            case 'completed':
                return 'bg-[#d6efff] text-[#0f78bb]';
            case 'scheduled':
                return 'bg-[#d6efff] text-[#0f78bb]';
            case 'cancelled':
                return 'bg-[#ffd6d6] text-[#ff6b6b]';
            default:
                return 'bg-[#d6efff] text-[#0f78bb]';
        }
    }

    protected formatVisitStatus(status: string): string {
        switch (status) {
            case 'completed':
                return 'Terminée';
            case 'scheduled':
                return 'Planifiée';
            case 'cancelled':
                return 'Annulée';
            default:
                return status;
        }
    }
}
