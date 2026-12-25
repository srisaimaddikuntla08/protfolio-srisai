import Image from 'next/image';
import type { Cover, Pattern, Tone } from '@/lib/content/schema';
import { GeneratedCover } from './GeneratedCover';

type CoverMediaProps = {
  cover?: Cover;
  pattern: Pattern;
  tone: Tone;
  slug: string;
  name: string;
  sizes: string;
  priority?: boolean;
  decorative?: boolean;
  className?: string;
};

/**
 * Real cover image when provided in JSON, otherwise the deterministic generated
 * cover artwork. Remote URLs fall back to unoptimized delivery.
 */
export function CoverMedia({
  cover,
  pattern,
  tone,
  slug,
  name,
  sizes,
  priority,
  decorative,
  className,
}: CoverMediaProps) {
  if (!cover) {
    return (
      <GeneratedCover
        pattern={pattern}
        tone={tone}
        slug={slug}
        name={name}
        decorative={decorative}
        className={className}
      />
    );
  }

  const isRemote = /^https?:\/\//i.test(cover.src);
  return (
    <div className={`cover-art cover-image ${className ?? ''}`} data-tone={tone}>
      <Image
        src={cover.src}
        alt={decorative ? '' : cover.alt}
        aria-hidden={decorative || undefined}
        fill
        sizes={sizes}
        priority={priority}
        unoptimized={isRemote}
        className="object-cover"
        style={cover.position ? { objectPosition: cover.position } : undefined}
      />
    </div>
  );
}
