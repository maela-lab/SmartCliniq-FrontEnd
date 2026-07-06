import { IconDefinition } from "@fortawesome/fontawesome-svg-core";

export interface PatientNavItem {
  label: string;
  icon: IconDefinition;
  showOnMobile?: boolean;
  route?: string;
  exact?: boolean;
}
