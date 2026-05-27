import { FaIconLibrary } from '@fortawesome/angular-fontawesome';
import {
  faArrowLeft,
  faBell,
  faBook,
  faCalendarCheck,
  faCalendarDays,
  faComment,
  faEnvelope,
  faFileMedical,
  faGear,
  faGrip,
  faLock,
  faMagnifyingGlass,
  faPlus,
  faRightFromBracket,
  faStethoscope,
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
  grip: faGrip,
  calendarDays: faCalendarDays,
  comment: faComment,
  stethoscope: faStethoscope,
  book: faBook,
  gear: faGear,
  magnifyingGlass: faMagnifyingGlass,
  plus: faPlus,
  rightFromBracket: faRightFromBracket,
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
    faGrip,
    faCalendarDays,
    faComment,
    faStethoscope,
    faBook,
    faGear,
    faMagnifyingGlass,
    faPlus,
    faRightFromBracket,
  );
}
