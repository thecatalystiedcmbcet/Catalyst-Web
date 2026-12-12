/* eslint-disable @next/next/no-img-element */
import { notFound, permanentRedirect } from "next/navigation";
import { connection } from "next/server";
import { cacheLife } from "next/cache";
import type { Metadata } from "next";
import localFont from "next/font/local";
import Image from "next/image";
import { Globe, Instagram, Linkedin } from "lucide-react";
import { createPublicClient } from "@/lib/supabase/public";

const display = localFont({
  src: "../../../public/fonts/ClashDisplay-Variable.woff2",
  weight: "200 700",
  display: "swap",
});

const plexMono = localFont({
  src: [
    { path: "../../../public/fonts/IBMPlexMono-Regular.ttf", weight: "400" },
    { path: "../../../public/fonts/IBMPlexMono-Medium.ttf", weight: "500" },
  ],
  display: "swap",
});

type Props = { params: Promise<{ year: string; username: string }> };

type HistoryItem = { year: string; title: string };
type Profile = {
  username: string;
  profile_year: number | null;
  name: string;
  photo_url: string | null;
  instagram: string | null;
  linkedin: string | null;
  website: string | null;
  history: HistoryItem[] | null;
};

// The [year] segment sits at the app root, so anything that isn't a 4-digit year
// must 404 rather than hit the database.
const isYear = (y: string) => /^\d{4}$/.test(y);

// Looks up by username only; the caller checks the year so stale-year links can redirect.
// "use cache" keeps metadata prerenderable even when the fetch fails at build time
// (error responses aren't cached by fetch); edits show up within a few minutes.
async function getProfile(username: string): Promise<Profile | null> {
  "use cache";
  cacheLife("minutes");
  let decoded: string;
  try {
    decoded = decodeURIComponent(username).toLowerCase();
  } catch {
    return null; // malformed escape sequence in the URL
  }
  const supabase = createPublicClient();
  // Usernames are stored lowercased, so exact match is enough. Avoid ILIKE:
  // `_` and `%` in usernames/URLs would act as wildcards.
  const { data } = await supabase
    .from("members")
    .select("username, profile_year, name, photo_url, instagram, linkedin, website, history")
    .eq("username", decoded)
    .not("profile_year", "is", null)
    .maybeSingle();
  return (data as Profile | null) ?? null;
}

// Required with Cache Components: gives the dynamic segments static params so the
// build can prerender them; real profiles are resolved at request time.
export async function generateStaticParams() {
  const supabase = createPublicClient();
  const { data } = await supabase
    .from("members")
    .select("username, profile_year")
    .not("username", "is", null)
    .not("profile_year", "is", null);
  const params = (data ?? []).map((m) => ({
    year: String(m.profile_year),
    username: m.username as string,
  }));
  return params.length > 0 ? params : [{ year: "2026", username: "dummy-profile" }];
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { year, username } = await params;
  if (!isYear(year)) return { title: "Not Found" };
  const profile = await getProfile(username);
  if (!profile) return { title: "Not Found" };
  const history = profile.history ?? [];
  const role = history[history.length - 1]?.title;
  return {
    title: profile.name,
    description: role ? `${profile.name} — ${role}` : profile.name,
    robots: { index: false },
  };
}

export default async function MemberProfilePage({ params }: Props) {
  await connection();
  const { year, username } = await params;
  if (!isYear(year)) notFound();
  const profile = await getProfile(username);
  if (!profile) notFound();

  // Member moved to a different execom year: send old links to the current URL
  if (String(profile.profile_year) !== year) {
    permanentRedirect(`/${profile.profile_year}/${profile.username}`);
  }

  const history = (profile.history ?? []).filter((h) => h.year && h.title);
  const role = history[history.length - 1]?.title;
  const socials = [
    { href: profile.instagram, label: "Instagram", Icon: Instagram },
    { href: profile.linkedin, label: "LinkedIn", Icon: Linkedin },
    { href: profile.website, label: "Website", Icon: Globe },
  ].filter((s): s is { href: string; label: string; Icon: typeof Globe } => !!s.href);

  const mono = plexMono.className;

  const Identity = (
    <div className="flex flex-col items-center text-center">
      {role && <p className={`${mono} pf-role uppercase tracking-wide`}>{role}</p>}
      <h1 className={`${display.className} pf-name mt-1 font-medium tracking-tight text-balance`}>
        {profile.name}
      </h1>
      {socials.length > 0 && (
        <div className="pf-socials mt-[0.6em] flex items-center gap-[0.9em]">
          {socials.map(({ href, label, Icon }) => (
            <a
              key={label}
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={label}
              className="transition-opacity hover:opacity-70"
            >
              <Icon className="h-[1em] w-[1em]" />
            </a>
          ))}
        </div>
      )}
    </div>
  );

  const History = history.length > 0 && (
    <ul className="pf-history flex flex-col text-center md:text-left">
      {history.map((h, i) => (
        <li key={i}>
          <p className={`${display.className} pf-year font-bold`}>{h.year}</p>
          <p className={`${mono} pf-title uppercase`}>{h.title}</p>
        </li>
      ))}
    </ul>
  );

  return (
    <main className="pf relative flex min-h-dvh flex-col overflow-hidden text-white">
      <style>{`
        .pf {
          background:
            repeating-linear-gradient(90deg, rgba(255,255,255,0.07) 0 6%, rgba(0,0,20,0.10) 6% 12%),
            linear-gradient(180deg, #29b3e3 0%, #1b46dc 24%, #0b24b4 50%, #03094a 100%);
        }
        .pf::before {
          content: "";
          position: absolute;
          inset: 0;
          opacity: 0.35;
          mix-blend-mode: overlay;
          pointer-events: none;
          background-image: url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='200' height='200'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>");
        }

        /* ---- Fluid sizing: mobile first (stacked, scrolls if needed) ---- */
        .pf-body   { padding: clamp(28px, 6vh, 64px) 20px clamp(24px, 5vh, 56px); }
        .pf-logos  { gap: clamp(14px, 4vw, 32px); }
        .pf-pin    { height: clamp(40px, 12vw, 64px); }
        .pf-brand  { font-size: clamp(14px, 4vw, 22px); }
        .pf-sub    { font-size: clamp(6.5px, 1.8vw, 10px); }
        .pf-x      { font-size: clamp(26px, 7vw, 44px); }
        .pf-mu     { height: clamp(36px, 11vw, 64px); width: auto; }
        .pf-main   { margin-top: clamp(28px, 6vh, 56px); gap: clamp(28px, 5vh, 48px); }
        .pf-left   { gap: clamp(18px, 3vh, 28px); }
        .pf-photo  { width: clamp(180px, min(64vw, 36vh), 320px); }
        .pf-role   { font-size: clamp(11px, 3.4vw, 16px); }
        .pf-name   { font-size: clamp(30px, 10vw, 52px); line-height: 1; }
        .pf-socials{ font-size: clamp(16px, 4.5vw, 20px); }
        .pf-history{ gap: clamp(16px, 3vh, 24px); }
        .pf-year   { font-size: clamp(16px, 4.6vw, 22px); line-height: 1.1; }
        .pf-title  { font-size: clamp(12.5px, 3.8vw, 18px); }
        .pf-strip  { font-size: clamp(16px, 4.5vw, 24px); padding-block: 0.55em; }
        .pf-strip span { padding-inline: 1.2em; }

        /* ---- Tablet / desktop: photo+name left, history right, fits one screen ---- */
        @media (min-width: 768px) {
          .pf-body  { padding: clamp(24px, 5vh, 72px) 32px; }
          .pf-pin   { height: clamp(48px, 7vh, 84px); }
          .pf-brand { font-size: clamp(16px, 2.4vh, 28px); }
          .pf-sub   { font-size: clamp(7px, 1.1vh, 12px); }
          .pf-x     { font-size: clamp(30px, 5vh, 56px); }
          .pf-mu    { height: clamp(44px, 7vh, 84px); }
          .pf-main  { margin-top: clamp(20px, 5vh, 64px); gap: clamp(28px, 4vw, 72px); }
          .pf-left  { gap: clamp(14px, 2.4vh, 28px); }
          .pf-photo { width: clamp(200px, min(30vw, 40vh), 440px); }
          .pf-role  { font-size: clamp(12px, min(1.4vw, 2vh), 22px); }
          .pf-name  { font-size: clamp(32px, min(4.2vw, 6.4vh), 76px); white-space: nowrap; }
          .pf-socials { font-size: clamp(16px, 2.4vh, 26px); }
          .pf-history { gap: clamp(14px, 3vh, 32px); padding-top: clamp(0px, 3vh, 40px); }
          .pf-year  { font-size: clamp(17px, min(1.8vw, 2.8vh), 30px); }
          .pf-title { font-size: clamp(13px, min(1.5vw, 2.4vh), 26px); }
          .pf-strip { font-size: clamp(18px, min(1.9vw, 3vh), 30px); }
        }

        @keyframes pf-marquee { to { transform: translateX(-50%); } }
        .pf-marquee { animation: pf-marquee 25s linear infinite; }
        @media (prefers-reduced-motion: reduce) { .pf-marquee { animation: none; } }
      `}</style>

      <div className="pf-body relative z-10 flex flex-1 flex-col items-center justify-center">
        {/* Logos */}
        <div className="pf-logos flex items-center">
          <div className="flex flex-col items-center">
            <img src="/hero_logo.png" alt="Catalyst" className="pf-pin w-auto" />
            <span className={`${display.className} pf-brand mt-[0.15em] font-bold leading-none`}>
              Catalyst
            </span>
            <span className={`${display.className} pf-sub font-bold tracking-tight whitespace-nowrap`}>
              MAR BASELIOS IEDC
            </span>
          </div>
          <span className="pf-x font-extralight leading-none">×</span>
          <img src="/mulearn_mbcet_white.png" alt="μLearn MBCET" className="pf-mu" />
        </div>

        {/* Body: stacked on mobile, photo+name left / history right from md */}
        <div className="pf-main flex w-full max-w-6xl flex-col items-center md:flex-row md:items-start md:justify-center">
          <div className="pf-left flex flex-col items-center">
            {profile.photo_url && (
              <Image
                src={profile.photo_url}
                alt={profile.name}
                width={640}
                height={640}
                sizes="320px"
                className="pf-photo aspect-square bg-white object-contain object-bottom grayscale"
              />
            )}
            {Identity}
          </div>
          {History && <div className="max-w-full">{History}</div>}
        </div>
      </div>

      {/* Marquee strip */}
      <div className="pf-strip relative z-10 overflow-hidden bg-white">
        <div className="pf-marquee flex w-max whitespace-nowrap">
          {[0, 1].map((set) => (
            <div key={set} className="flex shrink-0" aria-hidden={set === 1}>
              {Array.from({ length: 10 }).map((_, i) => (
                <span key={i} className={`${display.className} font-bold leading-none text-black`}>
                  Catalyst IEDC
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}
