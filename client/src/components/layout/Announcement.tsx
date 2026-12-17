import { useSettingsQuery } from '../../hooks/useQueries';

const FALLBACK_ANNOUNCEMENT =
  'School demo • Use sample details only. No real purchases or deliveries.';

export function Announcement() {
  const { data } = useSettingsQuery();
  const text = data?.announcement?.trim() || FALLBACK_ANNOUNCEMENT;

  return (
    <div
      role="region"
      aria-label="Classroom demonstration notice"
      className="no-print on-dark bg-[var(--ink)] text-[var(--ivory)] text-center px-4 py-2 text-[12px] tracking-[0.04em] leading-snug"
    >
      <p className="m-0">{text}</p>
    </div>
  );
}
