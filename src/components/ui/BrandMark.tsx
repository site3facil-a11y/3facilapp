interface BrandMarkProps {
  size?: 'sm' | 'md' | 'lg';
}

export function BrandMark({ size = 'md' }: BrandMarkProps) {
  const sizeClass =
    size === 'sm'
      ? 'h-7 w-7'
      : size === 'lg'
        ? 'h-12 w-12'
        : 'h-9 w-9';

  return (
    <img
      src="/brand-icon.png"
      alt="3Fácil"
      className={`object-contain shrink-0 select-none ${sizeClass}`}
      draggable={false}
    />
  );
}
