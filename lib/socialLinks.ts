import type { SocialLinks } from "@/components/home/Footer";
import { createPublicClient } from "@/lib/supabase/public";

export const DEFAULT_SOCIAL_LINKS: SocialLinks = {
  instagram_url: "https://www.instagram.com/catalyst_mbcet/",
  linkedin_url: "https://www.linkedin.com/company/catalyst-mbcet/",
  discord_url: "https://discord.gg/catalyst",
  youtube_url: "https://www.youtube.com/@catalystmbcet",
};

/** Social links from site_settings (the same source the footer uses). */
export async function getSocialLinks(): Promise<SocialLinks> {
  try {
    const supabase = createPublicClient();
    const { data } = await supabase
      .from("site_settings")
      .select("instagram_url, linkedin_url, discord_url, youtube_url")
      .eq("id", "social_links")
      .maybeSingle();
    // Fall back per field so a blank or "#" value never renders a dead link
    const pick = (v: string | null | undefined, fallback: string) =>
      v && v.trim() && v.trim() !== "#" ? v.trim() : fallback;
    return {
      instagram_url: pick(data?.instagram_url, DEFAULT_SOCIAL_LINKS.instagram_url),
      linkedin_url: pick(data?.linkedin_url, DEFAULT_SOCIAL_LINKS.linkedin_url),
      discord_url: pick(data?.discord_url, DEFAULT_SOCIAL_LINKS.discord_url),
      youtube_url: pick(data?.youtube_url, DEFAULT_SOCIAL_LINKS.youtube_url),
    };
  } catch {
    return DEFAULT_SOCIAL_LINKS;
  }
}
