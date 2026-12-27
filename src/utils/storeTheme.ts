import type { StoreInfo, StoreType } from '../types/api';

export interface RgbColor {
  r: number;
  g: number;
  b: number;
}

export interface StoreBrandTheme {
  primary: string;
  onPrimary: string;
  stripEnd: string;
  textLight: string;
  textDark: string;
  cardBgLight: string;
  cardBgDark: string;
  cardBgStrongLight: string;
  cardBgStrongDark: string;
  stageBgLight: string;
  stageBgStrongDark: string;
  badgeBgLight: string;
  badgeBgDark: string;
  borderLight: string;
  borderDark: string;
  selectedBgLight: string;
  selectedBgDark: string;
  unreadBgLight: string;
  unreadBgDark: string;
  onPrimaryMuted: string;
  ringColor: string;
  source: 'custom' | 'segment';
  cssVars: Record<string, string>;
}

/**
 * Cores oficiais por segmento da plataforma 3Fácil, usadas quando a loja
 * nunca personalizou sua cor primária.
 */
export const SEGMENT_DEFAULT_COLORS: Record<StoreType, string> = {
  veiculo: '#dc2626', // Vermelho
  imovel: '#059669', // Verde
  produto: '#2563eb', // Azul
  servico: '#7c3aed', // Roxo
};

const WHITE: RgbColor = { r: 255, g: 255, b: 255 };
const SLATE_900: RgbColor = { r: 15, g: 23, b: 42 }; // #0f172a
const DARK_CARD_BASE: RgbColor = { r: 15, g: 23, b: 42 }; // #0f172a

export function normalizeHexColor(raw?: string | null): string | null {
  if (!raw || typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  const shortMatch = /^#([0-9a-f]{3})$/i.exec(trimmed);
  if (shortMatch) {
    const [r, g, b] = shortMatch[1].toLowerCase().split('');
    return `#${r}${r}${g}${g}${b}${b}`;
  }
  const fullMatch = /^#([0-9a-f]{6})$/i.exec(trimmed);
  if (fullMatch) {
    return `#${fullMatch[1].toLowerCase()}`;
  }
  return null;
}

export function hexToRgb(hex: string): RgbColor {
  const normalized = normalizeHexColor(hex) || SEGMENT_DEFAULT_COLORS.produto;
  return {
    r: parseInt(normalized.slice(1, 3), 16),
    g: parseInt(normalized.slice(3, 5), 16),
    b: parseInt(normalized.slice(5, 7), 16),
  };
}

export function rgbToHex({ r, g, b }: RgbColor): string {
  const toHex = (n: number) =>
    Math.max(0, Math.min(255, Math.round(n)))
      .toString(16)
      .padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

export function mixRgb(a: RgbColor, b: RgbColor, weightB: number): RgbColor {
  const w = Math.max(0, Math.min(1, weightB));
  return {
    r: a.r + (b.r - a.r) * w,
    g: a.g + (b.g - a.g) * w,
    b: a.b + (b.b - a.b) * w,
  };
}

function relativeLuminance({ r, g, b }: RgbColor): number {
  const channel = (v: number) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

export function contrastRatio(hexA: string, hexB: string): number {
  const lumA = relativeLuminance(hexToRgb(hexA));
  const lumB = relativeLuminance(hexToRgb(hexB));
  const lighter = Math.max(lumA, lumB);
  const darker = Math.min(lumA, lumB);
  return (lighter + 0.05) / (darker + 0.05);
}

/**
 * Escolhe branco ou grafite escuro para texto/ícones sobre a cor primária,
 * garantindo legibilidade mesmo quando a loja escolhe uma cor bem clara.
 */
export function pickReadableTextOn(bgHex: string): '#ffffff' | '#0f172a' {
  const whiteContrast = contrastRatio(bgHex, '#ffffff');
  return whiteContrast >= 3.5 ? '#ffffff' : '#0f172a';
}

/**
 * Garante contraste mínimo (>= 4.5) para texto/ícones da marca sobre fundos claros.
 */
function ensureContrastOnLight(base: RgbColor, bgHex: string, minContrast = 4.5): string {
  let candidate = rgbToHex(base);
  if (contrastRatio(candidate, bgHex) >= minContrast) {
    return candidate;
  }
  for (let step = 1; step <= 20; step++) {
    candidate = rgbToHex(mixRgb(base, SLATE_900, step * 0.05));
    if (contrastRatio(candidate, bgHex) >= minContrast) {
      return candidate;
    }
  }
  return '#0f172a';
}

/**
 * Garante contraste mínimo (>= 5.0) para texto/ícones da marca sobre fundos escuros.
 */
function ensureContrastOnDark(base: RgbColor, bgHex: string, minContrast = 5.0): string {
  let candidate = rgbToHex(base);
  if (contrastRatio(candidate, bgHex) >= minContrast) {
    return candidate;
  }
  for (let step = 1; step <= 20; step++) {
    candidate = rgbToHex(mixRgb(base, WHITE, step * 0.05));
    if (contrastRatio(candidate, bgHex) >= minContrast) {
      return candidate;
    }
  }
  return '#f8fafc';
}

export function getSegmentDefaultColor(type?: StoreType | string | null): string {
  switch (type) {
    case 'veiculo':
      return SEGMENT_DEFAULT_COLORS.veiculo;
    case 'imovel':
      return SEGMENT_DEFAULT_COLORS.imovel;
    case 'servico':
      return SEGMENT_DEFAULT_COLORS.servico;
    case 'produto':
    default:
      return SEGMENT_DEFAULT_COLORS.produto;
  }
}

export function getStoreBrandTheme(store?: Pick<StoreInfo, 'type' | 'themeColor'> | null): StoreBrandTheme {
  const customHex = normalizeHexColor(store?.themeColor);
  const primary = customHex ?? getSegmentDefaultColor(store?.type);
  const source: 'custom' | 'segment' = customHex ? 'custom' : 'segment';
  const baseRgb = hexToRgb(primary);
  const onPrimary = pickReadableTextOn(primary);

  // Tints leves para os cartões (identidade sem excesso de branco nem moldura pesada)
  const cardBgLight = rgbToHex(mixRgb(WHITE, baseRgb, 0.045));
  const cardBgStrongLight = rgbToHex(mixRgb(WHITE, baseRgb, 0.085));
  const stageBgLight = rgbToHex(mixRgb(WHITE, baseRgb, 0.065));
  const badgeBgLight = rgbToHex(mixRgb(WHITE, baseRgb, 0.13));

  const cardBgDark = rgbToHex(mixRgb(DARK_CARD_BASE, baseRgb, 0.11));
  const cardBgStrongDark = rgbToHex(mixRgb(DARK_CARD_BASE, baseRgb, 0.17));
  const stageBgStrongDark = rgbToHex(mixRgb(DARK_CARD_BASE, baseRgb, 0.14));
  const badgeBgDark = rgbToHex(mixRgb(DARK_CARD_BASE, baseRgb, 0.24));

  const borderLight = rgbToHex(mixRgb(WHITE, baseRgb, 0.28));
  const borderDark = rgbToHex(mixRgb(DARK_CARD_BASE, baseRgb, 0.36));
  const selectedBgLight = rgbToHex(mixRgb(WHITE, baseRgb, 0.12));
  const selectedBgDark = rgbToHex(mixRgb(DARK_CARD_BASE, baseRgb, 0.22));
  const unreadBgLight = rgbToHex(mixRgb(WHITE, baseRgb, 0.07));
  const unreadBgDark = rgbToHex(mixRgb(DARK_CARD_BASE, baseRgb, 0.16));

  // Se a cor for muito clara ou muito escura, ajusta automaticamente para manter contraste legível
  const textLight = ensureContrastOnLight(baseRgb, badgeBgLight, 4.5);
  const textDark = ensureContrastOnDark(baseRgb, badgeBgDark, 5.0);

  const onPrimaryMuted =
    onPrimary === '#ffffff' ? 'rgba(255, 255, 255, 0.85)' : 'rgba(15, 23, 42, 0.78)';
  const ringColor = `rgba(${baseRgb.r}, ${baseRgb.g}, ${baseRgb.b}, 0.22)`;

  // Segunda cor suave para o degradê discreto da faixa de topo
  const stripEnd = rgbToHex(
    relativeLuminance(baseRgb) > 0.5
      ? mixRgb(baseRgb, SLATE_900, 0.2)
      : mixRgb(baseRgb, WHITE, 0.22)
  );

  return {
    primary,
    onPrimary,
    stripEnd,
    textLight,
    textDark,
    cardBgLight,
    cardBgDark,
    cardBgStrongLight,
    cardBgStrongDark,
    stageBgLight,
    stageBgStrongDark,
    badgeBgLight,
    badgeBgDark,
    borderLight,
    borderDark,
    selectedBgLight,
    selectedBgDark,
    unreadBgLight,
    unreadBgDark,
    onPrimaryMuted,
    ringColor,
    source,
    cssVars: {
      '--brand-primary': primary,
      '--brand-on-primary': onPrimary,
      '--brand-on-primary-muted': onPrimaryMuted,
      '--brand-strip-end': stripEnd,
      '--brand-text-light': textLight,
      '--brand-text-dark': textDark,
      '--brand-card-bg-light': cardBgLight,
      '--brand-card-bg-dark': cardBgDark,
      '--brand-card-bg-strong-light': cardBgStrongLight,
      '--brand-card-bg-strong-dark': cardBgStrongDark,
      '--brand-stage-bg-light': stageBgLight,
      '--brand-stage-bg-dark': stageBgStrongDark,
      '--brand-badge-bg-light': badgeBgLight,
      '--brand-badge-bg-dark': badgeBgDark,
      '--brand-border-light': borderLight,
      '--brand-border-dark': borderDark,
      '--brand-selected-bg-light': selectedBgLight,
      '--brand-selected-bg-dark': selectedBgDark,
      '--brand-unread-bg-light': unreadBgLight,
      '--brand-unread-bg-dark': unreadBgDark,
      '--brand-ring': ringColor,
    },
  };
}
