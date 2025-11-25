// POWERGRID TickIT Landing Page
"use client";
import { motion, useScroll, useTransform } from "framer-motion";
import { useRouter } from "next/navigation";
import { useState, useRef } from "react";
import { TextAnimate } from "@/components/ui/text-animate";
import { AuroraText } from "@/components/ui/aurora-text";
import { TypingAnimation } from "@/components/ui/typing-animation";
import { NumberTicker } from "@/components/ui/number-ticker";
import { Marquee } from "@/components/ui/marquee";
import { ScrollProgress } from "@/components/ui/scroll-progress";
import { AnimatedGradientText } from "@/components/ui/animated-gradient-text";
import { AnimatedGridPattern } from "@/components/ui/animated-grid-pattern";
import { Button } from "@/components/ui/button";
import {
  Mail,
  Phone,
  MapPin,
  MessageSquare,
  Zap,
  Brain,
  Route,
  BookOpen,
  Bell,
  CheckCircle2,
  ArrowRight,
  Globe,
  FileText,
  Bot,
  Network,
  Shield,
} from "lucide-react";

export default function LandingPage() {
  const router = useRouter();
  const heroRef = useRef(null);
  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ["start start", "end start"],
  });
  const opacity = useTransform(scrollYProgress, [0, 0.5], [1, 0]);
  const y = useTransform(scrollYProgress, [0, 0.5], [0, -50]);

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
      icon: <Network className="w-6 h-6" />,
      title: "Unified Ingestion",
      description:
        "Consolidate tickets from GLPI, Solman, Email, and Chatbot into a single unified platform. No more navigating multiple portals.",
    },
    {
      icon: <Brain className="w-6 h-6" />,
      title: "AI-Powered Classification",
      description:
        "Natural Language Processing instantly interprets and categorizes your queries, ensuring tickets reach the right team automatically.",
    },
    {
      icon: <Route className="w-6 h-6" />,
      title: "Intelligent Routing",
      description:
        "AI analyzes context, urgency, and historical patterns to automatically assign tickets to the correct support team.",
    },
    {
      icon: <Bot className="w-6 h-6" />,
      title: "Self-Service Resolution",
      description:
        "AI chatbots resolve common issues like password resets and VPN access without human intervention, 24/7.",
    },
    {
      icon: <BookOpen className="w-6 h-6" />,
      title: "Knowledge Base",
      description:
        "Smart recommendations for relevant articles and automatic suggestions for new knowledge base entries based on ticket trends.",
    },
    {
      icon: <Bell className="w-6 h-6" />,
      title: "Configurable Alerts",
      description:
        "Customizable email and SMS notifications for specific events as per your organizational requirements.",
    },
  ];

  const integrations = [
    {
      name: "GLPI",
      description: "Seamless integration with GLPI ticketing system",
      icon: <FileText className="w-8 h-8" />,
    },
    {
      name: "Solman",
      description: "Direct connection to SAP Solution Manager",
      icon: <Network className="w-8 h-8" />,
    },
    {
      name: "Email",
      description: "Automatic ticket creation from email queries",
      icon: <Mail className="w-8 h-8" />,
    },
    {
      name: "Chatbot",
      description: "AI-powered chatbot for instant support",
      icon: <MessageSquare className="w-8 h-8" />,
    },
  ];

  const benefits = [
    {
      title: "No More Portal Hopping",
      description:
        "Access all your tickets from GLPI, Solman, and Email in one place",
      icon: <CheckCircle2 className="w-5 h-5" />,
    },
    {
      title: "Instant AI Responses",
      description:
        "Get immediate answers to common IT questions without waiting",
      icon: <CheckCircle2 className="w-5 h-5" />,
    },
    {
      title: "Smart Ticket Routing",
      description:
        "Tickets automatically assigned to the right team based on AI analysis",
      icon: <CheckCircle2 className="w-5 h-5" />,
    },
    {
      title: "24/7 Availability",
      description:
        "AI chatbot available round the clock for self-service support",
      icon: <CheckCircle2 className="w-5 h-5" />,
    },
  ];

  return (
    <div className="relative min-h-screen bg-black overflow-hidden">
      {/* Scroll Progress Bar */}
      <ScrollProgress />

      {/* Enhanced Background Layers */}
      <div className="fixed inset-0 z-0 pointer-events-none bg-black">
        {/* Animated Grid Pattern */}
        <AnimatedGridPattern
          numSquares={120}
          maxOpacity={0.2}
          duration={4}
          className="opacity-100 text-blue-500/10"
        />
      </div>

      {/* Hero Section */}
      <section
        ref={heroRef}
        className="relative z-10 overflow-hidden pt-20 pb-32"
      >
        <div className="max-w-7xl mx-auto px-6 py-20">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
            className="text-center"
          >
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ delay: 0.2, type: "spring" }}
              className="inline-flex items-center gap-3 bg-gradient-to-r from-blue-900/90 to-indigo-900/90 backdrop-blur-xl rounded-2xl px-6 py-3 border border-blue-400/40 shadow-lg shadow-blue-500/30 mb-8"
            >
              <Globe className="w-5 h-5 text-blue-300" />
              <TextAnimate
                as="span"
                by="character"
                animation="blurIn"
                delay={0.3}
                className="text-sm font-bold text-white"
              >
                POWERGRID
              </TextAnimate>
              <div className="w-2 h-2 bg-emerald-400 rounded-full animate-pulse"></div>
              <TextAnimate
                as="span"
                by="word"
                animation="slideUp"
                delay={0.5}
                className="text-sm font-medium text-blue-200"
              >
                Centralized IT Support System
              </TextAnimate>
            </motion.div>

            <h1 className="text-5xl md:text-7xl font-bold mb-6">
              <TextAnimate
                by="word"
                animation="blurInUp"
                delay={0.7}
                className="text-white block"
              >
                One Platform for All
              </TextAnimate>
              <motion.div
                style={{ opacity, y }}
                className="block"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 2.5, duration: 0.5 }}
              >
                <AuroraText
                  colors={["#3b82f6", "#2563eb", "#1d4ed8", "#60a5fa"]}
                  speed={1.5}
                  className="block text-5xl md:text-7xl font-bold"
                >
                  <TypingAnimation
                    words={["IT Support Needs"]}
                    typeSpeed={100}
                    deleteSpeed={50}
                    pauseDelay={2000}
                    loop={false}
                    showCursor={true}
                    cursorStyle="line"
                    delay={2.8}
                    startOnView={false}
                    className="block"
                  />
                </AuroraText>
              </motion.div>
            </h1>

            <p className="text-xl text-gray-300 max-w-3xl mx-auto mb-8 leading-relaxed">
              <TextAnimate
                as="span"
                by="word"
                animation="fadeIn"
                delay={1.2}
                className="block"
              >
                Unified AI-powered ticketing system that consolidates GLPI,
                Solman, and Email into a single intelligent platform. Get
                instant resolutions, smart routing, and seamless support
                experience.
              </TextAnimate>
            </p>

            <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 1.6, duration: 0.6 }}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
              >
                <Button
                  onClick={() => router.push("/login")}
                  className="px-8 py-6 text-lg font-semibold bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 text-white rounded-2xl shadow-lg shadow-blue-500/50 hover:shadow-xl hover:shadow-blue-500/60 hover:from-blue-500 hover:via-indigo-500 hover:to-purple-500 transition-all duration-300 border-0"
                >
                  Sign In
                </Button>
              </motion.div>
            </div>
          </motion.div>

          {/* Stats Grid */}
          <motion.div
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.6 }}
            className="grid grid-cols-2 lg:grid-cols-4 gap-6 mt-16"
          >
            {stats.map((stat, index) => (
              <motion.div
                key={stat.label}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: stat.delay || 0.8 + index * 0.1 }}
                className="bg-gradient-to-br from-blue-900/40 to-indigo-900/40 backdrop-blur-xl rounded-2xl border border-blue-500/30 p-6 text-center shadow-lg shadow-blue-500/20 hover:shadow-xl hover:shadow-blue-500/30 hover:border-blue-400/50 transition-all duration-300"
              >
                <div className="text-2xl md:text-3xl font-bold text-white">
                  <NumberTicker
                    value={stat.value}
                    startValue={0}
                    direction="up"
                    delay={stat.delay ? stat.delay - 0.8 : 0}
                    decimalPlaces={stat.decimalPlaces || 0}
                    className="text-white"
                  />
                  {stat.unit}
                </div>
                <div className="text-sm text-gray-300 mt-2 font-medium">
                  <TextAnimate
                    as="span"
                    by="word"
                    animation="fadeIn"
                    delay={stat.delay ? stat.delay + 0.2 : 1}
                    className="block"
                  >
                    {stat.label}
                  </TextAnimate>
                </div>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* Features Section */}
      <section className="relative z-10 py-20 bg-black/40 backdrop-blur-sm">
        <div className="max-w-7xl mx-auto px-6">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            viewport={{ once: true }}
            className="text-center mb-16"
          >
            <h2 className="text-4xl md:text-5xl font-bold text-white mb-4">
              <TextAnimate
                by="word"
                animation="blurInUp"
                delay={0.2}
                className="block"
              >
                Complete IT Support Solution
              </TextAnimate>
            </h2>
            <p className="text-gray-300 text-lg max-w-3xl mx-auto">
              <TextAnimate
                as="span"
                by="word"
                animation="fadeIn"
                delay={0.4}
                className="block"
              >
                From unified ticket ingestion to AI-powered resolution,
                everything you need to transform your IT support experience at
                POWERGRID.
              </TextAnimate>
            </p>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((feature, index) => (
              <motion.div
                key={feature.title}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.1 }}
                whileHover={{ y: -5 }}
                className="bg-gradient-to-br from-blue-900/40 to-indigo-900/40 backdrop-blur-xl rounded-2xl border border-blue-500/30 p-6 shadow-lg shadow-blue-500/20 hover:shadow-xl hover:shadow-blue-500/30 hover:border-blue-400/50 transition-all duration-300 group"
              >
                <div className="w-12 h-12 bg-gradient-to-br from-blue-600 to-indigo-600 rounded-xl flex items-center justify-center text-white mb-4 group-hover:scale-110 transition-transform duration-300 shadow-lg shadow-blue-500/30">
                  {feature.icon}
                </div>
                <h3 className="text-xl font-semibold text-white mb-3">
                  <TextAnimate
                    as="span"
                    by="word"
                    animation="slideUp"
                    delay={0.1 + index * 0.1}
                    className="block"
                  >
                    {feature.title}
                  </TextAnimate>
                </h3>
                <p className="text-gray-300 leading-relaxed">
                  <TextAnimate
                    as="span"
                    by="word"
                    animation="fadeIn"
                    delay={0.2 + index * 0.1}
                    className="block"
                  >
                    {feature.description}
                  </TextAnimate>
                </p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Integrations Section */}
      <section className="relative z-10 py-20 bg-black/40 backdrop-blur-sm">
        <div className="max-w-7xl mx-auto px-6">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            viewport={{ once: true }}
            className="text-center mb-16"
          >
            <h2 className="text-4xl md:text-5xl font-bold text-white mb-4">
              <TextAnimate
                by="word"
                animation="blurInUp"
                delay={0.2}
                className="block"
              >
                Unified Platform Integration
              </TextAnimate>
            </h2>
            <p className="text-gray-300 text-lg max-w-2xl mx-auto">
              <TextAnimate
                as="span"
                by="word"
                animation="fadeIn"
                delay={0.4}
                className="block"
              >
                All your existing ticketing systems consolidated into one
                intelligent platform.
              </TextAnimate>
            </p>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {integrations.map((integration, index) => (
              <motion.div
                key={integration.name}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.1 }}
                whileHover={{ y: -5, scale: 1.02 }}
                className="bg-gradient-to-br from-blue-900/40 to-indigo-900/40 backdrop-blur-xl rounded-2xl border border-blue-500/30 p-6 shadow-lg shadow-blue-500/20 hover:shadow-xl hover:shadow-blue-500/30 hover:border-blue-400/50 transition-all duration-300 text-center group"
              >
                <div className="w-16 h-16 bg-gradient-to-br from-blue-600 to-indigo-600 rounded-xl flex items-center justify-center text-white mb-4 mx-auto group-hover:scale-110 transition-transform duration-300 shadow-lg shadow-blue-500/30">
                  {integration.icon}
                </div>
                <h3 className="text-xl font-semibold text-white mb-2">
                  {integration.name}
                </h3>
                <p className="text-gray-300 text-sm leading-relaxed">
                  {integration.description}
                </p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Benefits Section */}
      <section className="relative z-10 py-20 bg-black/40 backdrop-blur-sm border-t border-blue-500/20">
        <div className="max-w-7xl mx-auto px-6">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            viewport={{ once: true }}
            className="text-center mb-16"
          >
            <h2 className="text-4xl md:text-5xl font-bold text-white mb-4">
              <TextAnimate
                by="word"
                animation="blurInUp"
                delay={0.2}
                className="block"
              >
                Why POWERGRID Employees Love TickIT
              </TextAnimate>
            </h2>
            <p className="text-gray-300 text-lg max-w-2xl mx-auto">
              <TextAnimate
                as="span"
                by="word"
                animation="fadeIn"
                delay={0.4}
                className="block"
              >
                Experience the difference with our AI-powered centralized
                support system.
              </TextAnimate>
            </p>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl mx-auto">
            {benefits.map((benefit, index) => (
              <motion.div
                key={benefit.title}
                initial={{ opacity: 0, x: index % 2 === 0 ? -30 : 30 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.1 }}
                className="bg-slate-900/80 backdrop-blur-xl rounded-2xl border border-blue-500/20 p-6 shadow-lg shadow-blue-500/10 hover:shadow-xl hover:shadow-blue-500/20 hover:border-blue-500/40 transition-all duration-300 flex gap-4 items-start"
              >
                <div className="w-10 h-10 bg-gradient-to-br from-blue-600 to-indigo-600 rounded-lg flex items-center justify-center text-white flex-shrink-0 shadow-lg shadow-blue-500/30">
                  {benefit.icon}
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-white mb-2">
                    {benefit.title}
                  </h3>
                  <p className="text-gray-300 text-sm leading-relaxed">
                    {benefit.description}
                  </p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="relative z-10 py-20 bg-black/40 backdrop-blur-sm border-t border-blue-500/20">
        <div className="max-w-4xl mx-auto px-6 text-center">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            viewport={{ once: true }}
          >
            <h2 className="text-4xl md:text-5xl font-bold text-white mb-6">
              <TextAnimate
                by="word"
                animation="blurInUp"
                delay={0.2}
                className="block"
              >
                Ready to Simplify Your IT Support?
              </TextAnimate>
            </h2>
            <p className="text-gray-300 text-xl mb-8 max-w-2xl mx-auto">
              <TextAnimate
                as="span"
                by="word"
                animation="fadeIn"
                delay={0.4}
                className="block"
              >
                Access all your IT tickets from one unified platform. Get
                instant AI-powered responses and seamless support experience.
              </TextAnimate>
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <motion.div
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
              >
                <Button
                  onClick={() => router.push("/login")}
                  className="px-8 py-6 text-lg font-semibold bg-gradient-to-r from-blue-600 via-indigo-600 to-blue-700 text-white rounded-2xl shadow-lg shadow-blue-500/50 hover:shadow-xl hover:shadow-blue-500/60 hover:from-blue-500 hover:via-indigo-500 hover:to-blue-600 transition-all duration-300 border-0 flex items-center gap-2"
                >
                  Access TickIT Platform
                  <ArrowRight className="w-5 h-5" />
                </Button>
              </motion.div>
              <motion.div
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
              >
                <Button
                  variant="outline"
                  className="px-8 py-6 text-lg font-semibold bg-transparent border-2 border-blue-500/50 text-white rounded-2xl hover:bg-blue-500/10 hover:border-blue-500 hover:text-white transition-all duration-300 backdrop-blur-sm"
                  onClick={() => router.push("/chat")}
                >
                  Try AI Chatbot
                </Button>
              </motion.div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Footer */}
      <footer className="relative z-10 bg-black/80 backdrop-blur-xl border-t border-blue-500/20">
        <div className="max-w-7xl mx-auto px-6 py-12">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-8">
            {/* Company Info */}
            <div className="col-span-1 md:col-span-2">
              <h3 className="text-2xl font-bold text-white mb-4">
                <AnimatedGradientText
                  colorFrom="#3b82f6"
                  colorTo="#2563eb"
                  speed={1}
                >
                  POWERGRID TickIT
                </AnimatedGradientText>
              </h3>
              <p className="text-gray-300 mb-4 max-w-md">
                <TextAnimate
                  as="span"
                  by="word"
                  animation="fadeIn"
                  delay={0.1}
                  className="block"
                >
                  Centralized AI-powered IT support system for POWERGRID
                  employees. Unified platform integrating GLPI, Solman, Email,
                  and Chatbot for seamless support experience.
                </TextAnimate>
              </p>
              <div className="flex items-center gap-2 text-sm text-gray-400">
                <Shield className="w-4 h-4 text-blue-400" />
                <span>Enterprise-grade security & compliance</span>
              </div>
            </div>

            {/* Quick Links */}
            <div>
              <h4 className="text-white font-semibold mb-4">
                <TextAnimate
                  as="span"
                  by="word"
                  animation="fadeIn"
                  delay={0.2}
                  className="block"
                >
                  Quick Links
                </TextAnimate>
              </h4>
              <ul className="space-y-2">
                {[
                  "Features",
                  "Knowledge Base",
                  "Help & Support",
                  "System Status",
                ].map((link, index) => (
                  <li key={link}>
                    <a
                      href="#"
                      className="text-gray-300 hover:text-blue-400 transition-colors"
                    >
                      <TextAnimate
                        as="span"
                        by="word"
                        animation="fadeIn"
                        delay={0.3 + index * 0.1}
                        className="block"
                      >
                        {link}
                      </TextAnimate>
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            {/* Contact */}
            <div>
              <h4 className="text-white font-semibold mb-4">
                <TextAnimate
                  as="span"
                  by="word"
                  animation="fadeIn"
                  delay={0.2}
                  className="block"
                >
                  Contact
                </TextAnimate>
              </h4>
              <ul className="space-y-3">
                <li className="flex items-center gap-2 text-gray-300">
                  <Mail className="w-4 h-4 text-blue-400" />
                  <span className="text-sm">helpdesk@powergrid.in</span>
                </li>
                <li className="flex items-center gap-2 text-gray-300">
                  <Phone className="w-4 h-4 text-blue-400" />
                  <span className="text-sm">IT Helpdesk: Ext. 5555</span>
                </li>
                <li className="flex items-center gap-2 text-gray-300">
                  <Globe className="w-4 h-4 text-blue-400" />
                  <span className="text-sm">www.powergrid.in</span>
                </li>
              </ul>
            </div>
          </div>

          {/* Bottom Bar */}
          <div className="border-t border-gray-800 pt-8 flex flex-col md:flex-row justify-between items-center gap-4">
            <p className="text-gray-400 text-sm">
              <TextAnimate
                as="span"
                by="word"
                animation="fadeIn"
                delay={0.1}
                className="block"
              >
                {`© ${new Date().getFullYear()} POWERGRID Corporation of India Limited. All rights reserved.`}
              </TextAnimate>
            </p>
            <div className="flex gap-6">
              {["Privacy Policy", "Terms of Use", "IT Policy"].map(
                (item, index) => (
                  <a
                    key={item}
                    href="#"
                    className="text-gray-400 hover:text-blue-400 text-sm transition-colors"
                  >
                    <TextAnimate
                      as="span"
                      by="word"
                      animation="fadeIn"
                      delay={0.2 + index * 0.1}
                      className="block"
                    >
                      {item}
                    </TextAnimate>
                  </a>
                )
              )}
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
