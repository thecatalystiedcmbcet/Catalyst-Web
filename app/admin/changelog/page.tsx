import { CHANGELOG, type ChangeKind } from "@/lib/changelog";

const KIND_STYLE: Record<ChangeKind, { label: string; className: string }> = {
  new: { label: "New", className: "bg-emerald-400/10 text-emerald-300 border-emerald-400/20" },
  improved: { label: "Improved", className: "bg-sky-400/10 text-sky-300 border-sky-400/20" },
  fixed: { label: "Fixed", className: "bg-amber-400/10 text-amber-300 border-amber-400/20" },
};

function formatDate(iso: string) {
  // Parse as UTC so the date never shifts a day with the viewer's timezone.
  return new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}

export default function ChangelogPage() {
  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-primary text-2xl text-white">Release Notes</h1>
        <p className="mt-2 font-secondary text-sm text-white/50">
          What changed on the website and the admin dashboard, newest first.
        </p>
      </div>

      <ol className="relative space-y-10 border-l border-white/10 pl-6 md:pl-8">
        {CHANGELOG.map((entry) => (
          <li key={entry.date} className="relative">
            <span className="absolute -left-[31px] md:-left-[39px] top-1.5 h-3 w-3 rounded-full border-2 border-[#0A0A0A] bg-white" />
            <time dateTime={entry.date} className="font-secondary text-xs uppercase tracking-widest text-white/40">
              {formatDate(entry.date)}
            </time>
            <h2 className="mt-1 font-secondary text-lg font-semibold text-white">{entry.title}</h2>

            <ul className="mt-4 space-y-2.5">
              {entry.changes.map((change, i) => {
                const style = KIND_STYLE[change.kind];
                return (
                  <li key={i} className="flex items-start gap-3">
                    <span
                      className={`mt-0.5 w-[4.5rem] shrink-0 rounded-md border px-2 py-0.5 text-center font-secondary text-[10px] font-semibold uppercase tracking-wider ${style.className}`}
                    >
                      {style.label}
                    </span>
                    <span className="font-secondary text-sm leading-relaxed text-white/75">{change.text}</span>
                  </li>
                );
              })}
            </ul>
          </li>
        ))}
      </ol>
    </div>
  );
}
