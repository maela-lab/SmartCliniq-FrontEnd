/** Utilitaires partagés pour les créneaux (format API + validation locale). */

export interface CreneauSlotRef {
  id?: string;
  date_creneau: string;
  heure_debut: string;
  heure_fin: string;
}

export function localTodayDateString(): string {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, '0');
  const day = String(today.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/** Normalise une saisie time (09:00:00 → 09:00) pour l'API. */
export function normalizeTimeValue(value: string): string {
  const trimmed = value.trim();
  const match = trimmed.match(/^(\d{1,2}):(\d{2})(?::\d{2})?$/);
  if (!match) {
    return trimmed;
  }

  const hours = match[1].padStart(2, '0');
  const minutes = match[2];
  return `${hours}:${minutes}`;
}

function timeToMinutes(value: string): number {
  const [hours, minutes] = normalizeTimeValue(value).split(':').map(Number);
  return hours * 60 + minutes;
}

function minutesToTime(minutes: number): string {
  const bounded = Math.min(Math.max(minutes, 0), 23 * 60 + 59);
  const hours = Math.floor(bounded / 60);
  const mins = bounded % 60;
  return `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}`;
}

function slotsOverlap(
  startA: number,
  endA: number,
  startB: number,
  endB: number,
): boolean {
  return startA < endB && endA > startB;
}

export function suggestedNextSlotForDate(
  date: string,
  existingSlots: CreneauSlotRef[],
): { date: string; startTime: string; endTime: string } {
  const today = localTodayDateString();
  const slotsOnDate = existingSlots
    .filter((slot) => slot.date_creneau === date)
    .sort((a, b) => a.heure_debut.localeCompare(b.heure_debut));

  let startMinutes =
    date > today
      ? timeToMinutes('09:00')
      : timeToMinutes(defaultSlotTimesForDate(date).startTime);

  for (let attempt = 0; attempt < 24; attempt += 1) {
    const endMinutes = startMinutes + 60;
    if (endMinutes > 24 * 60) {
      break;
    }

    const startTime = minutesToTime(startMinutes);
    const endTime = minutesToTime(endMinutes);

    const hasConflict = slotsOnDate.some((slot) =>
      slotsOverlap(
        startMinutes,
        endMinutes,
        timeToMinutes(slot.heure_debut),
        timeToMinutes(slot.heure_fin),
      ),
    );

    const isPast = date === today && isSlotStartInPast(date, startTime);

    if (!hasConflict && !isPast) {
      return { date, startTime, endTime };
    }

    const nextStart = slotsOnDate
      .filter((slot) =>
        slotsOverlap(
          startMinutes,
          endMinutes,
          timeToMinutes(slot.heure_debut),
          timeToMinutes(slot.heure_fin),
        ),
      )
      .reduce((maxEnd, slot) => Math.max(maxEnd, timeToMinutes(slot.heure_fin)), startMinutes + 60);

    startMinutes = Math.max(nextStart, startMinutes + 60);
  }

  if (date >= today) {
    return { date, startTime: '09:00', endTime: '10:00' };
  }

  const tomorrow = new Date(`${date}T00:00:00`);
  tomorrow.setDate(tomorrow.getDate() + 1);
  const nextDate = localTodayDateStringFromDate(tomorrow);
  return suggestedNextSlotForDate(nextDate, existingSlots);
}

function localTodayDateStringFromDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function suggestedNewSlotDefaults(
  existingSlots: CreneauSlotRef[] = [],
): { date: string; startTime: string; endTime: string } {
  const today = localTodayDateString();
  return suggestedNextSlotForDate(today, existingSlots);
}

export function defaultSlotTimesForDate(date: string): { startTime: string; endTime: string } {
  const today = localTodayDateString();
  if (date > today) {
    return { startTime: '09:00', endTime: '10:00' };
  }

  const now = new Date();
  const nextSlot = new Date(now);
  nextSlot.setMinutes(0, 0, 0);
  nextSlot.setHours(nextSlot.getHours() + 1);

  if (nextSlot.getHours() >= 23) {
    return { startTime: '09:00', endTime: '10:00' };
  }

  const startTime = `${String(nextSlot.getHours()).padStart(2, '0')}:00`;
  const endTime = `${String(nextSlot.getHours() + 1).padStart(2, '0')}:00`;
  return { startTime, endTime };
}

export function isSlotStartInPast(date: string, startTime: string): boolean {
  const normalized = normalizeTimeValue(startTime);
  const slotStart = new Date(`${date}T${normalized}:00`);
  return slotStart.getTime() <= Date.now();
}

export function toCreateCreneauPayload(form: {
  date: string;
  startTime: string;
  endTime: string;
}): { date_creneau: string; heure_debut: string; heure_fin: string } {
  return {
    date_creneau: form.date,
    heure_debut: normalizeTimeValue(form.startTime),
    heure_fin: normalizeTimeValue(form.endTime),
  };
}

export function findCreneauOverlap(
  form: { date: string; startTime: string; endTime: string },
  existingSlots: CreneauSlotRef[],
  excludeSlotId?: string,
): boolean {
  const start = timeToMinutes(form.startTime);
  const end = timeToMinutes(form.endTime);

  return existingSlots
    .filter((slot) => slot.date_creneau === form.date)
    .filter((slot) => !excludeSlotId || slot.id !== excludeSlotId)
    .some((slot) =>
      slotsOverlap(start, end, timeToMinutes(slot.heure_debut), timeToMinutes(slot.heure_fin)),
    );
}

export function validateCreneauForm(
  form: {
    date: string;
    startTime: string;
    endTime: string;
  },
  existingSlots: CreneauSlotRef[] = [],
  excludeSlotId?: string,
): string | null {
  const start = normalizeTimeValue(form.startTime);
  const end = normalizeTimeValue(form.endTime);

  if (!/^\d{2}:\d{2}$/.test(start) || !/^\d{2}:\d{2}$/.test(end)) {
    return 'Format horaire invalide (HH:MM attendu).';
  }

  if (start >= end) {
    return "L'heure de fin doit être après l'heure de début.";
  }

  const today = localTodayDateString();
  if (form.date < today) {
    return 'La date ne peut pas être dans le passé.';
  }

  if (form.date === today && isSlotStartInPast(form.date, start)) {
    return "L'heure de début doit être dans le futur pour un créneau aujourd'hui.";
  }

  if (findCreneauOverlap({ ...form, startTime: start, endTime: end }, existingSlots, excludeSlotId)) {
    return 'Ce créneau chevauche un créneau existant sur cette date.';
  }

  return null;
}
