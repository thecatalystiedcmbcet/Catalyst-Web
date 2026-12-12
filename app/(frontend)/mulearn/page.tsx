import React from "react";
import { Metadata } from "next";
import CampusStatistics from "@/components/CampusStatistics";
import DiscordSection from "@/components/DiscordSection";
import localFont from "next/font/local";
import { getSocialLinks } from "@/lib/socialLinks";

export const metadata: Metadata = {
  title: "μLearn",
  description: "GTech μLearn MBCET campus chapter. Explore peer-to-peer micro-learning, rankings, events, and workforce achievements.",
  alternates: {
    canonical: "/mulearn",
  },
  openGraph: {
    title: "μLearn | Catalyst",
    description: "GTech μLearn MBCET campus chapter. Explore peer-to-peer micro-learning, rankings, events, and workforce achievements.",
    url: "https://catalyst.mbcet.ac.in/mulearn",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "μLearn | Catalyst",
    description: "GTech μLearn MBCET campus chapter. Explore peer-to-peer micro-learning, rankings, events, and workforce achievements.",
  },
};

const monumentFont = localFont({
  src: "../../../public/fonts/MonumentExtended-Ultrabold.otf",
  display: "swap",
});

const poppinsFont = localFont({
  src: "../../../public/fonts/Poppins-Regular.ttf",
  display: "swap",
});
import Image from "next/image";


const MuLearn = async () => {
  const { discord_url } = await getSocialLinks();


  return (
    <div className="min-h-screen bg-transparent -mb-20 md:-mb-32">
      {/* Hero Section */}
      <section className="relative w-full h-[60vh] md:h-[75vh] flex flex-col items-center justify-end pb-8">
        {/* Masking the image so it fades its opacity to 0 at the bottom */}
        <div
          data-parallax="0.3"
          className="absolute inset-0 pointer-events-none -z-10"
          style={{
            maskImage: 'linear-gradient(to bottom, rgba(0,0,0,1) 85%, rgba(0,0,0,0) 100%)',
            WebkitMaskImage: 'linear-gradient(to bottom, rgba(0,0,0,1) 85%, rgba(0,0,0,0) 100%)'
          }}
        >
          <Image
            src="/mu.png"
            alt="MuLearn Group"
            fill
            className="object-cover object-center grayscale"
            priority
          />
        </div>

        {/* Content over the hero image/fade */}
        <div data-parallax="0.1" className="flex flex-col items-center z-10 w-full px-4 text-center mt-auto">
          {/* Action Buttons */}
          <div className="flex flex-wrap justify-center gap-4 mb-6">
            <a
              href="https://mulearn.org"
              target="_blank"
              rel="noopener noreferrer"
              className={`px-8 py-2.5 rounded-full border border-white/20 bg-[#1a1a1a]/80 backdrop-blur-md text-white ${poppinsFont.className} text-sm font-medium hover:bg-white/20 transition-all cursor-pointer`}
            >
              Join μLearn
            </a>
          </div>

          <h1 className={`text-[32px] md:text-[50px] ${monumentFont.className} font-normal leading-none tracking-normal text-white uppercase drop-shadow-2xl`}>
            MULEARN FOUNDATION
          </h1>
        </div>
      </section>

      {/* Description Section */}
      <section data-reveal className="max-w-6xl mx-auto px-6 mt-4 md:mt-6 text-center z-10 relative">
        <p className={`text-gray-300 ${poppinsFont.className} text-[15px] md:text-[18px] leading-[24px] md:leading-[30px] tracking-tight`}>
          GTech μLearn is a synergic philosophy of education, with a culture of mutual learning through micro peer groups.
          We are here to assist you in breaking through the echo chambers and free you from the shackles you have
          grounded yourself in. And we are one of the campuses of the foundation.
        </p>
      </section>

      {/* Campus Statistics Section */}
      <CampusStatistics />

      {/* Discord Section */}
      <DiscordSection discordUrl={discord_url} />
    </div>
  );
};

export default MuLearn;
