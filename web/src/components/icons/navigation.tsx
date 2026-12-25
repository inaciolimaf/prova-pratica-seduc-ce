import { Icon, type IconProps } from "./base";

/** Primeiros passos: a path of steps with a flag at its end. */
export function StartIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M5 20c2-3 4-4 7-4s5-2 5-5" />
      <path d="M17 11V3.5l3.5 1.8L17 7" />
      <circle cx="5" cy="20" r="1" />
    </Icon>
  );
}

/** Como funciona: the edital, an open booklet. */
export function GuideIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M3.5 5.5c3-1 5.5-.8 8.5 1 3-1.8 5.5-2 8.5-1v13c-3-1-5.5-.8-8.5 1-3-1.8-5.5-2-8.5-1z" />
      <path d="M12 6.5v13" />
    </Icon>
  );
}

/** Temas: the draw balls. */
export function ThemesIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <circle cx="7.5" cy="8" r="3.5" />
      <circle cx="16.5" cy="8" r="3.5" />
      <circle cx="12" cy="16" r="3.5" />
    </Icon>
  );
}

/** Simulado: the whiteboard on its stand. */
export function RehearsalIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <rect x="3" y="3.5" width="18" height="12" rx="1" />
      <path d="M7 19.5l2-4M17 19.5l-2-4M12 15.5v5" />
      <path d="M6.5 8.5c1.5-1 3-1 4.5 0s3 1 4.5 0" />
    </Icon>
  );
}

/** Treinos: the voice, a microphone. */
export function DrillsIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <rect x="9" y="3" width="6" height="11" rx="3" />
      <path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21" />
    </Icon>
  );
}

/** Histórico: the examiners' past score sheets. */
export function HistoryIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M4 12a8 8 0 1 0 2.4-5.7L4 8.5" />
      <path d="M4 4v4.5h4.5M12 8v4l3 2" />
    </Icon>
  );
}

/** Minha conta. */
export function AccountIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <circle cx="12" cy="8.5" r="3.5" />
      <path d="M5 20c1-3.5 3.8-5 7-5s6 1.5 7 5" />
    </Icon>
  );
}

/** Usuários (the admin's list). */
export function UsersIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <circle cx="9" cy="9" r="3" />
      <path d="M3.5 19c.8-3 3-4.5 5.5-4.5s4.7 1.5 5.5 4.5" />
      <path d="M15.5 6.5a3 3 0 0 1 0 5.5M17 14.8c1.8.5 3 1.9 3.5 4.2" />
    </Icon>
  );
}

/** Sair. */
export function SignOutIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M14 4.5H6.5a1 1 0 0 0-1 1v13a1 1 0 0 0 1 1H14" />
      <path d="M10.5 12h10M17 8.5l3.5 3.5-3.5 3.5" />
    </Icon>
  );
}

export function MenuIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M4 7h16M4 12h16M4 17h10" />
    </Icon>
  );
}

export function CloseIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M6 6l12 12M18 6L6 18" />
    </Icon>
  );
}

export function ChevronIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M9 6l6 6-6 6" />
    </Icon>
  );
}

export function BackIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M15 6l-6 6 6 6" />
    </Icon>
  );
}
