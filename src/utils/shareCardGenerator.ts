import { Capacitor, CapacitorHttp } from '@capacitor/core';
import { pickItemField } from '../config/storeModels';
import type { CatalogItem, StoreType } from '../types/api';
import { capitalizeFirst, formatCurrency, formatPhoneDisplay } from './formatters';

export type ShareCardTemplate = 'montagem_3fotos' | 'arte_completa';

export interface ItemShareDetails {
  /** Short badge identifying model/year, type/purpose, or category (real data only). */
  primaryTag: string;
  /** Short badge for mileage, area/rooms, or main registered spec (real data only). */
  secondaryTag: string;
  /** Condition line for captions and price box (e.g. "Novo", "Único dono", "Aluguel"). */
  conditionText: string;
  /** Up to 5 short real differentials rendered with checkmark icons. */
  differentials: string[];
}

export interface ShareCardInput {
  title: string;
  priceText: string;
  storeName: string;
  storeSlug?: string | null;
  storeLogoUrl?: string | null;
  storeWhatsApp?: string | null;
  imageUrls?: string[];
  selectedImageIdx?: number;
  details: ItemShareDetails;
  accentColor?: string | null;
  template: ShareCardTemplate;
}

export interface GeneratedShareCard {
  blob: Blob;
  previewUrl: string;
  loadedPhotosCount: number;
  fileName: string;
  template: ShareCardTemplate;
}

const CARD_WIDTH = 1080;
const CARD_HEIGHT = 1920;

function sanitizeAccentColor(raw?: string | null): string {
  if (!raw) return '#3849EF';
  const trimmed = raw.trim();
  if (/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(trimmed)) return trimmed;
  return '#3849EF';
}

function slugifyFileName(text: string, template: ShareCardTemplate): string {
  const normalized = text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 32);
  const tag = template === 'montagem_3fotos' ? 'montagem' : 'post';
  return `3facil-${normalized || 'anuncio'}-${tag}.png`;
}

function asStringList(raw: unknown): string[] {
  if (Array.isArray(raw)) {
    return raw.map((v) => String(v).trim()).filter(Boolean);
  }
  if (typeof raw === 'string' && raw.trim()) {
    return raw
      .split(/[,;\n]+/)
      .map((s) => s.trim())
      .filter(Boolean);
  }
  return [];
}

/**
 * Extracts strictly real, registered fields from a CatalogItem for the art cards and caption.
 * Never invents or assumes any attribute that is not present on the item.
 */
export function buildItemShareDetails(item: CatalogItem, storeType: StoreType): ItemShareDetails {
  const differentials: string[] = [];
  const pushUnique = (val?: string | null) => {
    const clean = val?.trim();
    if (!clean) return;
    if (!differentials.some((d) => d.toLowerCase() === clean.toLowerCase())) {
      differentials.push(clean);
    }
  };

  let primaryTag = '';
  let secondaryTag = '';
  const conditionParts: string[] = [];

  if (storeType === 'veiculo') {
    const brand = pickItemField<string>(item, ['brand', 'marca']);
    const model = pickItemField<string>(item, ['model', 'modelo']);
    const version = pickItemField<string>(item, ['version', 'versao']);
    const yearFab = pickItemField<string | number>(item, ['yearFab', 'yearFabrication', 'anoFabricacao']);
    const yearModel = pickItemField<string | number>(item, ['yearModel', 'anoModelo']);
    const mileage = pickItemField<string | number>(item, ['mileage', 'km']);
    const transmission = pickItemField<string>(item, ['transmission', 'cambio']);
    const fuel = pickItemField<string>(item, ['fuel', 'combustivel']);
    const color = pickItemField<string>(item, ['color', 'cor']);
    const doors = pickItemField<string | number>(item, ['doors', 'portas']);
    const plateEnd = pickItemField<string>(item, ['plateEnd', 'finalPlaca']);
    const uniqueOwner = pickItemField<boolean>(item, ['uniqueOwner']);
    const inspectionsDone = pickItemField<boolean>(item, ['inspectionsDone']);
    const warranty = pickItemField<boolean>(item, ['warranty']);
    const accessories = asStringList(pickItemField<unknown>(item, ['accessories', 'opcionais']));

    const modelLabel = [brand, model].filter(Boolean).join(' ').trim();
    const yearLabel =
      yearFab && yearModel && String(yearFab) !== String(yearModel)
        ? `${yearFab}/${yearModel}`
        : String(yearModel || yearFab || '').trim();
    primaryTag = [modelLabel, yearLabel].filter(Boolean).join(' · ');

    if (mileage !== undefined && mileage !== null && mileage !== '') {
      const kmNum = Number(mileage);
      if (Number.isFinite(kmNum)) {
        secondaryTag = `${kmNum.toLocaleString('pt-BR')} km`;
      }
    } else if (transmission) {
      secondaryTag = capitalizeFirst(transmission);
    } else if (fuel) {
      secondaryTag = capitalizeFirst(fuel);
    }

    if (uniqueOwner) conditionParts.push('Único dono');
    if (inspectionsDone) conditionParts.push('Revisões em dia');
    if (warranty) conditionParts.push('Com garantia');

    if (version) pushUnique(version);
    if (yearLabel) pushUnique(`Ano ${yearLabel}`);
    if (secondaryTag && /km$/i.test(secondaryTag)) pushUnique(secondaryTag);
    if (transmission) pushUnique(`Câmbio ${transmission}`);
    if (fuel) pushUnique(capitalizeFirst(fuel));
    if (color) pushUnique(`Cor ${color}`);
    if (doors !== undefined && doors !== null && doors !== '') pushUnique(`${doors} portas`);
    if (plateEnd) pushUnique(`Final da placa ${plateEnd}`);
    if (uniqueOwner) pushUnique('Único dono');
    if (inspectionsDone) pushUnique('Revisões em dia');
    if (warranty) pushUnique('Com garantia');
    for (const acc of accessories.slice(0, 2)) pushUnique(acc);
  } else if (storeType === 'imovel') {
    const tipo = pickItemField<string>(item, ['propertyType', 'tipoImovel', 'tipo']);
    const finalidade = pickItemField<string>(item, ['transactionType', 'purpose', 'finalidade']);
    const area = pickItemField<string | number>(item, ['areaUtil', 'area']);
    const bedrooms = pickItemField<string | number>(item, ['bedrooms', 'quartos']);
    const suites = pickItemField<string | number>(item, ['suites']);
    const bathrooms = pickItemField<string | number>(item, ['bathrooms', 'banheiros']);
    const garage = pickItemField<string | number>(item, ['garageSpots', 'parkingSpaces', 'vagas']);
    const neighborhood = pickItemField<string>(item, ['neighborhood', 'bairro']);
    const city = pickItemField<string>(item, ['city', 'cidade']);
    const condoFee = pickItemField<string | number>(item, ['condoFee', 'condominio']);
    const amenities = asStringList(pickItemField<unknown>(item, ['amenities', 'comodidades']));

    const purposeLabel = finalidade === 'aluguel' ? 'Aluguel' : finalidade === 'venda' ? 'Venda' : '';
    primaryTag = [tipo ? capitalizeFirst(tipo) : '', purposeLabel].filter(Boolean).join(' · ');
    if (purposeLabel) conditionParts.push(purposeLabel);

    const specParts: string[] = [];
    if (area !== undefined && area !== null && area !== '') specParts.push(`${area} m²`);
    if (bedrooms !== undefined && bedrooms !== null && bedrooms !== '') {
      specParts.push(`${bedrooms} quarto${Number(bedrooms) === 1 ? '' : 's'}`);
    }
    secondaryTag = specParts.join(' · ');

    if (area !== undefined && area !== null && area !== '') pushUnique(`${area} m² de área útil`);
    if (bedrooms !== undefined && bedrooms !== null && bedrooms !== '') {
      pushUnique(`${bedrooms} quarto${Number(bedrooms) === 1 ? '' : 's'}`);
    }
    if (suites !== undefined && suites !== null && suites !== '' && Number(suites) > 0) {
      pushUnique(`${suites} suíte${Number(suites) === 1 ? '' : 's'}`);
    }
    if (bathrooms !== undefined && bathrooms !== null && bathrooms !== '') {
      pushUnique(`${bathrooms} banheiro${Number(bathrooms) === 1 ? '' : 's'}`);
    }
    if (garage !== undefined && garage !== null && garage !== '' && Number(garage) > 0) {
      pushUnique(`${garage} vaga${Number(garage) === 1 ? '' : 's'} de garagem`);
    }
    if (neighborhood || city) {
      pushUnique([neighborhood, city].filter(Boolean).join(', '));
    }
    if (condoFee !== undefined && condoFee !== null && condoFee !== '' && Number(condoFee) > 0) {
      pushUnique(`Condomínio ${formatCurrency(condoFee)}`);
    }
    for (const am of amenities.slice(0, 2)) pushUnique(am);
  } else if (storeType === 'produto') {
    const category = pickItemField<string>(item, ['category', 'categoria']);
    const brand = pickItemField<string>(item, ['brand', 'marca']);
    const condition = pickItemField<string>(item, ['condition', 'condicao']);
    const promo = pickItemField<string | number>(item, ['promotionalPrice', 'promoPrice', 'precoPromocional']);
    const colors = asStringList(pickItemField<unknown>(item, ['colors', 'cores']));
    const inStock = pickItemField<boolean>(item, ['inStock']);

    const cleanCategory = category && category.toLowerCase() !== 'geral' ? category : '';
    primaryTag = [brand, cleanCategory].filter(Boolean).join(' · ');
    if (condition) {
      const condLabel = capitalizeFirst(condition);
      conditionParts.push(condLabel);
      if (!secondaryTag) secondaryTag = condLabel;
    }
    if (promo !== undefined && promo !== null && promo !== '' && Number(promo) > 0) {
      pushUnique(`Promocional: ${formatCurrency(promo)}`);
    }
    if (brand) pushUnique(`Marca: ${brand}`);
    if (cleanCategory) pushUnique(cleanCategory);
    if (condition) pushUnique(`Condição: ${capitalizeFirst(condition)}`);
    if (colors.length > 0) pushUnique(`Cores: ${colors.slice(0, 3).join(', ')}`);
    if (inStock === true) pushUnique('Disponível em estoque');
  } else if (storeType === 'servico') {
    const category = pickItemField<string>(item, ['category', 'categoria']);
    const priceType = pickItemField<string>(item, ['priceType', 'tipoPreco']);
    const duration = pickItemField<string>(item, ['estimatedDuration', 'duracaoEstimada']);
    const included = asStringList(pickItemField<unknown>(item, ['includedItems', 'itensInclusos']));

    primaryTag = category ? capitalizeFirst(category) : '';
    secondaryTag = duration || '';

    if (priceType === 'a_partir_de') conditionParts.push('Valor a partir de');
    else if (priceType === 'fixo') conditionParts.push('Preço fixo');
    else if (priceType === 'sob_consulta') conditionParts.push('Orçamento sob consulta');

    if (duration) pushUnique(`Duração: ${duration}`);
    for (const inc of included.slice(0, 4)) pushUnique(inc);
  }

  return {
    primaryTag: primaryTag.trim(),
    secondaryTag: secondaryTag.trim(),
    conditionText: conditionParts.join(' · '),
    differentials: differentials.slice(0, 4),
  };
}

function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number
): void {
  const r = Math.min(radius, width / 2, height / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + width, y, x + width, y + height, r);
  ctx.arcTo(x + width, y + height, x, y + height, r);
  ctx.arcTo(x, y + height, x, y, r);
  ctx.arcTo(x, y, x + width, y, r);
  ctx.closePath();
}

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  dx: number,
  dy: number,
  dWidth: number,
  dHeight: number
): void {
  const imgRatio = img.naturalWidth / img.naturalHeight;
  const targetRatio = dWidth / dHeight;
  let sx = 0;
  let sy = 0;
  let sWidth = img.naturalWidth;
  let sHeight = img.naturalHeight;

  if (imgRatio > targetRatio) {
    sWidth = img.naturalHeight * targetRatio;
    sx = (img.naturalWidth - sWidth) / 2;
  } else {
    sHeight = img.naturalWidth / targetRatio;
    sy = (img.naturalHeight - sHeight) / 2;
  }

  ctx.drawImage(img, sx, sy, sWidth, sHeight, dx, dy, dWidth, dHeight);
}

function drawCheckCircle(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  bgColor: string
): void {
  ctx.fillStyle = bgColor;
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 4.5;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - radius * 0.42, cy + radius * 0.04);
  ctx.lineTo(cx - radius * 0.1, cy + radius * 0.34);
  ctx.lineTo(cx + radius * 0.46, cy - radius * 0.32);
  ctx.stroke();
}

function drawPill(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  options: {
    bg: string;
    color: string;
    font: string;
    padX: number;
    height: number;
    radius?: number;
    maxWidth?: number;
    borderColor?: string;
    alignCenter?: boolean;
  }
): number {
  ctx.font = options.font;
  const maxW = options.maxWidth ?? CARD_WIDTH - 120;
  const rawW = ctx.measureText(text).width + options.padX * 2;
  const width = Math.min(rawW, maxW);
  const drawX = options.alignCenter ? x - width / 2 : x;

  ctx.fillStyle = options.bg;
  roundRectPath(ctx, drawX, y, width, options.height, options.radius ?? 999);
  ctx.fill();

  if (options.borderColor) {
    ctx.strokeStyle = options.borderColor;
    ctx.lineWidth = 3;
    ctx.stroke();
  }

  ctx.fillStyle = options.color;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillText(text, drawX + options.padX, y + options.height / 2 + 1, width - options.padX * 2);
  return width;
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const words = text.trim().split(/\s+/);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      if (lines.length === maxLines - 1) {
        current = word;
        while (ctx.measureText(`${current}...`).width > maxWidth && current.length > 3) {
          current = current.slice(0, -1);
        }
        if (current !== word) current = `${current}...`;
        break;
      }
      current = word;
    }
  }
  if (current && lines.length < maxLines) {
    lines.push(current);
  }
  return lines;
}

function base64ToBlob(base64Data: string, contentType: string): Blob {
  const clean = base64Data.includes(',') ? base64Data.split(',')[1] : base64Data;
  const binary = atob(clean);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type: contentType || 'image/jpeg' });
}

export function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const base64 = result.includes(',') ? result.split(',')[1] : result;
      if (base64) resolve(base64);
      else reject(new Error('Falha ao converter imagem.'));
    };
    reader.onerror = () => reject(new Error('Falha ao ler imagem.'));
    reader.readAsDataURL(blob);
  });
}

async function fetchImageBlobSafe(url: string): Promise<Blob | null> {
  if (url.startsWith('data:') || url.startsWith('blob:')) {
    try {
      const res = await fetch(url);
      if (!res.ok) return null;
      const blob = await res.blob();
      return blob.type.startsWith('image/') ? blob : null;
    } catch {
      return null;
    }
  }

  if (Capacitor.isNativePlatform()) {
    try {
      const nativeRes = await CapacitorHttp.get({
        url,
        responseType: 'blob',
      });
      if (nativeRes.status >= 200 && nativeRes.status < 300 && nativeRes.data) {
        const rawType =
          nativeRes.headers?.['Content-Type'] ||
          nativeRes.headers?.['content-type'] ||
          'image/jpeg';
        const mime = rawType.split(';')[0].trim();
        if (mime.startsWith('image/')) {
          if (typeof nativeRes.data === 'string') {
            return base64ToBlob(nativeRes.data, mime);
          }
          if (nativeRes.data instanceof Blob) {
            return nativeRes.data;
          }
        }
      }
    } catch {
      // fall through
    }
  }

  if (!Capacitor.isNativePlatform() && /^https?:\/\//i.test(url)) {
    try {
      const proxyRes = await fetch(`/api/media-proxy?url=${encodeURIComponent(url)}`);
      if (proxyRes.ok) {
        const blob = await proxyRes.blob();
        if (blob.type.startsWith('image/')) return blob;
      }
    } catch {
      // fall through
    }
  }

  try {
    const response = await fetch(url, { mode: 'cors' });
    if (!response.ok) return null;
    const blob = await response.blob();
    return blob.type.startsWith('image/') ? blob : null;
  } catch {
    return null;
  }
}

async function loadImageSafe(url?: string | null): Promise<HTMLImageElement | null> {
  if (!url) return null;
  let objectUrl: string | null = null;
  try {
    const blob = await fetchImageBlobSafe(url);
    if (!blob) return null;
    objectUrl = URL.createObjectURL(blob);

    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('image load failed'));
      el.src = objectUrl!;
    });
    return img;
  } catch {
    return null;
  } finally {
    if (objectUrl) {
      const toRevoke = objectUrl;
      window.setTimeout(() => URL.revokeObjectURL(toRevoke), 1000);
    }
  }
}

function drawStoreBadge(
  ctx: CanvasRenderingContext2D,
  storeName: string,
  logoImg: HTMLImageElement | null,
  x: number,
  y: number
): number {
  const badgeHeight = logoImg ? 78 : 66;
  const logoSize = 54;
  ctx.font = '700 30px "Plus Jakarta Sans", "Segoe UI", system-ui, sans-serif';
  const label = storeName.slice(0, 26);
  const textLeftPad = logoImg ? 12 + logoSize + 16 : 32;
  const textRightPad = 32;
  const maxTextWidth = CARD_WIDTH - x * 2 - textLeftPad - textRightPad;
  const width = textLeftPad + Math.min(ctx.measureText(label).width, maxTextWidth) + textRightPad;

  ctx.fillStyle = 'rgba(255, 255, 255, 0.96)';
  roundRectPath(ctx, x, y, width, badgeHeight, 999);
  ctx.fill();

  if (logoImg) {
    const lx = x + 12;
    const ly = y + (badgeHeight - logoSize) / 2;
    ctx.save();
    ctx.beginPath();
    ctx.arc(lx + logoSize / 2, ly + logoSize / 2, logoSize / 2, 0, Math.PI * 2);
    ctx.closePath();
    ctx.clip();
    ctx.fillStyle = '#f1f5f9';
    ctx.fillRect(lx, ly, logoSize, logoSize);
    drawCoverImage(ctx, logoImg, lx, ly, logoSize, logoSize);
    ctx.restore();
  }

  ctx.fillStyle = '#0f172a';
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillText(label, x + textLeftPad, y + badgeHeight / 2 + 1, maxTextWidth);
  return badgeHeight;
}

function drawDiscreteSignature(ctx: CanvasRenderingContext2D): void {
  ctx.save();
  ctx.font = '500 24px "DM Sans", "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = 'rgba(203, 213, 225, 0.62)';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('vitrine 3facil.com', CARD_WIDTH / 2, CARD_HEIGHT - 84);
  ctx.restore();
}

function drawFooterInfo(
  ctx: CanvasRenderingContext2D,
  storeName: string,
  storeWhatsApp: string,
  displayHost: string,
  topY: number
): void {
  const padX = 64;
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.28)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(padX, topY);
  ctx.lineTo(CARD_WIDTH - padX, topY);
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 32px "Plus Jakarta Sans", "Segoe UI", system-ui, sans-serif';
  ctx.fillText(storeName.slice(0, 30), padX, topY + 26, CARD_WIDTH - padX * 2 - (storeWhatsApp ? 320 : 0));

  if (storeWhatsApp) {
    ctx.textAlign = 'right';
    ctx.fillStyle = '#4ade80';
    ctx.font = '700 30px "DM Sans", "Segoe UI", system-ui, sans-serif';
    ctx.fillText(`WhatsApp: ${storeWhatsApp}`, CARD_WIDTH - padX, topY + 28);
  }

  ctx.textAlign = 'left';
  ctx.fillStyle = '#93c5fd';
  ctx.font = '600 28px "DM Sans", "Segoe UI", system-ui, sans-serif';
  ctx.fillText(displayHost, padX, topY + 72, CARD_WIDTH - padX * 2);
}

/**
 * Model A: 3 stacked photos montage with highlight tags (model/year, large price, mileage/main spec).
 * Designed for vehicles and real estate, gracefully adapts if 1 or 2 photos are registered.
 */
function renderMontageCard(
  ctx: CanvasRenderingContext2D,
  photos: HTMLImageElement[],
  logoImg: HTMLImageElement | null,
  input: ShareCardInput,
  accent: string,
  storeName: string,
  storeWhatsApp: string,
  displayHost: string
): void {
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, CARD_WIDTH, CARD_HEIGHT);

  const footerPanelTop = CARD_HEIGHT - 275;
  const montageHeight = footerPanelTop;

  if (photos.length > 0) {
    const slots = Math.min(photos.length, 3);
    const gap = 10;
    const slotHeight = Math.floor((montageHeight - gap * (slots - 1)) / slots);

    for (let i = 0; i < slots; i += 1) {
      const y = i * (slotHeight + gap);
      const h = i === slots - 1 ? montageHeight - y : slotHeight;
      drawCoverImage(ctx, photos[i], 0, y, CARD_WIDTH, h);

      // Subtle dark scrim along bottom edge of last photo for crisp transition
      if (i === slots - 1) {
        const bottomScrim = ctx.createLinearGradient(0, y + h - 180, 0, y + h);
        bottomScrim.addColorStop(0, 'rgba(15, 23, 42, 0)');
        bottomScrim.addColorStop(1, 'rgba(15, 23, 42, 0.72)');
        ctx.fillStyle = bottomScrim;
        ctx.fillRect(0, y + h - 180, CARD_WIDTH, 180);
      }
      // Subtle top vignette for store badge legibility
      if (i === 0) {
        const topScrim = ctx.createLinearGradient(0, 0, 0, 220);
        topScrim.addColorStop(0, 'rgba(15, 23, 42, 0.56)');
        topScrim.addColorStop(1, 'rgba(15, 23, 42, 0)');
        ctx.fillStyle = topScrim;
        ctx.fillRect(0, 0, CARD_WIDTH, 220);
      }
    }

    // Crisp white horizontal dividers between photos
    ctx.fillStyle = '#ffffff';
    for (let i = 1; i < slots; i += 1) {
      const divY = i * (slotHeight + gap) - gap;
      ctx.fillRect(0, divY, CARD_WIDTH, gap);
    }

    // Top-left store badge
    drawStoreBadge(ctx, storeName, logoImg, 56, 84);

    // Highlight Tag 1: model/year or type/purpose on seam between photo 1 and 2 (or top-right if single)
    const primaryLabel = input.details.primaryTag || capitalizeFirst(input.title).slice(0, 30);
    if (primaryLabel) {
      const seam1Y = slots >= 2 ? slotHeight - 36 : 210;
      drawPill(ctx, primaryLabel, 56, seam1Y, {
        bg: 'rgba(15, 23, 42, 0.92)',
        color: '#ffffff',
        font: '700 34px "Plus Jakarta Sans", "Segoe UI", system-ui, sans-serif',
        padX: 34,
        height: 76,
        radius: 20,
        maxWidth: CARD_WIDTH - 112,
        borderColor: 'rgba(255, 255, 255, 0.9)',
      });
    }

    // Highlight Tag 2: LARGE price box + mileage/main spec badge
    const seam2Y = slots === 3 ? slotHeight * 2 + gap - 54 : Math.round(montageHeight * 0.68);
    ctx.save();
    ctx.shadowColor = 'rgba(15, 23, 42, 0.45)';
    ctx.shadowBlur = 24;
    ctx.shadowOffsetY = 8;
    drawPill(ctx, input.priceText, 56, seam2Y, {
      bg: accent,
      color: '#ffffff',
      font: '800 62px "Plus Jakarta Sans", "Segoe UI", system-ui, sans-serif',
      padX: 40,
      height: 112,
      radius: 26,
      maxWidth: CARD_WIDTH - 112,
      borderColor: '#ffffff',
    });
    ctx.restore();

    if (input.details.secondaryTag) {
      drawPill(ctx, input.details.secondaryTag, 56, seam2Y + 126, {
        bg: 'rgba(255, 255, 255, 0.96)',
        color: '#0f172a',
        font: '700 34px "Plus Jakarta Sans", "Segoe UI", system-ui, sans-serif',
        padX: 30,
        height: 68,
        radius: 18,
        maxWidth: CARD_WIDTH - 112,
      });
    }
  } else {
    // Clean branded fallback if item has zero registered photos (never invents fake images)
    const bgGrad = ctx.createLinearGradient(0, 0, CARD_WIDTH, CARD_HEIGHT);
    bgGrad.addColorStop(0, '#0f172a');
    bgGrad.addColorStop(0.55, accent);
    bgGrad.addColorStop(1, '#0f172a');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, CARD_WIDTH, CARD_HEIGHT);

    drawStoreBadge(ctx, storeName, logoImg, 64, 96);

    let y = 600;
    if (input.details.primaryTag) {
      drawPill(ctx, input.details.primaryTag, 64, y, {
        bg: 'rgba(255, 255, 255, 0.16)',
        color: '#ffffff',
        font: '700 34px "Plus Jakarta Sans", "Segoe UI", system-ui, sans-serif',
        padX: 30,
        height: 68,
      });
      y += 96;
    }

    ctx.fillStyle = '#ffffff';
    ctx.font = '800 74px "Plus Jakarta Sans", "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    for (const line of wrapText(ctx, capitalizeFirst(input.title), CARD_WIDTH - 128, 3)) {
      ctx.fillText(line, 64, y);
      y += 92;
    }

    y += 26;
    drawPill(ctx, input.priceText, 64, y, {
      bg: '#ffffff',
      color: '#0f172a',
      font: '800 66px "Plus Jakarta Sans", "Segoe UI", system-ui, sans-serif',
      padX: 40,
      height: 112,
      radius: 26,
    });

    if (input.details.secondaryTag) {
      drawPill(ctx, input.details.secondaryTag, 64, y + 132, {
        bg: 'rgba(15, 23, 42, 0.45)',
        color: '#f8fafc',
        font: '600 34px "DM Sans", "Segoe UI", system-ui, sans-serif',
        padX: 28,
        height: 64,
      });
    }
  }

  // Dark bottom info bar + title + store footer + discrete signature
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, footerPanelTop, CARD_WIDTH, CARD_HEIGHT - footerPanelTop);

  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillStyle = '#f8fafc';
  ctx.font = '700 36px "Plus Jakarta Sans", "Segoe UI", system-ui, sans-serif';
  const titleSummary = capitalizeFirst(input.title);
  ctx.fillText(titleSummary, 64, footerPanelTop + 26, CARD_WIDTH - 128);

  drawFooterInfo(ctx, storeName, storeWhatsApp, displayHost, footerPanelTop + 82);
  drawDiscreteSignature(ctx);
}

/**
 * Model B: Complete vertical item poster with large photo, strong title,
 * checkmark list of real differentials, highlighted price box, WhatsApp CTA,
 * store footer, and discrete "vitrine 3facil.com" signature.
 */
function renderCompleteCard(
  ctx: CanvasRenderingContext2D,
  heroPhoto: HTMLImageElement | null,
  logoImg: HTMLImageElement | null,
  input: ShareCardInput,
  accent: string,
  storeName: string,
  storeWhatsApp: string,
  displayHost: string
): void {
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, CARD_WIDTH, CARD_HEIGHT);

  const padX = 64;
  const contentWidth = CARD_WIDTH - padX * 2;
  const heroHeight = heroPhoto ? 920 : 240;

  if (heroPhoto) {
    drawCoverImage(ctx, heroPhoto, 0, 0, CARD_WIDTH, heroHeight);

    const topGrad = ctx.createLinearGradient(0, 0, 0, 240);
    topGrad.addColorStop(0, 'rgba(15, 23, 42, 0.58)');
    topGrad.addColorStop(1, 'rgba(15, 23, 42, 0)');
    ctx.fillStyle = topGrad;
    ctx.fillRect(0, 0, CARD_WIDTH, 240);

    const bottomGrad = ctx.createLinearGradient(0, heroHeight - 280, 0, heroHeight + 16);
    bottomGrad.addColorStop(0, 'rgba(15, 23, 42, 0)');
    bottomGrad.addColorStop(0.75, 'rgba(15, 23, 42, 0.92)');
    bottomGrad.addColorStop(1, 'rgba(15, 23, 42, 1)');
    ctx.fillStyle = bottomGrad;
    ctx.fillRect(0, heroHeight - 280, CARD_WIDTH, 296);
  } else {
    const bgGrad = ctx.createLinearGradient(0, 0, CARD_WIDTH, CARD_HEIGHT);
    bgGrad.addColorStop(0, '#0f172a');
    bgGrad.addColorStop(0.5, accent);
    bgGrad.addColorStop(1, '#0f172a');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, CARD_WIDTH, CARD_HEIGHT);
  }

  // Top store badge
  drawStoreBadge(ctx, storeName, logoImg, padX, 88);

  // Content area below hero
  let cursorY = heroPhoto ? 865 : 290;

  // Optional real tag above title (e.g. "Honda Civic · 2022/2023" or "Apartamento · Venda")
  if (input.details.primaryTag) {
    drawPill(ctx, input.details.primaryTag, padX, cursorY, {
      bg: 'rgba(255, 255, 255, 0.14)',
      color: '#e2e8f0',
      font: '600 28px "Plus Jakarta Sans", "Segoe UI", system-ui, sans-serif',
      padX: 24,
      height: 54,
      borderColor: 'rgba(255, 255, 255, 0.25)',
    });
    cursorY += 74;
  }

  // Strong title
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 64px "Plus Jakarta Sans", "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  const titleLines = wrapText(ctx, capitalizeFirst(input.title), contentWidth, 2);
  for (const line of titleLines) {
    ctx.fillText(line, padX, cursorY);
    cursorY += 78;
  }

  // Short checkmark list of REAL differentials (omitted if empty)
  if (input.details.differentials.length > 0) {
    cursorY += 18;
    const maxDiffs = titleLines.length > 1 ? 3 : 4;
    ctx.font = '600 32px "DM Sans", "Segoe UI", system-ui, sans-serif';
    for (const diff of input.details.differentials.slice(0, maxDiffs)) {
      drawCheckCircle(ctx, padX + 20, cursorY + 20, 18, '#16a34a');
      ctx.fillStyle = 'rgba(241, 245, 249, 0.94)';
      ctx.textBaseline = 'middle';
      ctx.textAlign = 'left';
      ctx.fillText(diff, padX + 54, cursorY + 21, contentWidth - 60);
      cursorY += 58;
    }
  }

  // Highlighted price box positioned neatly above WhatsApp CTA
  const ctaY = CARD_HEIGHT - 418;
  const priceBoxHeight = input.details.conditionText ? 148 : 116;
  const priceBoxY = Math.min(Math.max(cursorY + 28, ctaY - priceBoxHeight - 30), ctaY - priceBoxHeight - 24);

  ctx.fillStyle = accent;
  roundRectPath(ctx, padX, priceBoxY, contentWidth, priceBoxHeight, 28);
  ctx.fill();

  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 66px "Plus Jakarta Sans", "Segoe UI", system-ui, sans-serif';
  if (input.details.conditionText) {
    ctx.fillText(input.priceText, padX + 38, priceBoxY + 56, contentWidth - 76);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
    ctx.font = '600 28px "DM Sans", "Segoe UI", system-ui, sans-serif';
    ctx.fillText(input.details.conditionText, padX + 38, priceBoxY + 112, contentWidth - 76);
  } else {
    ctx.fillText(input.priceText, padX + 38, priceBoxY + priceBoxHeight / 2 + 2, contentWidth - 76);
  }

  // WhatsApp call-to-action bar
  const ctaHeight = 96;
  ctx.fillStyle = '#16a34a';
  roundRectPath(ctx, padX, ctaY, contentWidth, ctaHeight, 24);
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '700 34px "Plus Jakarta Sans", "Segoe UI", system-ui, sans-serif';
  const ctaLabel = storeWhatsApp
    ? `Chame no WhatsApp • ${storeWhatsApp}`
    : 'Chame no WhatsApp e saiba mais';
  ctx.fillText(ctaLabel, CARD_WIDTH / 2, ctaY + ctaHeight / 2 + 1, contentWidth - 48);

  // Store footer + discrete signature
  drawFooterInfo(ctx, storeName, storeWhatsApp, displayHost, CARD_HEIGHT - 275);
  drawDiscreteSignature(ctx);
}

export async function generateItemShareCard(
  input: ShareCardInput
): Promise<GeneratedShareCard> {
  const canvas = document.createElement('canvas');
  canvas.width = CARD_WIDTH;
  canvas.height = CARD_HEIGHT;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Não foi possível criar a arte do anúncio.');
  }

  const accent = sanitizeAccentColor(input.accentColor);
  const storeName = capitalizeFirst(input.storeName) || '3Fácil';
  const storeWhatsApp = formatPhoneDisplay(input.storeWhatsApp);
  const displayHost = input.storeSlug ? `3facil.com/${input.storeSlug}` : '3facil.com';
  const urls = (input.imageUrls || []).filter(Boolean);

  const logoPromise = loadImageSafe(input.storeLogoUrl);
  let loadedPhotos: HTMLImageElement[] = [];

  if (input.template === 'montagem_3fotos') {
    const chosenUrls = urls.slice(0, 3);
    const [logoImg, ...rawPhotos] = await Promise.all([
      logoPromise,
      ...chosenUrls.map((u) => loadImageSafe(u)),
    ]);
    loadedPhotos = rawPhotos.filter((p): p is HTMLImageElement => p !== null);
    renderMontageCard(ctx, loadedPhotos, logoImg, input, accent, storeName, storeWhatsApp, displayHost);
  } else {
    const idx = input.selectedImageIdx ?? 0;
    const chosenUrl = urls[idx] || urls[0] || null;
    const [logoImg, heroPhoto] = await Promise.all([logoPromise, loadImageSafe(chosenUrl)]);
    loadedPhotos = heroPhoto ? [heroPhoto] : [];
    renderCompleteCard(ctx, heroPhoto, logoImg, input, accent, storeName, storeWhatsApp, displayHost);
  }

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (result) => {
        if (result) resolve(result);
        else reject(new Error('Falha ao exportar a imagem.'));
      },
      'image/png',
      0.92
    );
  });

  return {
    blob,
    previewUrl: URL.createObjectURL(blob),
    loadedPhotosCount: loadedPhotos.length,
    fileName: slugifyFileName(input.title, input.template),
    template: input.template,
  };
}
