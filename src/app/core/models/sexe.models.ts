export enum Sexe {
  Masculin = 'MASCULIN',
  Feminin = 'FEMININ',
  Autre = 'AUTRE',
}

export const SEXE_OPTIONS: ReadonlyArray<{ value: Sexe; label: string }> = [
  { value: Sexe.Masculin, label: 'Masculin' },
  { value: Sexe.Feminin, label: 'Féminin' },
  { value: Sexe.Autre, label: 'Autre' },
];

export const SEXE_LABELS: Record<Sexe, string> = {
  [Sexe.Masculin]: 'Masculin',
  [Sexe.Feminin]: 'Féminin',
  [Sexe.Autre]: 'Autre',
};

export function formatSexe(value?: Sexe | string | null): string {
  if (!value) {
    return 'Non renseigné';
  }
  return SEXE_LABELS[value as Sexe] ?? String(value);
}
