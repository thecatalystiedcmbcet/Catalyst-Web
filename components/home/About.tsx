"use client";

import React, { useRef } from "react";
import { useGSAP } from "@gsap/react";
import { gsap } from "@/lib/gsap";

const About = () => {
  const container = useRef<HTMLElement>(null);

  useGSAP(() => {
    const tl = gsap.timeline({
      scrollTrigger: {
        trigger: container.current,
        start: "top 80%",
        once: true,
      },
    });

    tl.fromTo(
      ".about-title",
      { y: 30, opacity: 0 },
      { y: 0, opacity: 1, duration: 1, ease: "power3.out" }
    ).fromTo(
      ".about-text",
      { y: 20, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.8, stagger: 0.2, ease: "power3.out" },
      "-=0.6"
    );
  }, { scope: container });

  return (
    <section
      ref={container}
      className="relative text-white min-h-[70vh] md:min-h-screen py-16 md:py-0 flex flex-col justify-center mx-5 md:px-9 sm:mx-15"
      style={{ contain: 'layout' }}
    >
      {/* Background patterns */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none -z-10">
        <div data-parallax="0.4" className="absolute top-[-10%] left-[20%] w-120 h-120 rounded-full bg-white/2"></div>
        <div data-parallax="-0.25" className="absolute bottom-[-10%] right-[10%] w-100 h-100 rounded-full bg-white/2"></div>
        <div data-parallax="0.2" className="absolute top-[40%] right-[-10%] w-160 h-160 rounded-full bg-white/1"></div>
      </div>

      <div className="relative z-10 flex flex-col items-center text-center w-full">
        <h2 className="about-title event-header text-4xl font-primary mb-8 sm:text-5xl md:text-5xl lg:text-6xl font-normal tracking-widest uppercase">
          About Us
        </h2>

        <div className="flex flex-col gap-8 w-full">
          <p className="text-base md:text-lg lg:text-lg font-secondary text-white/80 leading-[1.8] about-text ">
            The Innovation and Entrepreneurship Development Centre of Mar Baselios College of Engineering and Technology, Catalyst was inaugurated in the year 2013 with a purpose of inspiring students to become independent engineers by exposing them to the world of Entrepreneurship through Innovation. The Centre aims in sharpening the skills of students, broadening their knowledge base and equipping them with technical and non-technical qualities that an engineer need.
          </p>
          <p className="text-base md:text-lg lg:text-lg font-secondary text-white/80 leading-[1.8] about-text">
            Rather than pushing students to startup, the center believes in inculcating the spirit in students. The members have identified the true joy of self-learning and they passionately involve in bringing life into their ideas, to solve the problems that they see around.
          </p>
        </div>
      </div>
    </section>
  );
};

export default About;
