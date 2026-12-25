import { Icon, type IconProps } from "./base";

/** Sortear: a die. */
export function DrawIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <rect x="4" y="4" width="16" height="16" rx="3" />
      <circle cx="9" cy="9" r=".6" fill="currentColor" />
      <circle cx="15" cy="15" r=".6" fill="currentColor" />
      <circle cx="15" cy="9" r=".6" fill="currentColor" />
      <circle cx="9" cy="15" r=".6" fill="currentColor" />
    </Icon>
  );
}

/** Começar a aula, falar. */
export function PlayIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M8 5.5v13l10.5-6.5z" />
    </Icon>
  );
}

/** Encerrar. */
export function StopIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <rect x="6.5" y="6.5" width="11" height="11" rx="1.5" />
    </Icon>
  );
}

export function DownloadIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M12 4v11M7.5 10.5L12 15l4.5-4.5M5 19.5h14" />
    </Icon>
  );
}

export function CopyIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <rect x="8.5" y="8.5" width="11" height="11" rx="1.5" />
      <path d="M15.5 5.5v-1a1 1 0 0 0-1-1h-9a1 1 0 0 0-1 1v9a1 1 0 0 0 1 1h1" />
    </Icon>
  );
}

/** Escrever, revisar: the marker itself. */
export function MarkerIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M14.5 4.5l5 5-9 9H5.5v-5z" />
      <path d="M12.5 6.5l5 5" />
    </Icon>
  );
}

/** Apagar (the eraser). */
export function EraserIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M8.5 19.5h11M4.8 14.7l8.5-8.5a1.5 1.5 0 0 1 2.1 0l3.4 3.4a1.5 1.5 0 0 1 0 2.1l-7.6 7.8H8.5l-3.7-3.7a.8.8 0 0 1 0-1.1z" />
    </Icon>
  );
}

export function EyeIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z" />
      <circle cx="12" cy="12" r="2.8" />
    </Icon>
  );
}

export function EyeOffIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M4 4l16 16M9.9 6A9.6 9.6 0 0 1 12 5.5c6 0 9.5 6.5 9.5 6.5a16 16 0 0 1-2.6 3.4M6.4 7.6A15.7 15.7 0 0 0 2.5 12s3.5 6.5 9.5 6.5a9 9 0 0 0 4.1-1" />
      <path d="M10 10.2a2.8 2.8 0 0 0 3.8 3.8" />
    </Icon>
  );
}

/** Gerar com a IA: the panel's pen writing. */
export function WriteIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M4 20h4.5L19 9.5a2.1 2.1 0 0 0-3-3L5.5 17z" />
      <path d="M13.5 20H20" />
    </Icon>
  );
}

export function PlusIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M12 5v14M5 12h14" />
    </Icon>
  );
}
