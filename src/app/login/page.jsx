"use client";

import { GalleryVerticalEnd } from "lucide-react";
import { LoginForm } from "@/components/login-form";
import { motion } from "framer-motion";
import { AnimatedGradientText } from "@/components/ui/animated-gradient-text";

export default function LoginPage() {
  return (
    <div className="relative flex h-screen overflow-hidden -mt-4 -mb-4 md:mt-0 md:mb-0">
      {/* Animated Gradient Background */}
      <div className="absolute inset-0 bg-black">
        <motion.div
          className="absolute inset-0 opacity-30"
          animate={{
            background: [
              "radial-gradient(circle at 20% 30%, rgba(59, 130, 246, 0.3), transparent 50%)",
              "radial-gradient(circle at 80% 70%, rgba(139, 92, 246, 0.3), transparent 50%)",
              "radial-gradient(circle at 40% 80%, rgba(236, 72, 153, 0.3), transparent 50%)",
              "radial-gradient(circle at 60% 20%, rgba(34, 197, 94, 0.2), transparent 50%)",
              "radial-gradient(circle at 20% 30%, rgba(59, 130, 246, 0.3), transparent 50%)",
            ],
          }}
          transition={{
            duration: 15,
            repeat: Infinity,
            ease: "linear",
          }}
        />
        <motion.div
          className="absolute inset-0 opacity-20"
          animate={{
            background: [
              "radial-gradient(circle at 80% 20%, rgba(139, 92, 246, 0.2), transparent 50%)",
              "radial-gradient(circle at 20% 80%, rgba(59, 130, 246, 0.2), transparent 50%)",
              "radial-gradient(circle at 60% 50%, rgba(236, 72, 153, 0.2), transparent 50%)",
              "radial-gradient(circle at 40% 60%, rgba(34, 197, 94, 0.15), transparent 50%)",
              "radial-gradient(circle at 80% 20%, rgba(139, 92, 246, 0.2), transparent 50%)",
            ],
          }}
          transition={{
            duration: 20,
            repeat: Infinity,
            ease: "linear",
          }}
        />
      </div>

      <div className="relative z-10 flex flex-col gap-4 p-6 md:p-10 w-full items-center justify-center">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="flex justify-center gap-2 mb-8"
        >
          <a href="#" className="flex items-center gap-3 font-semibold">
            <motion.div
              initial={{ scale: 0, rotate: -180 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={{ duration: 0.5, delay: 0.2 }}
              className="bg-gradient-to-br from-blue-500 to-purple-600 flex size-8 items-center justify-center rounded-lg shadow-lg"
            >
              <GalleryVerticalEnd className="size-5 text-white" />
            </motion.div>
            <AnimatedGradientText
              className="text-2xl font-bold"
              speed={2}
              colorFrom="#3b82f6"
              colorTo="#8b5cf6"
            >
              AI-Powered Ticketing Platform
            </AnimatedGradientText>
          </a>
        </motion.div>
        <div className="w-full max-w-md">
          <LoginForm />
        </div>
      </div>
    </div>
  );
}
