import { Injectable, computed, inject, signal } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { catchError, map, tap } from 'rxjs/operators';
import { Observable, throwError } from 'rxjs';


import { environment } from '@environments/environment';
import { AvailabilityFormData, TimeSlot } from '../models/availability.models';

interface TimeSlotResponseDto {
    id: string;
    date: string;
    start_time: string;
    end_time: string;
    is_available: boolean;
    created_at: string;
}

interface CreateTimeSlotRequestDto {
    date: string;
    start_time: string;
    end_time: string;
}

@Injectable({
    providedIn: 'root',
})
export class AvailabilityService {
    private readonly http = inject(HttpClient);
    private readonly apiUrl = `${environment.API_URL}/availability`;
    private readonly timeSlots = signal<TimeSlot[]>([]);

    readonly slots = computed(() => this.timeSlots());

    readonly slotsByDate = computed(() => {
        const slots = this.timeSlots();
        const grouped: { [key: string]: TimeSlot[] } = {};

        slots.forEach((slot) => {
            if (!grouped[slot.date]) {
                grouped[slot.date] = [];
            }
            grouped[slot.date].push(slot);
        });

        return grouped;
    });

    loadTimeSlots(): Observable<TimeSlot[]> {
        return this.http.get<TimeSlotResponseDto[]>(`${this.apiUrl}`).pipe(
            tap((response) => {
                const slots = response.map((dto) => this.dtoToTimeSlot(dto));
                this.timeSlots.set(slots);
            }),
            map(() => this.timeSlots()),
            catchError((error) => this.handleError(error, 'Erreur lors du chargement des créneaux')),
        );
    }

    createTimeSlot(data: AvailabilityFormData): Observable<TimeSlot> {
        const payload: CreateTimeSlotRequestDto = {
            date: data.date,
            start_time: data.startTime,
            end_time: data.endTime,
        };

        return this.http.post<TimeSlotResponseDto>(`${this.apiUrl}`, payload).pipe(
            tap((response) => {
                const newSlot = this.dtoToTimeSlot(response);
                this.timeSlots.update((slots) => [...slots, newSlot]);
            }),
            map((response) => this.dtoToTimeSlot(response)),
            catchError((error) => this.handleError(error, 'Erreur lors de la création du créneau')),
        );
    }

    updateTimeSlot(id: string, data: AvailabilityFormData): Observable<TimeSlot> {
        const payload: CreateTimeSlotRequestDto = {
            date: data.date,
            start_time: data.startTime,
            end_time: data.endTime,
        };

        return this.http.put<TimeSlotResponseDto>(`${this.apiUrl}/${id}`, payload).pipe(
            tap((response) => {
                const updatedSlot = this.dtoToTimeSlot(response);
                this.timeSlots.update((slots) =>
                    slots.map((s) => (s.id === id ? updatedSlot : s)),
                );
            }),
            map((response) => this.dtoToTimeSlot(response)),
            catchError((error) => this.handleError(error, 'Erreur lors de la mise à jour du créneau')),
        );
    }

    deleteTimeSlot(id: string): Observable<void> {
        return this.http.delete<void>(`${this.apiUrl}/${id}`).pipe(
            tap(() => {
                this.timeSlots.update((slots) => slots.filter((s) => s.id !== id));
            }),
            catchError((error) => this.handleError(error, 'Erreur lors de la suppression du créneau')),
        );
    }

    private dtoToTimeSlot(dto: TimeSlotResponseDto): TimeSlot {
        return {
            id: dto.id,
            date: dto.date,
            startTime: dto.start_time,
            endTime: dto.end_time,
            isAvailable: dto.is_available,
            createdAt: new Date(dto.created_at),
        };
    }

    private handleError(error: unknown, message: string): Observable<never> {
        console.error(message, error);

        if (error instanceof HttpErrorResponse) {
            const errorMessage = error.error?.message || message;
            return throwError(() => new Error(errorMessage));
        }

        return throwError(() => new Error(message));
    }
}
