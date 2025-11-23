"use client";

import { motion } from "framer-motion";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { supabase } from "@/lib/supabaseClient";
import { storeUser } from "@/lib/auth";

export default function LoginPage() {
  const router = useRouter();
  const [formData, setFormData] = useState({
    email: "",
    password: "",
    rememberMe: true,
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [statusMessage, setStatusMessage] = useState("");
  const [authError, setAuthError] = useState("");

  const handleChange = (event) => {
    const { name, value, type, checked } = event.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setIsSubmitting(true);
    setStatusMessage("");
    setAuthError("");

    if (!supabase) {
      setAuthError("Supabase client not configured.");
      setIsSubmitting(false);
      return;
    }

    const normalizedEmail = formData.email.trim().toLowerCase();

    try {
      console.log("Submitting login for:", normalizedEmail);
      const { data: userRow, error: fetchError } = await supabase
        .from("users")
        .select(`
          *,
          groups:group_id (group_id, group_label)
        `)
        .eq("email", normalizedEmail)
        .maybeSingle();
      console.log("Supabase response:", { userRow, fetchError });

      if (fetchError) {
        setAuthError("Unable to verify credentials right now.");
        setIsSubmitting(false);
        return;
      }
      if (!userRow || userRow.password_hash !== formData.password) {
        setAuthError("Invalid email or password.");
        setIsSubmitting(false);
        return;
      }

      // Remove password_hash before storing
      const { password_hash, ...userDataWithoutPassword } = userRow;

      // Extract group_label from the joined groups data and add it to user data
      if (userDataWithoutPassword.groups) {
        // Handle both single object and array responses from Supabase
        const groupData = Array.isArray(userDataWithoutPassword.groups) 
          ? userDataWithoutPassword.groups[0] 
          : userDataWithoutPassword.groups;
        
        if (groupData && groupData.group_label) {
          userDataWithoutPassword.group_label = groupData.group_label;
        }
        // Remove the nested groups object as we've extracted what we need
        delete userDataWithoutPassword.groups;
      }

      // Store full user data in localStorage (except password)
      storeUser(userDataWithoutPassword);

      // Determine destination based on role and team assignment
      let destination = "/employee"; // default

      const userRole = (userRow.role || "").toLowerCase();

      if (userRole === "super admin" || userRole === "super_admin") {
        destination = "/super_admin";
      } else if (userRole === "admin") {
        // Admins always go to admin dashboard (not support dashboard)
        destination = "/admin";
      } else if (userRole === "support employee" && userRow.team_id) {
        // Support employees with team_id go to support dashboard
        destination = "/support";
      } else {
        // Users without team_id go to employee dashboard
        destination = "/employee";
      }

      setStatusMessage("Authentication succeeded. Redirecting…");
      await new Promise((resolve) => setTimeout(resolve, 400));
      router.push(destination);
    } catch (err) {
      console.error(err);
      setAuthError("Unable to authenticate right now. Please try again later.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const stats = [
    { label: "Avg. Response", value: "2m 11s" },
    { label: "Org Tickets", value: "12,480+" },
    { label: "Automation", value: "63%" },
  ];

  return (
    <div className="relative min-h-screen bg-gradient-to-br from-slate-50 via-blue-50/50 to-indigo-100 overflow-hidden">
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute -top-24 -right-16 w-80 h-80 bg-indigo-200/60 rounded-full blur-3xl" />
        <div className="absolute -bottom-32 -left-16 w-96 h-96 bg-blue-100/70 rounded-full blur-2xl" />
      </div>

      <div className="relative z-10 flex min-h-screen items-center justify-center px-6 py-16">
        <div className="grid w-full max-w-6xl grid-cols-1 gap-10 lg:grid-cols-2">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="relative hidden lg:block overflow-hidden rounded-3xl border border-white/30 bg-gradient-to-br from-gray-900 via-gray-900 to-indigo-900 p-10 text-white shadow-2xl"
          >
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(99,102,241,0.25),transparent_55%)]" />
            <div className="relative">
              <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-1 text-sm font-medium text-blue-100 backdrop-blur">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                Welcome back to PowerGrid
              </div>
              <h1 className="mt-6 text-4xl font-semibold leading-tight">
                Sign in to orchestrate every ticket, workflow, and conversation.
              </h1>
              <p className="mt-4 text-lg text-blue-100/80">
                Unified visibility across AI copilots, human agents, and
                enterprise knowledge—built for scale, speed, and security.
              </p>

              <div className="mt-10 grid grid-cols-3 gap-4">
                {stats.map((stat) => (
                  <div
                    key={stat.label}
                    className="rounded-2xl border border-white/10 bg-white/5 p-4 text-center backdrop-blur"
                  >
                    <div className="text-2xl font-semibold text-white">
                      {stat.value}
                    </div>
                    <div className="text-xs uppercase tracking-wide text-blue-100/70">
                      {stat.label}
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-10 space-y-4 text-blue-100/80">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-white/10">
                    <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none">
                      <path
                        d="M5 13l4 4L19 7"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </div>
                  Enterprise-grade multi-factor controls
                </div>
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-white/10">
                    <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none">
                      <path
                        d="M12 6v6l4 2"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </div>
                  Sub-second latency across global regions
                </div>
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-white/10">
                    <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none">
                      <path
                        d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </div>
                  SOC2, ISO 27001, and FedRAMP aligned
                </div>
              </div>

              <div className="mt-12 text-sm text-blue-100/60">
                Need an account?{" "}
                <Link
                  href="/"
                  className="font-semibold text-white underline-offset-4 hover:underline"
                >
                  Talk with our team
                </Link>
              </div>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15, duration: 0.6 }}
            className="rounded-3xl border border-white/60 bg-white/90 p-10 shadow-2xl backdrop-blur"
          >
            <div className="mb-8 flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-blue-600">
                  PowerGrid Control
                </p>
                <h2 className="mt-1 text-3xl font-semibold text-gray-900">
                  Sign in
                </h2>
                <p className="text-sm text-gray-500">
                  Authenticate using your enterprise credentials.
                </p>
              </div>
              <div className="rounded-2xl border border-gray-100 bg-gradient-to-br from-blue-50 to-indigo-50 px-3 py-2 text-xs font-semibold uppercase tracking-wide text-blue-600">
                Secure
              </div>
            </div>

            <form className="space-y-6" onSubmit={handleSubmit}>
              <div className="space-y-2">
                <label
                  htmlFor="email"
                  className="text-sm font-medium text-gray-700"
                >
                  Work Email
                </label>
                <input
                  id="email"
                  name="email"
                  type="email"
                  required
                  value={formData.email}
                  onChange={handleChange}
                  placeholder="you@company.com"
                  className="w-full rounded-2xl border border-gray-200 bg-white px-4 py-3 text-gray-900 shadow-inner focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                />
              </div>

              <div className="space-y-2">
                <label
                  htmlFor="password"
                  className="text-sm font-medium text-gray-700"
                >
                  Password
                </label>
                <input
                  id="password"
                  name="password"
                  type="password"
                  required
                  value={formData.password}
                  onChange={handleChange}
                  placeholder="Enter your password"
                  className="w-full rounded-2xl border border-gray-200 bg-white px-4 py-3 text-gray-900 shadow-inner focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
                <div className="text-right text-sm">
                  <button
                    type="button"
                    className="text-blue-600 hover:text-blue-700"
                  >
                    Forgot password?
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between">
                <label className="inline-flex items-center gap-3 text-sm text-gray-600">
                  <input
                    type="checkbox"
                    name="rememberMe"
                    checked={formData.rememberMe}
                    onChange={handleChange}
                    className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                  />
                  Remember this device
                </label>
                <div className="text-xs font-medium uppercase tracking-wide text-gray-400">
                  SSO available
                </div>
              </div>

              <motion.button
                type="submit"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                disabled={isSubmitting}
                className="flex w-full items-center justify-center rounded-2xl bg-gradient-to-r from-blue-500 to-indigo-600 px-6 py-3 text-base font-semibold text-white shadow-lg shadow-blue-500/25 transition-all disabled:opacity-70"
              >
                {isSubmitting ? "Securing session…" : "Access dashboard"}
              </motion.button>

              {authError && (
                <div className="rounded-2xl border border-red-100 bg-red-50/80 px-4 py-3 text-sm text-red-600">
                  {authError}
                </div>
              )}
              {statusMessage && (
                <div className="rounded-2xl border border-dashed border-gray-200 bg-gray-50 px-4 py-3 text-sm text-gray-600">
                  {statusMessage}
                </div>
              )}
            </form>

            <div className="mt-10 space-y-4">
              <div className="flex items-center gap-3 rounded-2xl border border-gray-100 bg-white/80 p-4 text-sm text-gray-600">
                <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
                  <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none">
                    <path
                      d="M5 5h14M5 12h14M5 19h14"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </div>
                Federated logins, device posture checks, and audit-ready
                history.
              </div>
              <div className="flex justify-between text-xs text-gray-400">
                <span>Version 3.28 • Status: All systems operational</span>
                <Link
                  href="/chat"
                  className="font-medium text-blue-600 hover:text-blue-700"
                >
                  Need support?
                </Link>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  );
}
