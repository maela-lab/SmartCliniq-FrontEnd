import { FaIconLibrary } from '@fortawesome/angular-fontawesome';
import {
  faArrowLeft,
  faBell,
  faCalendarCheck,
  faEnvelope,
  faFileMedical,
  faLock,
  faUser,
  faUserDoctor,
} from '@fortawesome/free-solid-svg-icons';
import type { IconDefinition } from '@fortawesome/fontawesome-svg-core';

export const icons = {
  user: faUser,
  userDoctor: faUserDoctor,
  arrowLeft: faArrowLeft,
  envelope: faEnvelope,
  lock: faLock,
  calendarCheck: faCalendarCheck,
  fileMedical: faFileMedical,
  bell: faBell,
} satisfies Record<string, IconDefinition>;

export function registerFontAwesomeIcons(library: FaIconLibrary): void {
  library.addIcons(
    faUser,
    faUserDoctor,
    faArrowLeft,
    faEnvelope,
    faLock,
    faCalendarCheck,
    faFileMedical,
    faBell,
  );
}
