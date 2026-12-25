import type { SectionBar as SectionBarType } from '@/lib/content/schema';

export function SectionBar({ bar }: { bar: SectionBarType }) {
  return (
    <div className="section-bar">
      <span>{bar.left}</span>
    </div>
  );
}
