/* eslint-disable @next/next/no-img-element */
import { notFound } from "next/navigation";
import { connection } from "next/server";
import type { Metadata } from "next";
import localFont from "next/font/local";
import { Globe, Instagram, Linkedin } from "lucide-react";
import { createPublicClient } from "@/lib/supabase/public";

const grotesk = localFont({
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

type Props = { params: Promise<{ username: string }> };

type HistoryItem = { year: string; title: string };
type Profile = {
  name: string;
  photo_url: string | null;
  instagram: string | null;
  linkedin: string | null;
  website: string | null;
  history: HistoryItem[] | null;
};

async function getProfile(username: string): Promise<Profile | null> {
  const supabase = createPublicClient();
  const { data } = await supabase
    .from("members")
    .select("name, photo_url, instagram, linkedin, website, history")
    .ilike("username", username.toLowerCase())
    .maybeSingle();
  return (data as Profile | null) ?? null;
}

// Required with Cache Components: gives the dynamic segment a static param so the
// build can prerender it; real usernames are resolved at request time.
export async function generateStaticParams() {
  const supabase = createPublicClient();
  const { data } = await supabase.from("members").select("username").not("username", "is", null);
  const params = (data ?? []).map((m) => ({ username: m.username as string }));
  return params.length > 0 ? params : [{ username: "dummy-profile" }];
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { username } = await params;
  const profile = await getProfile(decodeURIComponent(username));
  if (!profile) return { title: "Not Found" };
  const history = profile.history ?? [];
  const role = history[history.length - 1]?.title;
  return {
    title: `${profile.name} | Catalyst`,
    description: role ? `${profile.name} — ${role}` : profile.name,
    robots: { index: false },
  };
}

export default async function MemberProfilePage({ params }: Props) {
  await connection();
  const { username } = await params;
  const profile = await getProfile(decodeURIComponent(username));
  if (!profile) notFound();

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
      {role && (
        <p className={`${mono} text-[13px] md:text-[18px] uppercase tracking-wide text-white`}>
          {role}
        </p>
      )}
      <h1
        className={`${grotesk.className} mt-1 text-[40px] md:text-[56px] font-medium leading-none tracking-tight text-white whitespace-nowrap`}
      >
        {profile.name}
      </h1>
      {socials.length > 0 && (
        <div className="mt-4 flex items-center gap-4 text-white">
          {socials.map(({ href, label, Icon }) => (
            <a key={label} href={href} target="_blank" rel="noopener noreferrer" aria-label={label}>
              <Icon className="h-4 w-4 md:h-5 md:w-5" />
            </a>
          ))}
        </div>
      )}
    </div>
  );

  const History = history.length > 0 && (
    <ul className="flex flex-col gap-5 md:gap-4 text-center md:text-left">
      {history.map((h, i) => (
        <li key={i}>
          <p className={`${grotesk.className} text-[17px] md:text-[22px] font-bold leading-tight text-white`}>
            {h.year}
          </p>
          <p className={`${mono} text-[14px] md:text-[20px] uppercase text-white`}>{h.title}</p>
        </li>
      ))}
    </ul>
  );

  return (
    <main className="profile-bg relative flex min-h-dvh flex-col overflow-hidden text-white">
      <style>{`
        .profile-bg {
          background:
            repeating-linear-gradient(90deg, rgba(255,255,255,0.07) 0 6%, rgba(0,0,20,0.10) 6% 12%),
            linear-gradient(180deg, #29b3e3 0%, #1b46dc 24%, #0b24b4 50%, #03094a 100%);
        }
        .profile-bg::before {
          content: "";
          position: absolute;
          inset: 0;
          opacity: 0.35;
          mix-blend-mode: overlay;
          pointer-events: none;
          background-image: url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='200' height='200'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>");
        }
        @keyframes profile-marquee { to { transform: translateX(-50%); } }
        .profile-marquee { animation: profile-marquee 25s linear infinite; }
        @media (prefers-reduced-motion: reduce) { .profile-marquee { animation: none; } }
      `}</style>

      <div className="relative z-10 flex flex-1 flex-col items-center justify-center px-6 py-12">
        {/* Logos */}
        <div className="flex items-center gap-5 md:gap-8">
          <div className="flex flex-col items-center">
            <img src="/hero_logo.png" alt="Catalyst" className="h-12 w-auto md:h-[72px]" />
            <span className={`${grotesk.className} mt-1 text-[15px] md:text-[24px] font-bold leading-none`}>
              Catalyst
            </span>
            <span className={`${grotesk.className} text-[7px] md:text-[11px] font-bold tracking-tight`}>
              MAR BASELIOS IEDC
            </span>
          </div>
          <span className="text-3xl md:text-5xl font-extralight leading-none">×</span>
          <div className="flex flex-col items-end">
            <img
              src="/MuLearn_Writing_Text.svg"
              alt="μLearn"
              className="h-9 w-auto md:h-14"
              style={{ filter: "brightness(0) invert(1)" }}
            />
            <span className={`${grotesk.className} text-[11px] md:text-[20px] opacity-90`}>MBCET</span>
          </div>
        </div>

        {/* Body: stacked on mobile, photo+name left / history right on desktop */}
        <div className="mt-10 flex w-full max-w-5xl flex-col items-center gap-8 md:mt-14 md:flex-row md:items-start md:justify-center md:gap-14">
          <div className="flex flex-col items-center gap-6">
            {profile.photo_url && (
              <img
                src={profile.photo_url}
                alt={profile.name}
                className="aspect-square w-[230px] bg-white object-cover grayscale md:w-[340px]"
              />
            )}
            {Identity}
          </div>
          {History && <div className="md:pt-9">{History}</div>}
        </div>
      </div>

      {/* Marquee strip */}
      <div className="relative z-10 overflow-hidden bg-white py-3 md:py-4">
        <div className="profile-marquee flex w-max whitespace-nowrap">
          {[0, 1].map((set) => (
            <div key={set} className="flex shrink-0">
              {Array.from({ length: 8 }).map((_, i) => (
                <span
                  key={i}
                  className={`${grotesk.className} px-6 text-[20px] md:px-8 md:text-[24px] font-bold text-black`}
                >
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
