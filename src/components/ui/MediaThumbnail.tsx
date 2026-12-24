import { Building2, Car, Package, Wrench } from 'lucide-react';
import { useState } from 'react';
import type { StoreType } from '../../types/api';
import { resolveMediaUrl } from '../../utils/formatters';

interface MediaThumbnailProps {
  src?: string | null;
  alt: string;
  storeType?: StoreType;
  className?: string;
}

export function MediaThumbnail({
  src,
  alt,
  storeType = 'produto',
  className = 'h-20 w-24',
}: MediaThumbnailProps) {
  const [failed, setFailed] = useState(false);
  const resolved = resolveMediaUrl(src);

  const Icon =
    storeType === 'veiculo'
      ? Car
      : storeType === 'imovel'
        ? Building2
        : storeType === 'servico'
          ? Wrench
          : Package;

  if (!resolved || failed) {
    return (
      <div
        className={`flex items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 text-slate-400 shrink-0 ${className}`}
        aria-label={alt}
      >
        <Icon className="h-6 w-6 stroke-[1.75]" aria-hidden="true" />
      </div>
    );
  }

  return (
    <div
      className={`overflow-hidden rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 shrink-0 ${className}`}
    >
      <img
        src={resolved}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="h-full w-full object-cover"
      />
    </div>
  );
}
