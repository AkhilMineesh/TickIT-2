"use client";
import { InfiniteMovingCards } from "@/components/ui/infinite-moving-cards";
import { motion, AnimatePresence } from "framer-motion";
import Image from "next/image";
import { useEffect, useState, useRef } from "react";
import "@fortawesome/fontawesome-free/css/all.min.css";
import TextAnimate from "@/components/ui/text-animate";
import {
  Lock,
  Ticket,
  ShieldCheck,
  CheckCircle,
  FileText,
  FileEdit,
  FolderOpen,
  RefreshCw,
  Flag,
  Zap,
  Bot,
  BarChart3,
  Shield,
  ArrowRight,
  CheckCircle2,
  Target,
  Rocket,
  Gem,
  MessageCircle,
  Inbox,
  Tags,
  GitBranch,
  BookOpen,
  Bell,
} from "lucide-react";
import { LayoutTextFlip } from "@/components/ui/layout-text-flip";
import tickitDashboard from "../../public/tickit-dashboard.png";
import { ShineBorder } from "@/components/ui/shine-border";
import { EncryptedText } from "@/components/ui/encrypted-text";
import { TextGenerateEffect } from "@/components/ui/text-generate-effect";
import ticketlogo from "../../public/image.png";
import { Bitcount_Prop_Single } from "next/font/google";
import { LanguageToggle } from "@/components/LanguageToggle";
import { useTranslation } from "@/contexts/LanguageContext";
// import { LineShadowText } from "@/components/ui/line-shadow-text"

const bitcount = Bitcount_Prop_Single({
  subsets: ["latin"],
  weight: ["300"],
});

function Splash({ onFinish }) {
  useEffect(() => {
    const t = setTimeout(() => onFinish(), 1600);
    return () => clearTimeout(t);
  }, [onFinish]);

  return (
    <div className="fixed w-full h-full bg-white z-50 flex items-center justify-center">
      <div className="flex flex-col items-center gap-1 animate-fadeIn">
        <img
          src="/page-loader.gif"
          alt="loading"
          className="w-48 h-48 object-contain"
        />

        <div className="flex items-center gap-3 text-4xl font-black bg-linear-to-t from-[#1e1e1f] to-[#b0b2b5] bg-clip-text">
          {/* Gradient PowerGrid */}
          <span className="text-transparent bg-clip-text">PowerGrid</span>

          <span className="text-gray-400 font-medium">•</span>

          {/* Gradient TickIT */}
          <span className="text-transparent bg-clip-text">TickIT</span>
        </div>
      </div>
    </div>
  );
}

function HeroSection() {
  const slides = [
    {
      title: "Unified Government IT Ticketing",
      subtitle:
        "Streamline ticket raising, service requests, and workflow management across powergrid with TickIT.",
    },
    {
      title: "AI-Driven Automation & Resolution",
      subtitle:
        "Automatically classify, prioritize, and route tickets using advanced AI and ML — ensuring faster response and minimal manual intervention.",
    },
    {
      title: "Secure, Compliant & Scalable",
      subtitle:
        "Government-grade security, end-to-end encryption, role-based access control, and audit trails for complete IT compliance.",
    },
  ];

  const [index, setIndex] = useState(0);
  const videoRef = useRef(null);

  useEffect(() => {
    const t = setInterval(() => setIndex((i) => (i + 1) % slides.length), 4500);
    return () => clearInterval(t);
  }, [slides.length]);

  useEffect(() => {
    // Ensure video plays when component mounts
    if (videoRef.current) {
      videoRef.current.play().catch((error) => {
        // Autoplay was prevented, which is fine - user interaction will start it
        console.log("Video autoplay prevented:", error);
      });
    }
  }, []);

  const handleVideoPlay = () => {
    if (videoRef.current) {
      videoRef.current.play().catch(() => {});
    }
  };

  return (
    <div
      className="relative h-80 md:h-[480px] lg:h-[600px] w-full overflow-hidden cursor-pointer"
      onClick={handleVideoPlay}
    >
      {/* Video Background */}
      <video
        ref={videoRef}
        autoPlay
        loop
        muted
        playsInline
        preload="auto"
        className="absolute inset-0 w-full h-full object-cover"
        onLoadedData={handleVideoPlay}
        onCanPlay={handleVideoPlay}
      >
        <source src="/hero-video.mp4" type="video/mp4" />
        Your browser does not support the video tag.
      </video>

      {/* Dark overlay for better text readability */}
      <div className="absolute inset-0 bg-gradient-to-r from-black/60 via-black/40 to-black/60" />

      <div className="relative h-full flex items-center justify-center">
        <motion.div
          key={index}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -20 }}
          transition={{ duration: 0.6 }}
          className="max-w-4xl mx-auto px-6 text-center text-white z-10"
        >
          <h2 className="text-3xl md:text-5xl lg:text-6xl font-extrabold mb-4 drop-shadow-lg">
            {slides[index].title}
          </h2>
          <p className="mb-6 text-lg md:text-xl lg:text-2xl max-w-2xl mx-auto drop-shadow font-light">
            {slides[index].subtitle}
          </p>
        </motion.div>
      </div>

      {/* Slide indicators */}
      <div className="absolute left-6 bottom-6 flex items-center gap-3 z-10">
        {slides.map((_, i) => (
          <button
            key={i}
            onClick={(e) => {
              e.stopPropagation();
              setIndex(i);
            }}
            suppressHydrationWarning
            className={`w-3 h-3 rounded-full transition-all duration-300 ${
              index === i ? "bg-white w-8" : "bg-white/40"
            }`}
            aria-label={`Go to slide ${i + 1}`}
          />
        ))}
      </div>
    </div>
  );
}

function TicketFlow() {
  const steps = [
    {
      label: "Raised",
      icon: FileEdit,
      description: "Employee raises a ticket with issue details and context.",
      details: [
        "Capture category, priority, and impact",
        "and attach screenshots or logs for context.",
        "Receive instant acknowledgement.",
      ],
      image: "/images/ticket-flow/raised.png",
    },
    {
      label: "Categorized",
      icon: FolderOpen,
      description: "Ticket is auto-classified and prioritized using AI rules.",
      details: [
        "AI suggests category and severity",
        "and the duplicates and known issues will be detected.",
        "The SLA is applied based on priority",
      ],
      image: "/images/ticket-flow/categorized.png",
    },
    {
      label: "Routed",
      icon: RefreshCw,
      description: "Ticket is routed to the correct team based on category.",
      details: [
        "It is auto-assigned to best-fit team, with the help of AI.",
        "Escalation routes are set if needed.",
        "The requester will see the assignment updates.",
      ],
      image: "/images/ticket-flow/routed.png",
    },
    {
      label: "Resolved",
      icon: CheckCircle,
      description: "Support resolves the issue and updates the requester.",
      details: [
        "Fixes are implemented and validated.",
        "The worknotes are captured for audit purposes and",
        "the requester receives resolution summary",
      ],
      image: "/images/ticket-flow/resolved.png",
    },
    {
      label: "Closed",
      icon: Flag,
      description: "Ticket is closed after confirmation and SLA checks.",
      details: [
        "The requester will confirm the outcome and",
        "The SLA compliance is tracked.",
        "The insights are fed back into the Knowledge Base",
      ],
      image: "/images/ticket-flow/closed.png",
    },
  ];

  const DURATION = 5; // ticket travel duration in seconds
  const PAUSE_DELAY = 0.8; // pause after last icon before restarting
  const TOTAL_CYCLE = DURATION + PAUSE_DELAY; // total loop duration

  // There are 5 icons + 4 arrows = 9 positions, so 8 equal segments between them
  const SEGMENTS = (steps.length - 1) * 2; // 8
  const segmentTime = DURATION / SEGMENTS; // 5 / 8 = 0.625s

  // Pulse durations (tweak visually if you want)
  const STEP_PULSE_DURATION = 0.45;
  const ARROW_PULSE_DURATION = 0.35;

  const containerRef = useRef(null);
  const lastIconRef = useRef(null);
  const [targetLeft, setTargetLeft] = useState(null);
  const [selectedStep, setSelectedStep] = useState(null);

  useEffect(() => {
    const compute = () => {
      const container = containerRef.current;
      const lastIcon = lastIconRef.current;
      if (!container || !lastIcon) return;
      const cRect = container.getBoundingClientRect();
      const iRect = lastIcon.getBoundingClientRect();
      const centerX = iRect.left - cRect.left + iRect.width / 2;
      setTargetLeft(centerX);
    };
    compute();
    window.addEventListener("resize", compute);
    return () => window.removeEventListener("resize", compute);
  }, []);

  return (
    <div className="max-w-6xl mx-auto px-6 text-center">
      <h2 className="text-4xl md:text-5xl font-black text-foreground mb-12">
        How a Ticket Flows in TickIT
      </h2>

      <div
        ref={containerRef}
        className="relative flex flex-col md:flex-row items-center justify-between gap-4 mt-20 w-full"
      >
        {/* Background Track */}
        <div className="hidden md:block absolute top-10 left-0 w-full h-1 bg-border -z-20" />

        {/* Progress line (loops) */}
        <motion.div
          initial={{ width: "0%" }}
          animate={{ width: "100%" }}
          transition={{
            duration: DURATION,
            ease: "linear",
            repeat: Infinity,
            repeatDelay: PAUSE_DELAY,
          }}
          className="hidden md:block absolute top-10 left-0 h-1 bg-gradient-to-r from-blue-600 to-blue-400 -z-10"
        />

        {/* Traveling ticket (loops) */}
        <motion.div
          initial={{ left: "0%" }}
          animate={{ left: targetLeft ?? "calc(100% - 2.5rem)" }}
          transition={{
            duration: DURATION,
            ease: "linear",
            repeat: Infinity,
            repeatDelay: PAUSE_DELAY,
          }}
          className="hidden md:flex absolute top-6 -ml-4 z-0 items-center justify-center w-8 h-8 bg-black bg-clip-text scale-250"
        >
          <Ticket className="w-4 h-4" />
        </motion.div>

        {/* Steps + Arrows */}
        {steps.flatMap((step, idx) => {
          const Icon = step.icon;
          const isLast = idx === steps.length - 1;

          // index among positions: step positions are 0,2,4,6,8
          const stepPositionIndex = idx * 2;
          const stepDelay = stepPositionIndex * segmentTime;

          const stepElement = (
            <div
              key={`step-${step.label}`}
              className="flex flex-col items-center group relative z-10 cursor-pointer"
              onClick={() => setSelectedStep(selectedStep === idx ? null : idx)}
            >
              {/* Step pulses only when ticket passes the position */}
              <motion.div
                ref={isLast ? lastIconRef : null}
                initial={{ scale: 1 }}
                animate={{ scale: [1, 1.25, 1] }}
                transition={{
                  duration: STEP_PULSE_DURATION,
                  delay: stepDelay,
                  ease: "easeOut",
                  repeat: Infinity,
                  // IMPORTANT: start times will be at (delay + n * (STEP_PULSE_DURATION + repeatDelay))
                  // We want the start of each pulse to be at delay + n * TOTAL_CYCLE. So:
                  repeatDelay: TOTAL_CYCLE - STEP_PULSE_DURATION,
                  repeatType: "loop",
                }}
                className="w-20 h-20 flex items-center justify-center rounded-full bg-card border-4 border-border shadow-lg mb-6"
              >
                <Icon className="w-8 h-8 text-foreground" />
              </motion.div>

              <span className="text-lg font-bold text-foreground bg-background/80 px-3 py-1 rounded-full backdrop-blur-sm border border-border/50 shadow-sm">
                {step.label}
              </span>
            </div>
          );

          if (isLast) return [stepElement];

          // Arrow position (between steps)
          const arrowPositionIndex = stepPositionIndex + 1; // 1,3,5,7
          const arrowDelay = arrowPositionIndex * segmentTime;

          const arrowElement = (
            <div
              key={`arrow-${idx}`}
              className="flex items-center justify-center"
            >
              <motion.div
                initial={{ scale: 1 }}
                animate={{ scale: [1, 1.45, 1] }}
                transition={{
                  duration: ARROW_PULSE_DURATION,
                  delay: arrowDelay,
                  ease: "easeOut",
                  repeat: Infinity,
                  repeatDelay: TOTAL_CYCLE - ARROW_PULSE_DURATION,
                  repeatType: "loop",
                }}
              >
                <ArrowRight className="w-6 h-6 md:rotate-0 rotate-90" />
              </motion.div>
            </div>
          );

          return [stepElement, arrowElement];
        })}
      </div>

      <AnimatePresence mode="wait">
        {selectedStep !== null && (
          <motion.div
            key={selectedStep}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 16 }}
            transition={{ duration: 0.35, ease: "easeOut" }}
            className="mt-8 w-full bg-card border border-border rounded-xl shadow-sm p-6"
          >
            <div className="flex items-start justify-between gap-6">
              <div className="flex-1">
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-10 h-10 rounded-lg bg-primary text-primary-foreground flex items-center justify-center">
                    {(() => {
                      const IconComp = steps[selectedStep]?.icon;
                      return IconComp ? <IconComp className="w-6 h-6" /> : null;
                    })()}
                  </div>
                  <div className="text-lg md:text-xl font-bold text-foreground">
                    {steps[selectedStep]?.label}
                  </div>
                </div>
                <p
                  className="text-base md:text-lg text-muted-foreground leading-relaxed text-justify hyphens-auto break-words text-pretty"
                  style={{ WebkitHyphens: "auto", hyphens: "auto" }}
                >
                  {steps[selectedStep]?.description}
                </p>
                {(() => {
                  const details = steps[selectedStep]?.details || [];
                  if (details.length === 0) return null;
                  return (
                    <p
                      className="mt-3 text-base md:text-lg text-muted-foreground leading-relaxed text-justify hyphens-auto break-words text-pretty"
                      style={{ WebkitHyphens: "auto", hyphens: "auto" }}
                    >
                      {details.join(" ")}
                    </p>
                  );
                })()}
              </div>
              {/* <div className="w-40 md:w-64 h-28 md:h-40 rounded-lg overflow-hidden bg-muted/40 border border-border/50">
                {(() => {
                  const explicit = steps[selectedStep]?.image;
                  const lbl = steps[selectedStep]?.label?.toLowerCase().replace(/\s+/g, "-");
                  const src = explicit || `/images/ticket-flow/${lbl}.png`;
                  return (
                    <img
                      src={src}
                      alt={steps[selectedStep]?.label || "flow image"}
                      className="w-full h-full object-cover"
                      onError={(e) => { e.currentTarget.style.display = "none"; }}
                    />
                  );
                })()}
              </div> */}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function TestimonialInfiniteCards({ testimonials }) {
  const containerRef = useRef(null);
  const scrollerRef = useRef(null);
  const [start, setStart] = useState(false);

  useEffect(() => {
    if (containerRef.current && scrollerRef.current) {
      const scrollerContent = Array.from(scrollerRef.current.children);
      scrollerContent.forEach((item) => {
        const duplicatedItem = item.cloneNode(true);
        if (scrollerRef.current) {
          scrollerRef.current.appendChild(duplicatedItem);
        }
      });
      containerRef.current.style.setProperty(
        "--animation-direction",
        "reverse"
      );
      setStart(true);
    }
  }, []);

  return (
    <div
      ref={containerRef}
      className="scroller relative z-20 w-full overflow-hidden px-8"
      style={{
        maskImage:
          "linear-gradient(to right, transparent 0%, white 8%, white 92%, transparent 100%)",
        WebkitMaskImage:
          "linear-gradient(to right, transparent 0%, white 8%, white 92%, transparent 100%)",
      }}
    >
      <ul
        ref={scrollerRef}
        className={`flex w-max min-w-full shrink-0 flex-nowrap gap-6 py-4 ${
          start ? "animate-scroll" : ""
        } hover:[animation-play-state:paused]`}
      >
        {testimonials.map((testimonial, idx) => (
          <li
            key={`${testimonial.name}-${idx}`}
            className="relative w-[350px] max-w-full shrink-0 bg-card/80 backdrop-blur-xl rounded-2xl border border-border p-6 shadow-sm hover:shadow-md transition-all duration-300"
          >
            <div className="flex items-center gap-4 mb-4">
              <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-pink-500 rounded-full flex items-center justify-center text-white font-semibold">
                {testimonial.name
                  .split(" ")
                  .map((n) => n[0])
                  .join("")}
              </div>
              <div>
                <div className="font-semibold text-gray-900">
                  {testimonial.name}
                </div>
                <div className="text-sm text-gray-600">{testimonial.role}</div>
                <div className="text-xs text-blue-600 font-medium">
                  {testimonial.company}
                </div>
              </div>
            </div>
            <p className="text-gray-700 leading-relaxed italic">
              "{testimonial.content}"
            </p>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function LandingPage() {
  const [activeTab, setActiveTab] = useState("features");
  const [loading, setLoading] = useState(true);
  const { t } = useTranslation();

  useEffect(() => {
    // hide splash after mount if not already hidden by Splash timeout
    const t = setTimeout(() => setLoading(false), 1800);
    return () => clearTimeout(t);
  }, []);

  const stats = [
    { value: 95, unit: "%", label: "Employee Satisfaction", delay: 0.8 },
    {
      value: 1.5,
      unit: "h",
      label: "Average Response Time",
      delay: 0.9,
      decimalPlaces: 1,
    },
    { value: 60, unit: "%", label: "AI Auto-Resolved", delay: 1.0 },
    { value: 3, unit: "x", label: "Faster Resolution", delay: 1.1 },
  ];

  const features = [
    {
      title: "Unified Ticket Ingestion",
      description:
        "Bring all employee queries from chatbots, emails, GLPI, Solman, and other portals into one centralized system—no more juggling multiple platforms.",
      icon: "inbox",
    },
    {
      title: "Automated Ticket Classification",
      description:
        "Advanced NLP instantly interprets employee queries and auto-categorizes tickets, eliminating manual sorting and reducing response delays.",
      icon: "tag",
    },
    {
      title: "Intelligent AI-Driven Routing",
      description:
        "The system analyzes context, urgency, and historical patterns to assign tickets to the right team automatically, ensuring faster and more accurate resolutions.",
      icon: "route",
    },
    {
      title: "Instant Self-Service Resolutions",
      description:
        "AI chatbots resolve common IT issues—like password resets, VPN access, or account unlocks—within seconds, without requiring human intervention.",
      icon: "bot",
    },
    {
      title: "Smart Knowledge Base Suggestions",
      description:
        "The platform suggests relevant articles in real time and identifies gaps, recommending new knowledge-base content based on emerging ticket trends.",
      icon: "book",
    },
    {
      title: "Multi-Channel Alerts & Notifications",
      description:
        "Configurable email and SMS alerts keep employees and IT teams notified about ticket updates, escalations, and resolutions across web and mobile.",
      icon: "bell",
    },
  ];
  const testimonials = [
    {
      name: "Ananya Mehta",
      role: "Operations Head",
      company: "BharatGrid Solutions",
      content:
        "The platform transformed our workflow efficiency. The AI-driven diagnostics drastically reduced downtime.",
    },
    {
      name: "Rohit Shetty",
      role: "Senior Engineer",
      company: "EnergyFlow Corp",
      content:
        "A highly reliable system with real-time performance insights. The best tool for power infrastructure management.",
    },
    {
      name: "Priya Nair",
      role: "Project Supervisor",
      company: "UltraVolt Systems",
      content:
        "The automation and prediction system helped us cut operational costs by nearly 30%.",
    },
    {
      name: "Vikram Singh",
      role: "IT Manager",
      company: "PowerTech India",
      content:
        "TickIT's unified ticketing system eliminated the chaos of managing multiple platforms. Our team's productivity has doubled.",
    },
    {
      name: "Kavita Deshmukh",
      role: "Support Team Lead",
      company: "GridConnect Services",
      content:
        "The AI-powered routing ensures tickets reach the right expert instantly. Resolution times have improved by 60%.",
    },
    {
      name: "Arjun Reddy",
      role: "Chief Technology Officer",
      company: "VoltStream Technologies",
      content:
        "Implementing TickIT was seamless. The knowledge base integration and self-service options have significantly reduced our support load.",
    },
    {
      name: "Meera Krishnan",
      role: "Operations Manager",
      company: "PowerGrid Innovations",
      content:
        "The real-time analytics dashboard gives us complete visibility into ticket trends and team performance. A game-changer for our operations.",
    },
    {
      name: "Rajesh Kumar",
      role: "Senior System Administrator",
      company: "EnergyNet Solutions",
      content:
        "Security and compliance features are top-notch. The audit trails and role-based access give us peace of mind.",
    },
    {
      name: "Sneha Patel",
      role: "Customer Success Director",
      company: "GridTech Enterprises",
      content:
        "Our employees love the chatbot integration. Common issues are resolved in seconds without human intervention.",
    },
    {
      name: "Aditya Sharma",
      role: "Infrastructure Lead",
      company: "PowerFlow Systems",
      content:
        "The multi-channel support and mobile app make it easy for our field teams to raise and track tickets on the go.",
    },
    {
      name: "Deepika Rao",
      role: "Quality Assurance Manager",
      company: "VoltEdge Corporation",
      content:
        "SLA tracking and automated escalations ensure nothing falls through the cracks. Our compliance metrics have never been better.",
    },
    {
      name: "Karthik Iyer",
      role: "Digital Transformation Head",
      company: "SmartGrid Alliance",
      content:
        "TickIT's integration capabilities with our existing systems were impressive. The transition was smooth and our ROI was immediate.",
    },
  ];

  const [selectedState, setSelectedState] = useState(null);

  return (
    <div className="min-h-screen bg-background text-foreground">
      {loading && <Splash onFinish={() => setLoading(false)} />}

      {/* ---------------- HEADER ---------------- */}
      <header className="border-b border-gray-300 shadow-sm sticky top-0 z-40 w-full">
        {/* Government Blue Bar */}
        <div className="bg-primary text-primary-foreground text-sm py-1 px-6 flex justify-between items-center">
          <span className="flex items-center gap-2">
            <img
              src="/emblem.png"
              alt="Government of India Emblem"
              className="h-6"
              onError={(e) => {
                e.currentTarget.style.display = "none";
              }}
            />
            {t("header.government", "Government of India | भारत सरकार")}
          </span>
          <div className="flex flex-row items-center gap-2">
            <span>
              {t("header.powergrid", "Power Grid Corporation of India Limited")}{" "}
            </span>
            <span className="text-2xl">|</span>
            <LanguageToggle variant="default" />
          </div>
        </div>

        {/* Main Header */}
        <div
          className="
      w-full
      flex
      justify-between
      items-center
      py-1
      px-10
      border-b border-border
      bg-card
  "
        >
          <div className="flex items-center gap-4">
            <img
              src="/Powergrid-logo.png"
              alt="PowerGrid"
              className="h-16"
              onError={(e) => {
                e.currentTarget.style.display = "none";
              }}
            />
            <div>
              <h1
                className="
          text-3xl font-extrabold
          text-primary
        "
              >
                TickIT
              </h1>
              {/* <img className = "h-20 w-50 object-cover" src = "./image.png" alt="TickIT" /> */}
            </div>
          </div>

          <nav className="hidden md:flex gap-6 text-[17px] font-medium">
            {/* Navbar Items */}
            {[
              { key: "Company", link: "#about" },
              { key: "Services", link: "#tickit-capabilities" },
              { key: "Testimonials", link: "#testimonials" },
              { key: "FAQ", link: "#faq" },
            ].map((item, i) => (
              <button
                key={i}
                className="
        px-5 py-2
        rounded-lg
        transition-all duration-200 ease-out
        hover:bg-[#E4EFEF]
        hover:text-[#0A3FB1]
        hover:-translate-y-[2px]
        hover:shadow-sm
      "
                onClick={() => (window.location.href = item.link)}
                suppressHydrationWarning
              >
                {t(item.key)}
              </button>
            ))}

            {/* Login */}
            <button
              onClick={() => (window.location.href = "/login")}
              className="
                px-6 py-2 
                rounded-lg
                transition-all duration-200 ease-out
                hover:bg-[#E4EFEF]
                hover:text-[#0A3FB1]
                hover:-translate-y-[2px]
                hover:shadow-sm
              "
              suppressHydrationWarning
            >
              {t("nav.login", "Login")}
            </button>
          </nav>
        </div>
      </header>

      {/* ---------------- HERO / VIDEO SECTION ---------------- */}
      <section className="relative overflow-hidden w-full" id="home">
        <div className="w-full px-0 py-0">
          <div className="relative w-full rounded-none overflow-hidden shadow-lg">
            <HeroSection />
          </div>
        </div>
      </section>
      {/* <div className="relative z-100 h-full mt-6 flex items-center justify-center text-black font-medium text-9xl">
        <span className="text-green-500">Ask it.</span>&nbsp;
        <span className="text-blue-700">Fix it. </span>&nbsp;TickIT.
      </div> */}

      {/* ---------------- ABOUT TICKIT ---------------- */}
      <section
        id="about"
        className="relative py-20 bg-muted/30 overflow-hidden"
      >
        {/* Background Shapes */}
        <div className="absolute top-0 left-0 w-72 h-72 bg-blue-200 rounded-full blur-3xl opacity-40 -z-10"></div>
        <div className="absolute bottom-0 right-0 w-96 h-96 bg-indigo-200 rounded-full blur-3xl opacity-40 -z-10"></div>

        <div className="max-w-7xl mx-auto px-6 grid lg:grid-cols-2 gap-14 items-center">
          {/* LEFT CONTENT */}
          <motion.div
            initial={{ opacity: 0, x: -40 }}
            whileInView={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6 }}
          >
            <p className="text-4xl leading-tight mb-6 font-light">
              About{" "}
              <span className="text-black font-black font-stretch-90% text-4xl">
                TickIT
              </span>
            </p>

            <p className="text-gray-700 text-lg leading-relaxed font-normal ">
              TickIT is a unified IT ticketing ecosystem built to simplify how
              employees raise, track, and resolve technical queries. Instead of
              navigating multiple portals, TickIT brings every interaction into
              a <span className="font-bold">single intelligent workspace</span>.
            </p>

            <p className="text-gray-700 text-lg leading-relaxed mt-4 font-normal">
              Powered by modern automation and analytics, TickIT centralizes
              communication, enhances visibility across departments, and
              empowers users with real-time updates and guided self-service
              options — making ticket handling faster, clearer, and
              frustration-free.
            </p>

            <div className="grid grid-cols-3 gap-2 mt-8">
              <div className="px-5 py-3 text-black bg-white backdrop-blur-xl shadow-lg rounded-xl border border-gray-200">
                Faster Ticket Lifecycle
              </div>
              <div className="px-5 py-3 text-black bg-white backdrop-blur-xl shadow-lg rounded-xl border border-gray-200">
                Smart AI Assistance
              </div>
              <div className="px-5 py-3 text-black bg-white backdrop-blur-xl shadow-lg rounded-xl border border-gray-200">
                Centralized Operations
              </div>
            </div>
          </motion.div>

          {/* RIGHT PANEL / MODERN CARD */}
          <motion.div
            initial={{ opacity: 0, x: 40 }}
            whileInView={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6 }}
            className="relative mr-4"
          >
            <div className="p-8 rounded-3xl bg-card border border-border shadow-sm">
              <h3 className="text-2xl font-bold text-gray-900 mb-4">
                Why TickIT?
              </h3>
              <ul className="space-y-3 text-gray-700 text-lg">
                <li className="flex items-start gap-3">
                  <CheckCircle2 className="bg-black bg-clip-text w-5 h-5 mt-1 shrink-0" />
                  One platform for all IT requests and service needs.
                </li>
                <li className="flex items-start gap-3">
                  <CheckCircle2 className="bg-black bg-clip-text w-5 h-5 mt-1 shrink-0" />
                  Eliminates portal confusion and reduces manual interventions.
                </li>
                <li className="flex items-start gap-3">
                  <CheckCircle2 className="bg-black bg-clip-text w-5 h-5 mt-1 shrink-0" />
                  Ensures transparency, accountability, and faster closures.
                </li>
                <li className="flex items-start gap-3">
                  <CheckCircle2 className="bg-black bg-clip-text w-5 h-5 mt-1 shrink-0" />
                  Empowers employees with automated responses and knowledge
                  access.
                </li>
              </ul>
            </div>

            {/* Floating Icon */}
            <div className="absolute -top-8 -right-8 bg-blue-600 text-white w-50 h-20 rounded-3xl shadow-xl flex items-center justify-center text-4xl">
              <img
                className="object-cover rounded-3xl w-full h-full"
                src="./image.png"
              />
            </div>
          </motion.div>
        </div>
      </section>

      {/* ---------------- CORE FOUNDATIONS SECTION ---------------- */}
      <section className="bg-card py-20 select-none">
        <div className="max-w-7xl mx-auto px-6">
          <h2
            className="text-center text-9xl font-bold bg-linear-to-b from-[#000000] via-[#aba9a9] to-[#d7dbe2]
                   text-transparent bg-clip-text tracking-tight"
          >
            The Foundation Behind TickIT
          </h2>

          <p className="text-center text-gray-600 mt-3 text-lg font-normal">
            Built to unify IT operations, automate workflows, and empower every
            employee with effortless support.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-12 mt-20">
            {/* CARD 1 */}

            <div
              className="group relative bg-card rounded-3xl shadow-sm border border-border
                      hover:border-primary hover:shadow-md transition-all duration-500 p-10 pt-20"
            >
              {/* IMAGE HOLDER */}
              <ShineBorder />
              <div
                className="absolute -top-12 left-1/2 -translate-x-1/2 w-24 h-24 bg-white
                        rounded-3xl shadow-lg border border-blue-200 flex items-center justify-center"
              >
                <Target className="w-12 h-12 " />
              </div>

              <h3
                className="text-2xl group-hover:text-4xl font-bold  text-center transition-all duration-500
                       group-hover:-translate-y-2"
              >
                The Vision
              </h3>

              <p
                className="group-hover:translate-y-1 text-center mt-3 
                     text-md transition-all duration-500"
              >
                To transform IT ticketing into a unified, intelligent, and
                self-evolving system that eliminates delays, confusion, and
                multi-platform dependency.
              </p>
            </div>

            {/* CARD 2 */}
            <div
              className="group relative bg-card rounded-3xl shadow-sm border border-border
                      hover:border-primary hover:shadow-md transition-all duration-500 p-10 pt-20"
            >
              <ShineBorder />
              <div
                className="absolute -top-12 left-1/2 -translate-x-1/2 w-24 h-24 bg-white
                        rounded-3xl shadow-lg border border-blue-200 flex items-center justify-center"
              >
                <Rocket className="w-12 h-12" />
              </div>

              <h3
                className="text-2xl group-hover:text-4xl font-bold  text-center transition-all duration-500
                       group-hover:-translate-y-2"
              >
                The Mission
              </h3>

              <p
                className="group-hover:translate-y-1 text-center mt-3 
                     text-md transition-all duration-500"
              >
                To automate ticket resolution using AI, provide seamless
                omnichannel access, and enable smart routing that ensures every
                problem reaches the right solution instantly.
              </p>
            </div>

            {/* CARD 3 */}
            <div
              className="group relative bg-card rounded-3xl shadow-sm border border-border
                      hover:border-primary hover:shadow-md transition-all duration-500 p-10 pt-20"
            >
              <ShineBorder />
              <div
                className="absolute -top-12 left-1/2 -translate-x-1/2 w-24 h-24 bg-white
                        rounded-3xl shadow-lg border border-blue-200 flex items-center justify-center"
              >
                <Gem className="w-12 h-12" />
              </div>

              <h3
                className="text-2xl group-hover:text-4xl font-bold text-center transition-all duration-500
                       group-hover:-translate-y-2"
              >
                The Values
              </h3>

              <p
                className="group-hover:translate-y-1 text-center mt-3 
                       text-md transition-all duration-500"
              >
                Reliability, transparency, speed, and a human-centric
                approach—ensuring that technology empowers people rather than
                complicates support.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ---------------- MODERN SERVICE DOMAINS (TICKIT) ---------------- */}
      <section id="services" className="py-20 bg-muted/30 select-none">
        <div className="mx-auto px-6 max-w-[90%]">
          {/* TITLE */}
          <div className="text-center">
            <h2 className="text-7xl font-bold text-[#7a7777] tracking-wide transition-all">
              Built for{" "}
              <span className="text-[#000000] font-semibold">
                Modern IT Ecosystems
              </span>
            </h2>
            <p className="mt-2 text-gray-600 text-2xl max-w-full justify-center mx-auto font-normal">
              A unified, AI-driven platform engineered to streamline IT service
              operations with automation, intelligent routing, and intuitive
              user experience — ensuring faster resolution and confident
              decision-making.
            </p>
          </div>

          {/* Centered icon timeline with alternating feature cards */}
          <div className="relative max-w-[90%] mx-auto px-4 md:px-10 py-10">
            {/* Floating decorative shapes */}
            <div className="hidden md:block absolute -z-10 top-0 left-1/2 -translate-x-1/2 w-64 h-64 bg-blue-200 rounded-full blur-3xl opacity-30" />
            <div className="hidden md:block absolute -z-10 bottom-0 left-1/2 -translate-x-1/2 w-80 h-80 bg-pink-200 rounded-full blur-3xl opacity-30" />

            {/* Vertical line down the center */}

            <div className="hidden md:block absolute left-1/2 top-0 bottom-0 w-[1px] -translate-x-1/2 border">
              <ShineBorder />
            </div>

            <div className="space-y-16">
              {[
                {
                  title: "Unified Ticket Management",
                  description:
                    "Streamlines ticket creation, tracking, and resolution in a single console — eliminating system switching and ensuring complete lifecycle visibility.",
                  icon: Ticket,
                },
                {
                  title: "Cognitive Ticket Intelligence",
                  description:
                    "Auto-classifies and prioritizes tickets using NLP and ML — reducing manual effort and ensuring every request reaches the right desk at the right time.",
                  icon: Bot,
                },
                {
                  title: "Autonomous Routing Engine",
                  description:
                    "Distributes tickets intelligently based on skillset, workload, and history — minimizing SLA breaches and accelerating issue resolution.",
                  icon: RefreshCw,
                },
                {
                  title: "Conversational Helpdesk Assistant",
                  description:
                    "Enables employees to resolve common tasks instantly — from password resets to software access — reducing dependency on IT teams.",
                  icon: MessageCircle,
                },
              ].map((item, idx) => {
                const isLeft = idx % 2 === 0;

                const titleColor =
                  idx === 0
                    ? "text-blue-900"
                    : idx === 1
                    ? "text-purple-800"
                    : idx === 2
                    ? "text-emerald-700"
                    : "text-pink-700";

                return (
                  <motion.div
                    key={item.title}
                    initial={{ opacity: 0, x: isLeft ? -40 : 40 }}
                    whileInView={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.6 }}
                    className="relative flex flex-col md:flex-row items-center justify-between w-full"
                  >
                    {/* Left side - Heading for even, Content for odd */}
                    <div className="w-full md:w-[45%] mt-16 md:mt-0 md:pr-8 text-center md:text-right">
                      {isLeft ? (
                        // Even index: Show heading on left
                        <h3
                          className={`text-2xl md:text-5xl font-black mb-3 ${titleColor}`}
                        >
                          {item.title}
                        </h3>
                      ) : (
                        // Odd index: Show content on left
                        <p className="text-gray-700 text-base md:text-xl leading-relaxed font-bold">
                          {item.description}
                        </p>
                      )}
                    </div>

                    {/* Center icon */}
                    <div className="absolute left-1/2 -translate-x-1/2 -top-2 md:top-1/2 md:-translate-y-1/2">
                      <div className="w-16 h-16 md:w-20 md:h-20 rounded-full bg-gradient-to-tr from-[#000000] to-[#908e8e] flex items-center justify-center text-white shadow-xl">
                        <item.icon className="w-8 h-8 md:w-10 md:h-10" />
                      </div>
                    </div>

                    {/* Right side - Content for even, Heading for odd */}
                    <div className="w-full md:w-[45%] mt-16 md:mt-0 md:pl-8 text-center md:text-left">
                      {isLeft ? (
                        // Even index: Show content on right
                        <p className="text-gray-700 text-base md:text-xl leading-relaxed font-bold">
                          {item.description}
                        </p>
                      ) : (
                        // Odd index: Show heading on right
                        <h3
                          className={`text-2xl md:text-5xl font-black mb-3 ${titleColor}`}
                        >
                          {item.title}
                        </h3>
                      )}
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* ---------------- WHY CHOOSE TICKIT ---------------- */}
      <section id="why-tickit" className="py-24 bg-card select-none">
        <div className="max-w-7xl mx-auto px-6">
          {/* TITLE */}
          <motion.h2
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            className="text-5xl md:text-7xl font-black bg-black
                 text-transparent bg-clip-text tracking-tight text-center mb-12"
          >
            <TextGenerateEffect words="Why Should You Choose TickIT?" />
          </motion.h2>

          <p className="max-w-[80%] mx-auto text-center text-gray-600 text-xl mb-20 font-semibold">
            TickIT is purpose-built to unify IT support operations, eliminate
            platform fragmentation, and bring AI-powered intelligence into
            everyday service workflows — without changing how you work.
          </p>

          {/* ---------------- WHY CHOOSE TICKIT CARDS ---------------- */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-12">
            {/* CARD 1 */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              className="flex flex-col items-center bg-card border border-border rounded-3xl shadow-sm p-10 hover:-translate-y-3
               hover:shadow-md transition-all duration-500"
            >
              <div className="w-max h-max items-center justify-center text-gray-300 text-9xl font-bold">
                01
              </div>
              <h3 className="mt-4 text-2xl font-bold text-black text-center">
                Unified Ticketing Hub
              </h3>
              <p className="text-black text-md text-justify font-medium mt-2 leading-relaxed">
                No more switching between multiple portals. Emails, chat
                queries, and legacy systems are seamlessly merged into one
                intelligent platform.
              </p>
            </motion.div>

            {/* CARD 2 */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              className="flex flex-col items-center bg-card
               border border-border rounded-3xl shadow-sm p-10 hover:-translate-y-3
               hover:shadow-md transition-all duration-500"
            >
              <div className="w-max h-max items-center justify-center text-gray-300 text-9xl font-bold">
                02
              </div>
              <h3 className="mt-4 text-2xl font-bold text-black text-center">
                AI-Powered Resolution
              </h3>
              <p className="text-black text-md text-justify font-medium mt-2 leading-relaxed">
                Leverages NLP and Machine Learning to classify, route, and
                resolve tickets automatically — drastically reducing
                intervention time and human error.
              </p>
            </motion.div>

            {/* CARD 3 */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              className="flex flex-col items-center bg-card
               border border-border rounded-3xl shadow-sm p-10 hover:-translate-y-3
               hover:shadow-md transition-all duration-500"
            >
              <div className="w-max h-max items-center justify-center text-gray-300 text-9xl font-bold">
                03
              </div>
              <h3 className="mt-4 text-2xl font-bold text-black text-center">
                Zero Learning Curve
              </h3>
              <p className="text-black text-md text-justify font-medium mt-2 leading-relaxed">
                Users interact using natural language through chatbot, email, or
                existing portals — TickIT fits into existing workflows without
                retraining.
              </p>
            </motion.div>

            {/* CARD 4 */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              className="flex flex-col items-center bg-card
               border border-border rounded-3xl shadow-sm p-10 hover:-translate-y-3
               hover:shadow-md transition-all duration-500"
            >
              <div className="w-max h-max items-center justify-center text-gray-300 text-9xl font-bold">
                04
              </div>
              <h3 className="mt-4 text-2xl font-bold text-black text-center">
                Faster Closure, Happier Users
              </h3>
              <p className="text-black text-md text-justify font-medium mt-2 leading-relaxed">
                Automated routing and self-service reduce waiting time, SLA
                breaches, repeated follow-ups, and ticket pile-ups.
              </p>
            </motion.div>

            {/* CARD 5 */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              className="flex flex-col items-center bg-card
               border border-border rounded-3xl shadow-sm p-10 hover:-translate-y-3
               hover:shadow-md transition-all duration-500"
            >
              <div className="w-max h-max items-center justify-center text-gray-300 text-9xl font-bold">
                05
              </div>
              <h3 className="mt-4 text-2xl font-bold text-black text-center">
                Enterprise-Grade Security
              </h3>
              <p className="text-black text-md text-justify font-medium mt-2 leading-relaxed">
                Built with compliance-first architecture, ensuring data
                integrity, audit logging, and secure multi-level access control.
              </p>
            </motion.div>

            {/* CARD 6 */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              className="flex flex-col items-center bg-card
               border border-border rounded-3xl shadow-sm p-10 hover:-translate-y-3
               hover:shadow-md transition-all duration-500"
            >
              <div className="w-max h-max items-center justify-center text-gray-300 text-9xl font-bold">
                06
              </div>
              <h3 className="mt-4 text-2xl font-bold text-black text-center">
                Insight-Driven Decisions
              </h3>
              <p className="text-black text-md text-justify font-medium mt-2 leading-relaxed">
                Dashboards reveal patterns, recurring issues, and service gaps —
                enabling leadership to act proactively, not reactively.
              </p>
            </motion.div>
          </div>
        </div>
      </section>

      {/* ---------------- WORKFLOW / PROCESS FLOW ---------------- */}
      <section
        id="workflow"
        className="py-24 bg-muted/30 relative overflow-hidden select-none"
      >
        <div className="absolute top-0 left-0 w-64 h-64 bg-blue-200 rounded-full blur-3xl opacity-20 -z-10"></div>
        <div className="absolute bottom-0 right-0 w-96 h-96 bg-indigo-200 rounded-full blur-3xl opacity-20 -z-10"></div>

        <TicketFlow />
      </section>

      {/* ---------------- TICKIT CAPABILITIES ---------------- */}
      <section id="tickit-capabilities" className="py-24 bg-card select-none">
        <div className=" mx-auto px-6 gap-20 items-center">
          {/* LEFT TEXT CONTENT */}
          <div>
            <span
              className="text-6xl font-black tracking-tight 
                     bg-black
                     text-transparent bg-clip-text"
            >
              Helpdesk Ticketing{" "}
              <span className="bg-gradient-to-t bg-clip-text from-[#000000] via-[#706f6f] to-[#e5e3e3]">
                Reinvented.
              </span>
            </span>

            <div className="flex flex-row items-center justify-center text-justify gap-10 mb-10">
              <p className="mt-6 text-gray-700 text-lg text-justify leading-relaxed font-normal border-r-1 pr-10">
                TickIT isn&apos;t just another support tool — it&apos;s an
                <strong> intelligent workflow engine</strong> that understands
                your organization. By simplifying{" "}
                <strong>ticket creation</strong>,{" "}
                <strong>auto-assigning tasks</strong> to the right teams, and
                offering <strong>instant visibility</strong>, TickIT turns
                operational chaos into a{" "}
                <strong>structured, predictable, and efficient process</strong>.
              </p>

              <p className="mt-4 text-gray-700 text-lg text-justify leading-relaxed font-normal">
                From <strong>IT service requests</strong> to{" "}
                <strong>infrastructure issues</strong> and{" "}
                <strong>field escalations</strong>, TickIT{" "}
                <strong>accelerates resolution times</strong>, boosts
                <strong> accountability</strong>, and ensures{" "}
                <strong>no ticket is ever lost, ignored, or misrouted</strong> —
                finally delivering support the way it should be.
              </p>
            </div>

            {/* <button
              className="mt-8 px-8 py-4 bg-blue-700 text-white rounded-xl text-lg font-medium
                         hover:bg-blue-800 transition-all duration-300 shadow-md hover:shadow-xl"
              suppressHydrationWarning
            >
              Book a Demo
            </button> */}
          </div>

          {/* RIGHT VISUAL / IMAGE SLOT */}
          <div className="flex justify-center w-full">
            <div
              className="relative w-full max-w-7xl rounded-3xl overflow-hidden shadow-xl border border-blue-100"
              style={{ aspectRatio: "1024/468" }}
            >
              <Image
                src={tickitDashboard}
                alt="TickIT Dashboard"
                fill
                className="w-full h-full object-cover"
                sizes="(min-width: 1024px) 100vw, 100vw"
                priority={false}
              />
            </div>
          </div>
        </div>
      </section>

      {/* ---------------- FEATURES ---------------- */}
      <section className="py-20" id="features">
        <div className="max-w-7xl mx-auto px-6">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="text-center mb-16"
          >
            <span className="flex flex-col gap-y-3 text-5xl font-extrabold mb-4">
              Alright, enough talk - straight to the &nbsp;
              <span
                className={`${bitcount.className} text-9xl uppercase text-black`}
              >
                core features
              </span>
            </span>
            {/* <p className="text-gray-600 text-lg max-w-2xl mx-auto font-light">
              Everything you need to streamline your support operations and
              deliver exceptional service.
            </p> */}
          </motion.div>

          <div className="pl-[2%] pr-[2%] grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {features.map((feature, index) => {
              // Icon mapping
              const iconMap = {
                inbox: Inbox,
                tag: Tags,
                route: GitBranch,
                bot: Bot,
                book: BookOpen,
                bell: Bell,
              };
              const IconComponent = iconMap[feature.icon] || Zap;

              return (
                <motion.div
                  key={feature.title}
                  initial={{ opacity: 0, y: 30 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.1, duration: 0.5 }}
                  whileHover={{ y: -8, scale: 1.02 }}
                  className="relative bg-card rounded-3xl border border-border p-8 shadow-sm hover:shadow-xl transition-all duration-300 group overflow-hidden"
                >
                  {/* Large muted icon background */}
                  <div className="absolute inset-0 flex items-center justify-center opacity-[0.05] group-hover:opacity-[0.1] transition-opacity duration-500 pointer-events-none">
                    <IconComponent
                      className="w-64 h-64 bg-gradient-to-br from-[#000000] to-[#d1c4c4] bg-clip-text transition-all"
                      strokeWidth={0.5}
                    />
                  </div>

                  {/* Gradient overlay on hover */}
                  <div className="absolute inset-0 bg-clip-text bg-gradient-to-br from-[#000000] to-[#d1c4c4] opacity-0 group-hover:opacity-100 transition-opacity duration-300 rounded-3xl" />

                  {/* 
                  <div className="absolute top-6 right-6 w-10 h-10 rounded-full bg-gradient-to-br from-blue-100 to-indigo-100 flex items-center justify-center text-sm font-bold text-blue-700 group-hover:scale-110 transition-transform duration-300 z-20">
                    {index + 1}
                  </div> */}

                  {/* Content overlay */}
                  <div className="relative z-10 flex flex-col items-center justify-center">
                    {/* Small icon indicator */}
                    {/* <div className="w-14 h-14 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-xl flex items-center justify-center text-white mb-6 group-hover:scale-110 transition-all duration-300 shadow-md">
                      <IconComponent className="w-7 h-7" strokeWidth={2} />
                    </div> */}

                    {/* Title */}
                    <h3 className="text-2xl text-center font-bold text-foreground mb-4 transition-colors duration-300">
                      {feature.title}
                    </h3>

                    {/* Description */}
                    <p className="text-center text-muted-foreground leading-relaxed text-base">
                      {feature.description}
                    </p>

                    {/* Decorative bottom accent */}
                    {/* <div className="mt-6 h-1 w-0 group-hover:w-full bg-linear-to-r from-[#000000] to-[#f3f3f3] rounded-full transition-all duration-500" /> */}
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>
      {/* ---------------- CITIZEN / EMPLOYEE IMPACT ---------------- */}
      <section
        id="impact"
        className="pt-[5%] bg-card select-none relative overflow-hidden"
      >
        <div className="absolute top-0 right-0 w-64 h-64 bg-pink-200 rounded-full blur-3xl opacity-20 -z-10"></div>
        <div className="absolute bottom-0 left-0 w-96 h-96 bg-purple-200 rounded-full blur-3xl opacity-20 -z-10"></div>

        <div className="max-w-6xl mx-auto px-6 text-center space-y-16">
          <h2 className="text-4xl md:text-5xl font-black text-[#000000]">
            Transforming Government Service
          </h2>
          <p className="text-gray-700 text-lg max-w-3xl mx-auto font-light">
            TickIT helps employees and citizens experience faster, more
            transparent, and empowered service — backed by data-driven insights.
          </p>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 md:gap-12">
            {/* Stat 1 */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
              className="flex flex-col items-center"
            >
              <div className="text-5xl md:text-6xl font-black text-blue-600 mb-2">
                <EncryptedText text="65%" />
              </div>

              <div className="text-base md:text-lg text-gray-700 font-medium text-center">
                Reduction in Average Resolution Time
              </div>
            </motion.div>

            {/* Stat 2 */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.15 }}
              className="flex flex-col items-center"
            >
              <div className="text-5xl md:text-6xl font-black text-purple-600 mb-2">
                <EncryptedText text="92%" />
              </div>
              <div className="text-base md:text-lg text-gray-700 font-medium text-center">
                First-Contact Resolution Rate
              </div>
            </motion.div>

            {/* Stat 3 */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.3 }}
              className="flex flex-col items-center"
            >
              <div className="text-5xl md:text-6xl font-black text-pink-600 mb-2">
                <EncryptedText text="80%" />
              </div>
              <div className="text-base md:text-lg text-gray-700 font-medium text-center">
                Employee Satisfaction Score
              </div>
            </motion.div>

            {/* Stat 4 */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.45 }}
              className="flex flex-col items-center"
            >
              <div className="text-5xl md:text-6xl font-black text-indigo-600 mb-2">
                <EncryptedText text="40%" />
              </div>
              <div className="text-base md:text-lg text-gray-700 font-medium text-center">
                Reduction in IT Team Workload
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* ---------------- CONTACT SECTION ---------------- */}
      {/* < section id="contact" className="py-20 bg-card select-none" >
        <div className="max-w-7xl mx-auto px-6 grid grid-cols-1 md:grid-cols-2 gap-12 items-center">
          <div className="space-y-5">
            <h2
              className="text-4xl font-extrabold leading-tight
                     bg-gradient-to-r from-blue-900 via-blue-700 to-blue-900 
                     text-transparent bg-clip-text"
            >
              Better Ticketing. Faster Support.
            </h2>

            <p className="text-gray-600 text-lg font-normal">
              TickIT brings every IT interaction into one intelligent
              platform—no more switching portals, no more waiting for responses.
              Our AI-powered ticket engine transforms resolution into a fast,
              automated and predictable experience.
            </p>

            <ul className="space-y-3 text-gray-700">
              <li className="flex items-start gap-3">
                <CheckCircle2 className="text-blue-700 w-5 h-5 mt-1 shrink-0" />
                Unified ticket creation from multiple sources
              </li>

              <li className="flex items-start gap-3">
                <CheckCircle2 className="text-blue-700 w-5 h-5 mt-1 shrink-0" />
                AI-classified issues with smart routing
              </li>

              <li className="flex items-start gap-3">
                <CheckCircle2 className="text-blue-700 w-5 h-5 mt-1 shrink-0" />
                Automated updates, alerts & reminders
              </li>
            </ul>

            <p className="text-gray-500 text-sm pt-2 font-light">
              Choose better workflows. Choose clarity. Choose{" "}
              <span className="font-bold">TickIT</span>.
            </p>
          </div>

          
          <div
            className="bg-card border border-border shadow-sm rounded-2xl p-8 space-y-6
                    hover:shadow-md transition-all duration-500"
          >
            <h3 className="text-2xl font-bold text-blue-900 text-center">
              Contact Us
            </h3>

            <input
              type="email"
              placeholder="Your email address"
              className="w-full px-4 py-3 bg-background border border-input rounded-xl text-foreground 
                   focus:outline-none focus:ring-2 focus:ring-ring"
              suppressHydrationWarning
            />

            <textarea
              rows="3"
              placeholder="Write your message..."
              className="w-full px-4 py-3 bg-background border border-input rounded-xl text-foreground 
                   focus:outline-none focus:ring-2 focus:ring-ring resize-none"
              suppressHydrationWarning
            />

            <button
              className="w-full py-3 bg-blue-700 text-white rounded-xl font-medium
                   hover:bg-blue-900 transition-all duration-300 shadow-md hover:shadow-xl"
              suppressHydrationWarning
            >
              Send Message
            </button>

            <p className="text-center text-gray-500 text-xs">
              Our team will respond within 24 hours.
            </p>
          </div>
        </div>
      </section > */}

      {/* ---------------- SECURITY & COMPLIANCE ---------------- */}
      <section id="security" className="pt-[5%] select-none">
        <div className="max-w-7xl mx-auto px-6">
          {/* TITLE */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="text-center mb-12"
          >
            <h2 className="text-4xl font-extrabold bg-gradient-to-br from-gray-900 to-gray-700 bg-clip-text text-transparent mb-4">
              Security & Compliance
            </h2>
            <p className="text-gray-600 text-lg max-w-3xl mx-auto font-light">
              TickIT is built with government-grade security standards, ensuring
              data integrity, privacy, and authorized access at all levels.
            </p>
          </motion.div>

          {/* FEATURES */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
            {/* FEATURE 1 */}
            <motion.div
              initial={{ opacity: 0, x: -30 }}
              whileInView={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.6 }}
              className="flex gap-6 p-6 bg-card/70 backdrop-blur-xl border border-border rounded-2xl shadow-sm hover:shadow-md transition-all duration-300"
            >
              <div className="flex items-center justify-center bg-blue-600 bg-clip-text text-blue-400">
                <Lock className="w-8 h-8" />
              </div>
              <div>
                <h3 className="text-xl font-bold text-gray-900">
                  End-to-End Encryption
                </h3>
                <p className="text-gray-700 mt-1 text-sm leading-relaxed">
                  All communications and tickets are encrypted from submission
                  to resolution, ensuring sensitive information is protected at
                  every step.
                </p>
              </div>
            </motion.div>

            {/* FEATURE 2 */}
            <motion.div
              initial={{ opacity: 0, x: 30 }}
              whileInView={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.6 }}
              className="flex gap-6 p-6 bg-card/70 backdrop-blur-xl border border-border rounded-2xl shadow-sm hover:shadow-md transition-all duration-300"
            >
              <div className="flex items-center justify-center bg-purple-600 bg-clip-text text-purple-400">
                <ShieldCheck className="w-8 h-8" />
              </div>
              <div>
                <h3 className="text-xl font-bold text-gray-900">
                  Role-Based Access Control
                </h3>
                <p className="text-gray-700 mt-1 text-sm leading-relaxed">
                  Only authorized personnel can access sensitive data and
                  perform specific actions, reducing risk and ensuring
                  accountability.
                </p>
              </div>
            </motion.div>

            {/* FEATURE 3 */}
            <motion.div
              initial={{ opacity: 0, x: -30 }}
              whileInView={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.6 }}
              className="flex gap-6 p-6 bg-card/70 backdrop-blur-xl border border-border rounded-2xl shadow-sm hover:shadow-md transition-all duration-300"
            >
              <div className="flex items-center justify-center bg-emerald-600 bg-clip-text text-emerald-400">
                <CheckCircle className="w-8 h-8" />
              </div>
              <div>
                <h3 className="text-xl font-bold text-gray-900">
                  Compliance & Audit Logging
                </h3>
                <p className="text-gray-700 mt-1 text-sm leading-relaxed">
                  Every action and ticket update is logged, creating a full
                  audit trail for compliance with government regulations.
                </p>
              </div>
            </motion.div>

            {/* FEATURE 4 */}
            <motion.div
              initial={{ opacity: 0, x: 30 }}
              whileInView={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.6 }}
              className="flex gap-6 p-6 bg-card/70 backdrop-blur-xl border border-border rounded-2xl shadow-sm hover:shadow-md transition-all duration-300"
            >
              <div className="flex items-center justify-center bg-pink-600 bg-clip-text text-pink-400">
                <FileText className="w-8 h-8" />
              </div>
              <div>
                <h3 className="text-xl font-bold text-gray-900">
                  Policy-Driven Security
                </h3>
                <p className="text-gray-700 mt-1 text-sm leading-relaxed">
                  Security policies can be enforced automatically across the
                  platform, aligning IT operations with government standards.
                </p>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* ---------------- TESTIMONIALS ---------------- */}
      {/* < section className="py-20" id="testimonials" >
        <div className="max-w-7xl mx-auto px-6">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="text-center mb-16"
          >
            <h2 className="text-4xl font-extrabold bg-gradient-to-br from-gray-900 to-gray-700 bg-clip-text text-transparent mb-4">
              Trusted by Industry Leaders
            </h2>
            <p className="text-gray-600 text-lg font-light">
              See what our customers have to say about their experience.
            </p>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {testimonials.map((testimonial, index) => (
              <motion.div
                key={testimonial.name}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.2 }}
                className="bg-card/80 backdrop-blur-xl rounded-2xl border border-border p-6 shadow-sm hover:shadow-md transition-all duration-300"
              >
                <div className="flex items-center gap-4 mb-4">
                  <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-pink-500 rounded-full flex items-center justify-center text-white font-semibold">
                    {testimonial.name
                      .split(" ")
                      .map((n) => n[0])
                      .join("")}
                  </div>
                  <div>
                    <div className="font-bold text-gray-900">
                      {testimonial.name}
                    </div>
                    <div className="text-sm text-gray-600">
                      {testimonial.role}
                    </div>
                    <div className="text-xs text-blue-600 font-medium">
                      {testimonial.company}
                    </div>
                  </div>
                </div>
                <p className="text-gray-700 leading-relaxed italic">
                  “{testimonial.content}”
                </p>
              </motion.div>
            ))}
          </div>
        </div>
      </section > */}

      {/* ---------------- CTA ---------------- */}
      {/* < section className="py-20 bg-[#0B3B8C]" >
        <div className="max-w-4xl mx-auto px-6 text-center">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            viewport={{ once: true }}
          >
            <h2 className="text-4xl font-extrabold text-white mb-6">
              Ready to Transform Your IT Support?
            </h2>

            <p className="text-blue-100 text-xl mb-8 max-w-2xl mx-auto font-light">
              TickIT gives organizations a unified, AI-powered platform to
              automate, manage and resolve IT tickets faster than ever.
            </p>

            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                className="cursor-pointer px-8 py-4 bg-white text-[#0B3B8C] rounded-2xl font-bold shadow-lg hover:shadow-xl transition-all duration-300"
                suppressHydrationWarning
              >
                Get Started Today
              </motion.button>

              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                className="cursor-pointer px-8 py-4 bg-transparent border-2 border-white text-white rounded-2xl font-bold hover:bg-white/10 transition-all duration-300"
                suppressHydrationWarning
              >
                Schedule a Demo
              </motion.button>
            </div>
          </motion.div>
        </div>
      </section > */}
      {/* ---------------- FAQ / QUICK GUIDE ---------------- */}
      <section id="faq" className="py-24 select-none relative overflow-hidden">
        <div className="absolute top-0 left-0 w-64 h-64 bg-blue-200 rounded-full blur-3xl opacity-20 -z-10"></div>
        <div className="absolute bottom-0 right-0 w-96 h-96 bg-indigo-200 rounded-full blur-3xl opacity-20 -z-10"></div>

        <div className="max-w-7xl mx-auto px-6 grid md:grid-cols-2 gap-12 items-start">
          {/* LEFT COLUMN: Accordion */}
          <div>
            <h2 className="text-3xl md:text-4xl font-black text-blue-900 mb-8">
              FAQ / Quick Guide
            </h2>
            <p className="text-gray-700 text-base mb-8 font-normal">
              Everything government staff and IT admins need to know about using
              TickIT effectively.
            </p>

            <div className="space-y-4">
              {[
                {
                  question: "How do I raise a ticket?",
                  answer:
                    "You can raise a ticket via the TickIT web portal, chatbot, or email. Select the type of request, provide details, and submit — TickIT will automatically route it to the correct department.",
                },
                {
                  question: "How is data secured?",
                  answer:
                    "TickIT uses end-to-end encryption, role-based access control, and audit trails to ensure complete data security and compliance with government IT standards.",
                },
                {
                  question: "Can I integrate with existing portals?",
                  answer:
                    "Yes, TickIT can seamlessly integrate with your existing email systems, legacy ticketing platforms, ERP solutions, and other government IT portals without disrupting workflows.",
                },
              ].map((item, idx) => (
                <motion.div
                  key={idx}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, delay: idx * 0.2 }}
                  className="border border-gray-200 rounded-xl bg-white shadow-md overflow-hidden hover:shadow-lg transition-shadow duration-300"
                >
                  <details className="group cursor-pointer">
                    <summary className="flex justify-between items-center p-4 text-base font-bold text-gray-800 list-none">
                      {item.question}
                      <span className="transition-transform duration-300 group-open:rotate-45 text-lg text-blue-600">
                        +
                      </span>
                    </summary>
                    <p className="p-4 pt-0 text-gray-600 text-sm leading-relaxed border-t border-gray-200">
                      {item.answer}
                    </p>
                  </details>
                </motion.div>
              ))}
            </div>
          </div>

          {/* RIGHT COLUMN: Key Stats / Visuals */}
          <div className="flex grid grid-cols-2 gap-6">
            {[
              {
                label: "Tickets Resolved Faster",
                value: "3x",
                gradient: "from-blue-500 to-blue-700",
                icon: Zap,
                bgGradient: "from-blue-50 to-blue-100",
              },
              {
                label: "Zero Misrouted Requests",
                value: "100%",
                gradient: "from-green-500 to-emerald-600",
                icon: CheckCircle,
                bgGradient: "from-green-50 to-emerald-100",
              },
              {
                label: "Employee Empowerment",
                value: "70%",
                gradient: "from-purple-500 to-purple-700",
                icon: Rocket,
                bgGradient: "from-purple-50 to-purple-100",
              },
              {
                label: "Customer Satisfaction",
                value: "95%",
                gradient: "from-orange-500 to-orange-600",
                icon: Target,
                bgGradient: "from-orange-50 to-orange-100",
              },
              {
                label: "Response Time Reduction",
                value: "80%",
                gradient: "from-teal-500 to-cyan-600",
                icon: BarChart3,
                bgGradient: "from-teal-50 to-cyan-100",
              },
              {
                label: "Cost Savings",
                value: "50%",
                gradient: "from-indigo-500 to-indigo-700",
                icon: Gem,
                bgGradient: "from-indigo-50 to-indigo-100",
              },
            ].map((stat, idx) => {
              const IconComponent = stat.icon;
              return (
                <motion.div
                  key={idx}
                  initial={{ opacity: 0, y: 30 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, delay: idx * 0.1 }}
                  whileHover={{ y: -8, scale: 1.02 }}
                  className={`group relative bg-gradient-to-br ${stat.bgGradient} rounded-3xl border border-gray-200 p-6 shadow-sm hover:shadow-xl transition-all duration-300 overflow-hidden`}
                >
                  {/* Decorative gradient overlay on hover */}
                  <div className={`absolute inset-0 bg-gradient-to-br ${stat.gradient} opacity-0 group-hover:opacity-5 transition-opacity duration-300`}></div>
                  
                  {/* Icon */}
                  <div className={`absolute -top-2 -right-2 w-16 h-16 bg-gradient-to-br ${stat.gradient} rounded-2xl flex items-center justify-center shadow-lg opacity-10 group-hover:opacity-20 transition-opacity duration-300`}>
                    <IconComponent className="w-8 h-8 text-white" />
                  </div>
                  
                  {/* Content */}
                  <div className="relative z-10">
                    <div className={`text-4xl font-black bg-gradient-to-br ${stat.gradient} bg-clip-text text-transparent mb-2`}>
                      {stat.value}
                    </div>
                    <div className="text-sm font-semibold text-gray-700 leading-tight">
                      {stat.label}
                    </div>
                  </div>
                  
                  {/* Subtle border accent */}
                  <div className={`absolute bottom-0 left-0 right-0 h-1 bg-gradient-to-r ${stat.gradient} opacity-0 group-hover:opacity-100 transition-opacity duration-300`}></div>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ---------------- TESTIMONIALS ---------------- */}
      <section className="py-20" id="testimonials">
        <div className="max-w-7xl mx-auto px-6">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="text-center mb-16"
          >
            <h2 className="text-4xl font-extrabold bg-gradient-to-br from-gray-900 to-gray-700 bg-clip-text text-transparent mb-4">
              Trusted by Industry Leaders
            </h2>
            <p className="text-gray-600 text-lg font-light">
              See what our customers have to say about their experience.
            </p>
          </motion.div>
        </div>

        {/* Infinite Moving Cards - Extended to show cards on sides */}
        <div className="relative -mx-6">
          <TestimonialInfiniteCards testimonials={testimonials} />
        </div>
      </section>

      <footer className="w-full">
        {/* ================= TOP GOV LOGOS ================ */}
        <div className="bg-white border-b border-gray-200 py-6 px-6 md:px-16">
          <div className="flex flex-wrap justify-between items-center gap-6">
            <img
              src="/g20.jpg"
              alt="G20 Logo"
              className="h-14 object-contain"
            />
            <img
              src="/power.svg"
              alt="Power Grid"
              className="h-14 object-contain"
            />
            {/* <img
              src="/emblem.png"
              alt="Government Emblem"
              className="h-14 object-contain"
            /> */}
            <img
              src="/Powergrid-logo.png"
              alt="PowerGrid Logo"
              className="h-14 object-contain"
            />
          </div>
        </div>

        {/* ================= MAIN BLUE AREA ================= */}
        <div className="bg-gradient-to-r from-[#0A1E43] to-[#0E3272] text-white py-14 px-6 md:px-16">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-12">
            {/* LEFT BLOCK – LOGO + SOCIALS */}
            <div>
              <img
                src="/Powergrid-logo.png"
                alt="PowerGrid Corporation"
                className="h-16 mb-4"
              />

              {/* Soft underline */}
              <div className="w-20 h-[2px] bg-white/40 mb-4"></div>

              <p className="text-sm mb-3 opacity-80">Follow us on</p>

              <div className="flex gap-5 text-xl">
                <i className="fab fa-facebook"></i>
                <i className="fab fa-twitter"></i>
                <i className="fab fa-youtube"></i>
                <i className="fab fa-linkedin"></i>
              </div>
            </div>

            {/* REGISTERED OFFICE */}
            <div>
              <h4 className="text-lg font-extrabold mb-3">Registered Office</h4>

              <p className="text-sm leading-relaxed flex items-start gap-3">
                <i className="fas fa-map-marker-alt mt-1"></i>
                B-9, Qutab Institutional Area,
                <br />
                Katwaria Sarai, New Delhi – 110016
              </p>
            </div>

            {/* CORPORATE OFFICE */}
            <div>
              <h4 className="text-lg font-extrabold mb-3">Corporate Office</h4>

              <p className="text-sm leading-relaxed flex items-start gap-3">
                <i className="fas fa-map-marker-alt mt-1"></i>
                Saudamini, Plot No. 2, Sector 29,
                <br />
                Gurgaon (Haryana) – 122001
              </p>
            </div>

            {/* EXTRA SECTION – USEFUL INFO */}
            <div>
              <h4 className="text-lg font-extrabold mb-3">Quick Information</h4>
              <ul className="text-sm space-y-2 opacity-90">
                <li>24x7 AI Ticketing Support</li>
                <li>Enterprise Grade Security</li>
                <li>Nationwide Operational Presence</li>
                <li>ISO & Gov Standards Compliant</li>
              </ul>
            </div>
          </div>
        </div>

        {/* ================= LINK STRIP ================= */}
        <div className="bg-black text-gray-300 py-8 px-6 md:px-16 text-sm">
          <div className="flex flex-wrap gap-6">
            <a href="#" className="hover:text-white">
              Copyright Policy
            </a>
            <a href="#" className="hover:text-white">
              Hyperlinking Policy
            </a>
            <a href="#" className="hover:text-white">
              Terms of Use
            </a>
            <a href="#" className="hover:text-white">
              Help
            </a>
            <a href="#" className="hover:text-white">
              Gazette of India
            </a>
            <a href="#" className="hover:text-white">
              Public Grievance
            </a>
            <a href="#" className="hover:text-white">
              FAQs
            </a>
          </div>

          <div className="mt-6 text-xs text-gray-500">
            Last Updated : 25 November, 2025
            <br />
            Visitors Count : 11478
          </div>
        </div>

        {/* ================= COPYRIGHT ================= */}
        <div className="bg-[#061936] text-gray-400 py-4 text-center text-xs">
          © {new Date().getFullYear()} Power Grid Corporation of India Ltd.
          (POWERGRID), Ministry of Power. All Rights Reserved
        </div>
      </footer>
    </div>
  );
}
