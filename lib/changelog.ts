/**
 * Website release notes shown on the admin dashboard (/admin/changelog).
 *
 * To add an entry, put a new object at the TOP of CHANGELOG. Keep the wording plain:
 * these notes are read by admins, not developers.
 */

export type ChangeKind = "new" | "improved" | "fixed";

export interface ChangeItem {
  kind: ChangeKind;
  text: string;
}

export interface ChangelogEntry {
  /** ISO date, YYYY-MM-DD. */
  date: string;
  title: string;
  changes: ChangeItem[];
}

export const CHANGELOG: ChangelogEntry[] = [
  {
    date: "2026-12-12",
    title: "Gallery, image storage and admin tools",
    changes: [
      { kind: "new", text: "Gallery is now a curved 3D carousel. Drag or swipe to browse, click a photo to see it full size." },
      { kind: "new", text: "Images you upload in the admin dashboard are automatically compressed and saved as WebP." },
      { kind: "new", text: "All existing images were converted to WebP, cutting stored image size by about 90% (roughly 700 MB down to 67 MB)." },
      { kind: "new", text: "Admin sidebar now shows Storage and Database usage against the plan limits." },
      { kind: "new", text: "Added this Release Notes page to the admin dashboard." },
      { kind: "new", text: "Navbar has a new \"More\" menu holding Web Team and Gallery." },
      { kind: "improved", text: "µLearn achievement cards now look and behave like the Catalyst achievement cards." },
      { kind: "improved", text: "The \"Join µLearn\" button opens mulearn.org, and the µLearn page's Join Discord button uses the same link as the footer." },
      { kind: "improved", text: "Featured achievement banners and member profile photos load faster and use less bandwidth." },
      { kind: "improved", text: "Updated the description under \"Our Pioneers\" on the home page." },
      { kind: "fixed", text: "Browser tab titles no longer repeat \"| Catalyst\" twice." },
      { kind: "fixed", text: "The navbar dropdown at the right edge no longer runs off the screen." },
    ],
  },
  {
    date: "2026-11-27",
    title: "Profiles, event links and admin speed",
    changes: [
      { kind: "new", text: "Members can have public profile pages with a username, website and career history." },
      { kind: "new", text: "Events now have readable, slug-based web addresses." },
      { kind: "improved", text: "Admin changes appear instantly on screen while they save in the background." },
      { kind: "improved", text: "The contact form is protected against bots." },
      { kind: "improved", text: "Smoother animations and better layouts across the site." },
      { kind: "improved", text: "The Certificate link is hidden from the navbar for now; the page itself still works." },
    ],
  },
  {
    date: "2026-08-09",
    title: "Activity point certificates",
    changes: [
      { kind: "new", text: "Students can request an activity point certificate, and admins review and issue them from the Certificates page." },
    ],
  },
  {
    date: "2026-07-21",
    title: "Admin dashboard launch",
    changes: [
      { kind: "new", text: "The admin dashboard, with event management, went live." },
    ],
  },
];
