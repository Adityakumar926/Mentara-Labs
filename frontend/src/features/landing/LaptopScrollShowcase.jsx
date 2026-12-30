import React, { useState, useRef } from "react";
import { motion, AnimatePresence, useScroll, useTransform, useSpring, useMotionValueEvent } from "framer-motion";
import {
  Atom, Bot, GraduationCap, PenTool, Compass, Layers,
  Sparkles, CheckCircle2
} from "lucide-react";
const LaptopClothScreen = React.lazy(() => import("./LaptopClothScreen"));

const FEATURES = [
  {
    id: 1,
    number: "01",
    tag: "CAMBRIDGE PRIMARY",
    title: "Cambridge Primary",
    description: "Empower young minds with interactive lessons, 3D science labs, and drawing worksheets built for Cambridge Primary Stage 1 to 6.",
    image: "/Cambridge Primary Presentation Suites (1).png",
    accent: "from-cyan-500 to-teal-500",
    glowColor: "rgba(6, 182, 212, 0.35)",
    badgeBg: "bg-cyan-50/90 text-cyan-700 border-cyan-300/70",
    icon: Atom,
    highlights: [
      "Interactive models & engaging animations",
      "Aligned with Cambridge Primary Stage 1 to 6"
    ]
  },
  {
    id: 2,
    number: "02",
    tag: "STUDENT DASHBOARD",
    title: "Student Dashboard",
    description: "Track study streaks, complete drawable activities, monitor checkpoint progress, and learn alongside GOGO AI Tutor 24/7.",
    image: "/Gemini_Generated_Image_vne4cbvne4cbvne4 (1).png",
    accent: "from-purple-500 to-indigo-500",
    glowColor: "rgba(168, 85, 247, 0.35)",
    badgeBg: "bg-purple-50/90 text-purple-700 border-purple-300/70",
    icon: Bot,
    highlights: [
      "Study streaks & drawable checkpoint progress",
      "Built-in GOGO AI Tutor assistance 24/7"
    ]
  },
  {
    id: 3,
    number: "03",
    tag: "CURRICULUM EXCELLENCE",
    title: "Curriculum Excellence",
    description: "Take a look inside the modern teacher learning suite built specifically for Cambridge Primary Stage 1 to 6.",
    image: "/Gemini_Generated_Image_d2quaad2quaad2qu (1).png",
    accent: "from-emerald-500 to-teal-500",
    glowColor: "rgba(16, 185, 129, 0.35)",
    badgeBg: "bg-emerald-50/90 text-emerald-700 border-emerald-300/70",
    icon: GraduationCap,
    highlights: [
      "Designed specifically for Cambridge curriculums",
      "Real-time desktop & tablet responsiveness"
    ]
  },
  {
    id: 4,
    number: "04",
    tag: "INTERACTIVE BOARD",
    title: "Interactive Board",
    description: "Write, draw, and explain live with drawing and laser pens.",
    image: "/assets/laptop_1.webp",
    accent: "from-sky-500 to-cyan-500",
    glowColor: "rgba(14, 165, 233, 0.35)",
    badgeBg: "bg-sky-50/90 text-sky-700 border-sky-300/70",
    icon: PenTool,
    highlights: [
      "Smooth multi-stroke canvas drawings",
      "Live laser pointer & annotation pens"
    ]
  },
  {
    id: 5,
    number: "05",
    tag: "GEOMETRY TOOLS",
    title: "Geometry Tools",
    description: "Draw angles and measure lengths with virtual rulers and protractors.",
    image: "/assets/laptop_4.webp",
    accent: "from-amber-500 to-orange-500",
    glowColor: "rgba(245, 158, 11, 0.35)",
    badgeBg: "bg-amber-50/90 text-amber-700 border-amber-300/70",
    icon: Compass,
    highlights: [
      "Virtual rotating protractor & ruler measurements",
      "Dynamic shape creation & grid snapping"
    ]
  },
  {
    id: 6,
    number: "06",
    tag: "DIFFICULTY LEVELS",
    title: "Difficulty Levels",
    description: "Questions aligned with Foundation, Developing, and Secure stages.",
    image: "/assets/laptop_5.webp",
    accent: "from-rose-500 to-red-500",
    glowColor: "rgba(244, 63, 94, 0.35)",
    badgeBg: "bg-rose-50/90 text-rose-700 border-rose-300/70",
    icon: Layers,
    highlights: [
      "Foundation, Developing, and Secure stages",
      "Adaptive difficulty progression"
    ]
  }
];

function StepProgressDot({ feat, index, activeIndex, totalCount, smoothScrollProgress, onSelect }) {
  const numPairs = totalCount - 1;
  const startP = 0.08;
  const spanP = 0.82;
  const segStart = index === 0 ? 0.0 : startP + ((index - 0.35) / numPairs) * spanP;
  const segEnd = index < numPairs ? startP + ((index + 0.65) / numPairs) * spanP : 0.94;
  const fillScaleX = useTransform(smoothScrollProgress, [segStart, segEnd], [0, 1]);

  const isActive = index === activeIndex;
  const isPast = index < activeIndex;

  return (
    <button
      onClick={() => onSelect(index)}
      aria-label={`Jump to ${feat.title}`}
      className={`relative h-2 sm:h-2.5 rounded-full overflow-hidden transition-all duration-500 cursor-pointer ${
        isActive
          ? "w-10 sm:w-14 bg-slate-300/80 shadow-[0_0_12px_rgba(6,182,212,0.3)]"
          : isPast
          ? `w-2.5 sm:w-3 bg-gradient-to-r ${feat.accent} opacity-75`
          : "w-2 sm:w-2.5 bg-slate-300 hover:bg-slate-400"
      }`}
    >
      {isActive && (
        <motion.span
          style={{ scaleX: fillScaleX, transformOrigin: "left" }}
          className={`absolute inset-0 rounded-full bg-gradient-to-r ${feat.accent}`}
        />
      )}
    </button>
  );
}

function FeatureSelectorPill({ feat, index, activeIndex, totalCount, smoothScrollProgress, onSelect }) {
  const numPairs = totalCount - 1;
  const startP = 0.08;
  const spanP = 0.82;
  // Sync fill 0% -> 100% cleanly across the exact scroll window where this pill is active
  const segStart = index === 0 ? 0.02 : startP + ((index - 0.35) / numPairs) * spanP;
  const segEnd = index < numPairs ? startP + ((index + 0.65) / numPairs) * spanP : 0.94;
  const fillScaleX = useTransform(smoothScrollProgress, [segStart, segEnd], [0, 1]);

  const isActive = index === activeIndex;
  const isPast = index < activeIndex;
  const FIcon = feat.icon;

  return (
    <button
      onClick={() => onSelect(index)}
      className={`relative overflow-hidden px-2.5 py-1.5 sm:px-3 sm:py-2 rounded-xl text-[11px] sm:text-xs font-semibold flex items-center gap-1.5 sm:gap-2 transition-all duration-300 cursor-pointer border ${
        isActive
          ? "bg-slate-900 text-white border-slate-800 shadow-[0_8px_20px_rgba(15,23,42,0.24)] scale-[1.025]"
          : isPast
          ? "bg-white/95 text-slate-700 border-slate-200/90 hover:bg-white"
          : "bg-white/85 text-slate-600 border-slate-200/80 hover:bg-white hover:text-slate-900"
      }`}
    >
      {/* Live Glowing Liquid Scroll-Progress Fill inside the Active Pill */}
      {isActive && (
        <>
          <motion.span
            aria-hidden="true"
            style={{ scaleX: fillScaleX, transformOrigin: "left" }}
            className={`pointer-events-none absolute inset-0 bg-gradient-to-r ${feat.accent} opacity-35`}
          />
          <motion.span
            aria-hidden="true"
            style={{ scaleX: fillScaleX, transformOrigin: "left" }}
            className={`pointer-events-none absolute bottom-0 left-0 right-0 h-[3px] bg-gradient-to-r ${feat.accent} shadow-[0_0_10px_rgba(56,189,248,0.8)]`}
          />
        </>
      )}

      {/* Subtle completed underline for already-scrolled features */}
      {isPast && (
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute bottom-0 left-0 right-0 h-[2px] bg-gradient-to-r ${feat.accent} opacity-50`}
        />
      )}

      <FIcon
        className={`relative z-10 h-3 w-3 sm:h-3.5 sm:w-3.5 shrink-0 transition-colors ${
          isActive ? "text-cyan-300" : isPast ? "text-teal-500" : "text-slate-400"
        }`}
      />
      <span className="relative z-10 truncate">{feat.title}</span>
    </button>
  );
}

export default function LaptopScrollShowcase() {
  const containerRef = useRef(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const targetPosRef = useRef(0);

  // Eagerly preload all feature images into browser cache on mount for zero-lag instant switching
  React.useEffect(() => {
    FEATURES.forEach((feat) => {
      const img = new Image();
      img.src = feat.image;
    });
  }, []);

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start start", "end end"]
  });

  // Anchored upright positioning for seamless scroll stability
  const rawLaptopX = useTransform(
    scrollYProgress,
    [0, 1],
    [0, 0]
  );
  const laptopX = useSpring(rawLaptopX, {
    stiffness: 80,
    damping: 25,
  });

  // Dynamic glare shift across glass screen
  const rawGlareX = useTransform(scrollYProgress, [0, 1], [-30, 30]);
  const glareX = useSpring(rawGlareX, { stiffness: 50, damping: 25 });

  // Spring-smoothed scroll progress for silky, zero-jitter cloth timeline scrubbing
  const smoothScrollProgress = useSpring(scrollYProgress, {
    stiffness: 65,
    damping: 24,
    mass: 0.7,
  });

  // Continuous timeline target [0.0 .. 5.0] + clean top/bottom snap when at start or end of showcase
  useMotionValueEvent(smoothScrollProgress, "change", (latest) => {
    const numPairs = FEATURES.length - 1; // 5 transitions (0..5)
    const startP = 0.08;
    const endP = 0.90;
    const clamped = Math.max(0, Math.min(1, (latest - startP) / (endP - startP)));
    targetPosRef.current = clamped * numPairs;
  });

  // Instant edge guard on raw scrollYProgress so scrolling above top always rests cleanly on Photo 1,
  // and scrolling past bottom always rests cleanly on Last Photo with zero half-peeled cloth remaining!
  useMotionValueEvent(scrollYProgress, "change", (raw) => {
    const numPairs = FEATURES.length - 1;
    if (raw <= 0.03) {
      targetPosRef.current = -1; // sentinel: snap immediately to first photo (0)
      setActiveIndex(0);
    } else if (raw >= 0.96) {
      targetPosRef.current = numPairs + 1; // sentinel: snap immediately to last photo (numPairs)
      setActiveIndex(numPairs);
    }
  });

  const handleVisualIndexChange = React.useCallback((idx) => {
    setActiveIndex((prev) => (prev === idx ? prev : idx));
  }, []);

  const activeFeature = FEATURES[activeIndex] || FEATURES[0];
  const IconComponent = activeFeature.icon;

  const scrollToFeatureIndex = (index) => {
    if (!containerRef.current) return;
    const sectionTop = containerRef.current.getBoundingClientRect().top + window.scrollY;
    const sectionHeight = containerRef.current.offsetHeight;
    const maxScroll = sectionHeight - window.innerHeight;
    const numPairs = FEATURES.length - 1;
    // Land cleanly inside the flat hold zone of the chosen feature
    const progress = 0.08 + (index / numPairs) * 0.82;
    window.scrollTo({
      top: sectionTop + maxScroll * progress,
      behavior: "smooth"
    });
  };

  return (
    <div
      className="relative"
      style={{
        background: "linear-gradient(90deg, #D2ECFC 0%, #D4EEDD 20%, #D7F0E2 50%, #D4EEDD 80%, #D2ECFC 100%)",
      }}
    >
      {/* ── BACKGROUND LAYER (img_3): Sticky during showcase scroll, then scrolls UP naturally with the section at the end ── */}
      <div
        className="absolute inset-0 pointer-events-none z-0"
        style={{
          maskImage: "linear-gradient(to bottom, transparent 0px, rgba(0,0,0,0.5) 42px, black 105px, black calc(100% - 105px), rgba(0,0,0,0.5) calc(100% - 42px), transparent 100%)",
          WebkitMaskImage: "linear-gradient(to bottom, transparent 0px, rgba(0,0,0,0.5) 42px, black 105px, black calc(100% - 105px), rgba(0,0,0,0.5) calc(100% - 42px), transparent 100%)",
        }}
      >
        <div className="sticky top-0 h-screen w-full overflow-hidden">
          <picture className="block w-full h-full">
            <source media="(min-width: 1024px)" srcSet="/img_3.png" />
            <img
              src="/showcase-mobile-bg.webp"
              alt="Platform Highlights Static Background"
              className="w-full h-full object-cover object-bottom lg:object-fill lg:object-center"
            />
          </picture>
        </div>
      </div>

      {/* Soft Feather Blur across top fade-in zone */}
      <div
        className="absolute inset-x-0 top-0 h-24 sm:h-28 pointer-events-none z-20"
        style={{
          backdropFilter: "blur(12px)",
          WebkitBackdropFilter: "blur(12px)",
          maskImage: "linear-gradient(to bottom, transparent 2%, rgba(0,0,0,0.7) 45%, transparent 100%)",
          WebkitMaskImage: "linear-gradient(to bottom, transparent 2%, rgba(0,0,0,0.7) 45%, transparent 100%)",
        }}
      />

      {/* Soft Feather Blur across bottom fade-out zone */}
      <div
        className="absolute inset-x-0 bottom-0 h-24 sm:h-28 pointer-events-none z-20"
        style={{
          backdropFilter: "blur(12px)",
          WebkitBackdropFilter: "blur(12px)",
          maskImage: "linear-gradient(to top, transparent 2%, rgba(0,0,0,0.7) 45%, transparent 100%)",
          WebkitMaskImage: "linear-gradient(to top, transparent 2%, rgba(0,0,0,0.7) 45%, transparent 100%)",
        }}
      />

      {/* INTRO HEADER SECTION */}
      <section className="relative text-slate-800 z-10">
        <div className="pt-14 pb-4 sm:pt-16 sm:pb-6 text-center max-w-4xl mx-auto px-6">
          <span className="font-mono text-[10.5px] uppercase tracking-[0.24em] text-cyan-700 font-semibold px-4 py-1.5 rounded-full border border-white/90 bg-[#FAFBFD]/90 inline-block mb-4 shadow-[4px_6px_14px_rgba(200,212,236,0.35),-4px_-4px_12px_rgba(255,255,255,0.9)] backdrop-blur-sm">
            · PLATFORM HIGHLIGHTS
          </span>
          <h2 className="font-display font-doodle text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight leading-tight text-slate-800">
            Everything You Need to{" "}
            <span className="bg-gradient-to-r from-cyan-600 via-indigo-600 to-purple-600 bg-clip-text text-transparent">
              Teach, Learn, Practice & Excel
            </span>
          </h2>
          <p className="mt-4 text-slate-600 text-base leading-relaxed font-normal max-w-2xl mx-auto">
            Mentara Learning brings the complete Cambridge Primary suite onto one smart,
            interactive platform built for both educators and students.
          </p>
        </div>
      </section>

      {/* SCROLL ENGINE TRACK SECTION */}
      <section
        ref={containerRef}
        id="features-showcase"
        className="relative h-[620vh] text-slate-800 font-sans selection:bg-purple-100 z-10"
      >
        {/* STICKY VIEWPORT CONTAINER */}
        <div className="sticky top-0 h-screen w-full overflow-hidden">
          <div className="relative h-full w-full flex items-center justify-center py-4 sm:py-6 z-10">

            {/* Ambient Animated Glow */}
            <motion.div
              className="absolute w-[640px] h-[440px] rounded-full blur-[150px] opacity-20 pointer-events-none transition-all duration-700"
              style={{
                background: activeFeature.glowColor,
                top: "28%",
                left: "22%"
              }}
            />

            {/* MAIN DUAL-COLUMN LAYOUT */}
            <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-12 w-full grid grid-cols-1 lg:grid-cols-12 gap-3 sm:gap-5 lg:gap-10 xl:gap-12 items-center relative z-10">

              {/* LEFT COLUMN: REALISTIC FRONT-FACING LAPTOP (7 COLS) */}
              <div className="lg:col-span-7 flex flex-col items-center justify-center relative w-full">
                {/* 
                  Full-size laptop wrapper with height-safe cap:
                  - Preserves the full 515px (lg) / 572px (xl) laptop size on standard & large screens,
                    and smoothly scales with `76vh`/`78vh` only when the browser window height is very short.
                  - Uses an inner `w-full aspect-[100/36]` spacer matching the true protrusion of `/cheerful_boy_peeking.png`
                    (`88% width * 0.80 image ratio * 51.7% = 36.4%` of laptop width).
                */}
                <motion.div
                  style={{ x: laptopX }}
                  className="w-full max-w-[min(82vw,310px,38vh)] sm:max-w-[min(86vw,410px,48vh)] md:max-w-[min(90vw,460px,56vh)] lg:max-w-[min(100%,515px,76vh)] xl:max-w-[min(100%,572px,78vh)] relative select-none mx-auto"
                >
                  {/* Exact top space for the 3D character peeking above the lid (36% of THIS laptop's width) */}
                  <div className="w-full aspect-[100/36] pointer-events-none" aria-hidden="true" />

                  <div className="relative w-full">
                    {/* 3D CHARACTER HOLDING LAPTOP */}
                    <img
                      src="/cheerful_boy_peeking.png"
                      alt="Cheerful Boy Holding Laptop"
                      className="absolute top-0 w-[88%] max-w-none pointer-events-none select-none z-30"
                      style={{
                        right: "-14%",
                        transform: "translateY(-51.7%)",
                      }}
                      loading="eager"
                    />

                    {/* LAPTOP SCREEN / LID (100% STRAIGHT & FRONT-FACING) */}
                    <div className="relative w-full aspect-[16/10] bg-zinc-900 rounded-t-[14px] sm:rounded-t-[20px] p-1.5 sm:p-2.5 xl:p-3 shadow-[0_20px_60px_rgba(0,0,0,0.9)] border border-zinc-700/80 border-b-0 overflow-hidden ring-1 ring-white/10 z-20">
                      
                      {/* REALISTIC WEBCAM & BEZEL NOTCH */}
                      <div className="absolute top-0 inset-x-0 flex justify-center z-30 pointer-events-none">
                        <div className="bg-zinc-950 px-3.5 py-1 rounded-b-lg border-b border-x border-zinc-800/80 flex items-center gap-1.5 shadow-sm">
                          <div className="w-1.5 h-1.5 rounded-full bg-zinc-800 ring-1 ring-zinc-700/60" />
                          <div className="w-1 h-1 rounded-full bg-emerald-500/90 animate-pulse" />
                        </div>
                      </div>

                      {/* MOCK BROWSER HEADER BAR INSIDE DISPLAY */}
                      <div className="h-6 sm:h-7 w-full bg-zinc-950/95 backdrop-blur-md border-b border-white/10 px-3 flex items-center justify-between z-20 relative text-[11px] font-mono text-zinc-400 rounded-t-lg">
                        <div className="flex items-center gap-1.5">
                          <span className="w-2.5 h-2.5 rounded-full bg-rose-500/80 inline-block" />
                          <span className="w-2.5 h-2.5 rounded-full bg-amber-500/80 inline-block" />
                          <span className="w-2.5 h-2.5 rounded-full bg-emerald-500/80 inline-block" />
                        </div>
                        <div className="flex items-center gap-2 bg-zinc-900/90 px-3 py-0.5 rounded-full border border-white/5 text-[10px] sm:text-[10.5px] text-zinc-300 font-medium">
                          <span className="text-cyan-400 font-bold">https://</span>
                          <span>mentara.app/feature/{activeFeature.id}</span>
                        </div>
                        <div className="flex items-center gap-1.5 text-zinc-500">
                          <Sparkles className="h-3 w-3 text-cyan-400" />
                          <span className="hidden sm:inline text-[10px] uppercase font-bold text-zinc-400">PLATFORM</span>
                        </div>
                      </div>

                      {/* SCREEN CONTENT VIEWPORT — Real-Time 3D WebGL Cloth-Peel Unveil */}
                      <div className="relative w-full h-[calc(100%-24px)] sm:h-[calc(100%-28px)] bg-zinc-950 overflow-hidden rounded-b-sm">
                        {/* DYNAMIC SPECULAR GLASS REFLECTION */}
                        <motion.div
                          style={{ x: glareX }}
                          className="absolute inset-0 bg-gradient-to-tr from-transparent via-white/[0.03] to-white/[0.07] pointer-events-none z-20"
                        />

                        {/* REAL 3D CLOTH-PEEL WEBGL TRANSITION ENGINE */}
                        <React.Suspense
                          fallback={
                            <img
                              src={activeFeature.image}
                              alt={activeFeature.title}
                              className="w-full h-full object-cover object-top select-none"
                            />
                          }
                        >
                          <LaptopClothScreen
                            features={FEATURES}
                            targetPosRef={targetPosRef}
                            activeIndex={activeIndex}
                            onVisualIndexChange={handleVisualIndexChange}
                          />
                        </React.Suspense>
                      </div>
                    </div>

                    {/* HINGE BAR */}
                    <div className="w-[99%] mx-auto h-1.5 bg-gradient-to-r from-zinc-900 via-zinc-700 to-zinc-900 border-t border-zinc-800" />

                    {/* REALISTIC LAPTOP BOTTOM BASE CHASSIS */}
                    <div className="relative w-[105%] -ml-[2.5%] h-3 sm:h-4 bg-gradient-to-b from-zinc-700 via-zinc-800 to-zinc-900 rounded-b-[14px] sm:rounded-b-[18px] border-t border-zinc-500/40 shadow-[0_15px_35px_rgba(0,0,0,0.9)] flex items-start justify-center">
                      {/* THUMB NOTCH OPENING CUTOUT */}
                      <div className="w-16 sm:w-20 h-1 sm:h-1.5 bg-zinc-950/90 rounded-b-md border-b border-x border-zinc-600/30" />
                    </div>

                    {/* UNDERGLOW REFLECTION */}
                    <div className="w-[92%] mx-auto h-3 bg-cyan-500/20 blur-lg rounded-full -mt-1 opacity-70 pointer-events-none" />
                  </div>
                </motion.div>
              </div>

              {/* RIGHT COLUMN: ACTIVE FEATURE DETAILS (5 COLS) — Crisp pastel clay card on mobile, transparent on desktop */}
              <div className="lg:col-span-5 relative overflow-hidden lg:overflow-visible flex flex-col justify-center bg-white/95 backdrop-blur-xl border border-white rounded-[26px] p-4 sm:p-5 shadow-[0_18px_40px_rgba(148,163,184,0.28),inset_0_2px_4px_rgba(255,255,255,0.95)] lg:bg-transparent lg:backdrop-blur-none lg:border-0 lg:rounded-none lg:p-0 lg:shadow-none">
                {/* Mobile-only active gradient accent hairline across top edge */}
                <div className={`lg:hidden absolute top-0 inset-x-0 h-1 bg-gradient-to-r ${activeFeature.accent}`} />

                {/* TOP ROW: Subheader Badge + Progress Step Dots (aligned cleanly on mobile, stacked on desktop) */}
                <div className="flex items-center justify-between gap-2 lg:flex-col lg:items-start mb-2.5 lg:mb-0">
                  <div className="inline-flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3.5 py-1 sm:py-1.5 rounded-full border border-slate-200/80 bg-slate-50/90 lg:bg-white/90 backdrop-blur-md w-fit lg:mb-3 xl:mb-4 shadow-2xs lg:shadow-sm">
                    <Sparkles className="h-3 w-3 sm:h-3.5 sm:w-3.5 text-cyan-500 animate-pulse" />
                    <span className="font-mono text-[9px] sm:text-[11px] font-extrabold uppercase tracking-widest text-slate-700">
                      PLATFORM CAPABILITIES
                    </span>
                  </div>

                  {/* FEATURE PROGRESS STEP INDICATORS (Live Scroll-Fill Gauge on Mobile & Desktop) */}
                  <div className="flex items-center gap-1.5 sm:gap-2 lg:mb-3 xl:mb-5">
                    {FEATURES.map((feat, index) => (
                      <StepProgressDot
                        key={feat.id}
                        feat={feat}
                        index={index}
                        activeIndex={activeIndex}
                        totalCount={FEATURES.length}
                        smoothScrollProgress={smoothScrollProgress}
                        onSelect={scrollToFeatureIndex}
                      />
                    ))}
                  </div>
                </div>

                {/* DYNAMIC FEATURE CONTENT DISPLAY */}
                <AnimatePresence mode="wait">
                  <motion.div
                    key={activeFeature.id}
                    initial={{ opacity: 0, y: 12, filter: "blur(3px)" }}
                    animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                    exit={{ opacity: 0, y: -12, filter: "blur(3px)" }}
                    transition={{ duration: 0.38, ease: [0.22, 1, 0.36, 1] }}
                    className="space-y-1.5 sm:space-y-2 xl:space-y-3"
                  >
                    {/* ACTIVE FEATURE NUMBER & BADGE */}
                    <div className="flex items-center gap-2 sm:gap-3">
                      <span className="font-mono text-base sm:text-xl xl:text-2xl font-black text-slate-400 tracking-tighter">
                        {activeFeature.number}
                      </span>
                      <span className={`px-2.5 py-0.5 sm:px-3 sm:py-1 rounded-full text-[9.5px] sm:text-[11px] font-mono font-bold tracking-wider border uppercase ${activeFeature.badgeBg}`}>
                        {activeFeature.tag}
                      </span>
                    </div>

                    {/* FEATURE TITLE */}
                    <h3 className="font-display font-doodle font-black text-[21px] sm:text-2xl lg:text-[clamp(1.5rem,3vh+0.5rem,2.65rem)] tracking-tight text-slate-900 leading-tight">
                      {activeFeature.title}
                    </h3>

                    {/* FEATURE DESCRIPTION */}
                    <p className="text-slate-600 text-[12.5px] sm:text-sm lg:text-[clamp(0.825rem,1.3vh+0.28rem,1.025rem)] leading-relaxed font-normal max-w-xl">
                      {activeFeature.description}
                    </p>

                    {/* FEATURE HIGHLIGHT BULLETS (Soft inset strip on mobile, open on desktop) */}
                    <div className="mt-2 pt-2.5 pb-2.5 px-3 rounded-2xl bg-slate-50/90 border border-slate-100 lg:mt-0 lg:pt-0.5 lg:pb-0 lg:px-0 lg:rounded-none lg:bg-transparent lg:border-0 flex flex-col gap-1.5 text-xs sm:text-sm text-slate-700 font-semibold lg:font-medium">
                      {(activeFeature.highlights || [
                        "Real-time desktop & tablet responsiveness",
                        "Aligned with Cambridge Primary Framework"
                      ]).map((hl, hIdx) => (
                        <div key={hIdx} className="flex items-center gap-2">
                          <CheckCircle2 className={`h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0 ${hIdx === 0 ? "text-cyan-600" : "text-emerald-600"}`} />
                          <span className="text-[11.5px] sm:text-[13px] xl:text-sm">{hl}</span>
                        </div>
                      ))}
                    </div>
                  </motion.div>
                </AnimatePresence>

                {/* QUICK SELECTOR PILL BUTTONS WITH LIVE SCROLL-REMAINING LIQUID PROGRESS FILL */}
                <div className="mt-2.5 lg:mt-3.5 xl:mt-5 pt-2.5 lg:pt-3.5 xl:pt-5 border-t border-slate-200 hidden sm:grid grid-cols-3 gap-1.5 sm:gap-2">
                  {FEATURES.map((f, i) => (
                    <FeatureSelectorPill
                      key={f.id}
                      feat={f}
                      index={i}
                      activeIndex={activeIndex}
                      totalCount={FEATURES.length}
                      smoothScrollProgress={smoothScrollProgress}
                      onSelect={scrollToFeatureIndex}
                    />
                  ))}
                </div>
              </div>

            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
