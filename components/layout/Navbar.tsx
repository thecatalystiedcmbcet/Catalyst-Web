"use client";
import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { isNavActive } from "@/app/utils/navActive";
import Image from "next/image";
import { HiOutlineMenuAlt3 } from "react-icons/hi";
import useNavbarStore from "@/app/utils/useNavbarStore";
import useIsAdmin from "@/app/utils/useIsAdmin";
import MuLearnLabel from "@/components/layout/MuLearnLabel";
import { useGSAP } from "@gsap/react";
import { gsap } from "@/lib/gsap";


type SubLink = { page: string; path: string };
type NavLink = { page: string; path: string; subLinks?: SubLink[]; adminOnly?: boolean };

const ALL_NAV_LINKS: NavLink[] = [
  { page: "Home", path: "/" },
  { page: "Events", path: "/events" },
  { page: "Achievements", path: "/achievements" },
  { page: "Catalyst Execom", path: "/execom" },
  {
    page: "µLearn",
    path: "/mulearn",
    subLinks: [
      { page: "µLearn Home", path: "/mulearn" },
      { page: "Execom", path: "/mulearn/execom" },
      { page: "Achievements", path: "/mulearn/achievements" },
    ],
  },
  {
    page: "More",
    path: "", // no page of its own: hover/click only opens the dropdown
    subLinks: [
      { page: "Web Team", path: "/dev-team" },
      { page: "Gallery", path: "/gallery" },
    ],
  },
  // Admin-only for now
  // Hidden for now; page still reachable at /certificate. Uncomment to restore.
  // { page: "Certificate", path: "/certificate", adminOnly: true },
];

const Navbar = () => {
  const isAdmin = useIsAdmin();
  const pathname = usePathname();
  const navLinks = ALL_NAV_LINKS.filter((link) => !link.adminOnly || isAdmin);
  const { toggleNavbar } = useNavbarStore();
  const [isVisible, setIsVisible] = useState(true);
  const navRef = useRef<HTMLDivElement>(null);

  useGSAP(() => {
    gsap.fromTo(
      navRef.current,
      { y: -100, opacity: 0 },
      { y: 0, opacity: 1, duration: 1, ease: "power3.out", delay: 0.2 }
    );
  }, { scope: navRef });

  useEffect(() => {
    let lastScrollY = window.scrollY;
    let ticking = false;

    const handleScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        const currentScrollY = window.scrollY;
        if (currentScrollY < 50) {
          setIsVisible(true);
        } else if (currentScrollY < lastScrollY) {
          setIsVisible(true);
        } else {
          setIsVisible(false);
        }
        lastScrollY = currentScrollY > 0 ? currentScrollY : 0;
        ticking = false;
      });
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <div ref={navRef} className={`flex fixed z-[500] top-4 left-4 right-4 lg:top-0 lg:left-0 lg:right-0 lg:w-screen rounded-[2rem] lg:rounded-none border border-white/20 lg:border-none py-3 px-6 lg:py-4 lg:px-14 justify-between bg-black/80 lg:bg-[#000000] backdrop-blur-2xl lg:backdrop-blur-none items-center text-white transition-transform duration-300 ${isVisible ? 'translate-y-0' : '-translate-y-[150%] lg:translate-y-0'}`}>
      <Link href={"/"} className="font-bold text-2xl">
        <Image className="h-10 lg:h-12 w-auto" style={{ width: "auto" }} width={160} height={40} src="/Catalyst_Logo_Navbar.png" alt="Catalyst Logo" />
      </Link>

      <div className="gap-12 hidden lg:flex">
        {navLinks.map((link, index) => {
          const active = link.path
            ? isNavActive(link.path, pathname)
            : !!link.subLinks?.some((sub) => isNavActive(sub.path, pathname));
          const labelClass = `text-sm font-secondary font-light text-white transition-opacity duration-300 ${active ? "opacity-100" : "opacity-70 group-hover:opacity-100"}`;
          return (
            <div key={index} className="relative w-fit group py-2">
              <div className="flex items-center gap-1 cursor-pointer">
                {link.path ? (
                  <Link
                    className={labelClass}
                    href={link.path}
                    aria-current={active ? "page" : undefined}
                  >
                    {link.page === "µLearn" ? <MuLearnLabel text={link.page} /> : link.page}
                  </Link>
                ) : (
                  <span className={labelClass}>{link.page}</span>
                )}
                {link.subLinks && (
                  <svg className="w-4 h-4 text-white transition-transform duration-300 group-hover:rotate-180" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                  </svg>
                )}
              </div>
              <div className={`${active ? "scale-100" : "scale-0 group-hover:scale-100"} transition-transform duration-300 ease-in-out origin-left h-[1px] w-full bg-white mt-1`}></div>

              {link.subLinks && (
                <div className={`absolute top-full ${index === navLinks.length - 1 ? "right-0" : "left-0"} pt-2 w-48 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-300 z-50 transform translate-y-2 group-hover:translate-y-0`}>
                  <div className="bg-black/95 border border-white/20 rounded-xl overflow-hidden flex flex-col py-2 backdrop-blur-md shadow-2xl">
                    {link.subLinks.map((subLink, subIndex) => (
                      <Link
                        key={subIndex}
                        href={subLink.path}
                        aria-current={isNavActive(subLink.path, pathname, true) ? "page" : undefined}
                        className={`px-5 py-3 text-sm font-secondary hover:text-white hover:bg-white/10 transition-colors ${isNavActive(subLink.path, pathname, true) ? "text-white bg-white/10" : "text-gray-300"}`}
                      >
                        {subLink.page}
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      <button
        onClick={toggleNavbar}
        className="lg:hidden p-1 -mr-1 cursor-pointer focus:outline-none"
        aria-label="Toggle Menu"
      >
        <HiOutlineMenuAlt3 size={30} />
      </button>
    </div>
  );
};

export default Navbar;
