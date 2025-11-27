"use client";

import { LoginForm } from "@/components/login-form";
import { Particles } from "@/components/ui/particles";
import { BlurFade } from "@/components/ui/blur-fade";

export default function LoginPage() {
  return (
    <div className="relative flex min-h-screen items-center justify-center bg-background p-4 overflow-hidden">
      {/* Particles Background Animation */}
      <Particles
        className="absolute inset-0"
        quantity={80}
        ease={80}
        color="#3b82f6"
        size={0.5}
      />

      <div className="relative z-10 w-full max-w-2xl space-y-8">
        <BlurFade delay={0.1} direction="up">
          <div className="text-center space-y-4">
            <h1 className="text-4xl font-bold text-foreground">
              AI-Powered Unified Ticketing System
            </h1>
            <p className="text-lg text-muted-foreground leading-relaxed max-w-2xl mx-auto">
              Consolidate tickets from GLPI, Solman, and email into one
              intelligent platform. Automated classification, smart routing, and
              AI-powered self-service for faster resolution.
            </p>
          </div>
        </BlurFade>

        <BlurFade delay={0.3} direction="up">
          <div className="flex justify-center">
            <div className="w-full max-w-md">
              <LoginForm />
            </div>
          </div>
        </BlurFade>
      </div>
    </div>
  );
}
