"use client";

import { motion, useScroll } from "motion/react";

import { cn } from "@/lib/utils";

export function ScrollProgress({ className, ref, ...props }) {
  const { scrollYProgress } = useScroll();

  return (
    <motion.div
      ref={ref}
      className={cn(
        "fixed inset-x-0 top-0 z-50 h-1 origin-left bg-gradient-to-r from-blue-500 via-indigo-500 to-purple-500",
        className
      )}
      style={{
        scaleX: scrollYProgress,
      }}
      {...props}
    />
  );
}
