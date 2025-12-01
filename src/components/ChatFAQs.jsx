"use client";

import React, { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Sparkles, ArrowRight } from "lucide-react";
import { getUserFAQs, trackFAQInteraction } from "@/lib/faqService";
import { getUser } from "@/lib/auth";

const cardVariants = {
  hidden: { opacity: 0, y: 20, scale: 0.95 },
  show: (index) => ({
    opacity: 1,
    y: 0,
    scale: 1,
    transition: {
      delay: index * 0.1,
      duration: 0.3,
      ease: "easeOut",
    },
  }),
  hover: {
    scale: 1.02,
    y: -2,
    transition: { duration: 0.2 },
  },
};

export default function ChatFAQs({ userId, userGlpiId, onFAQClick, showOnlyWhenEmpty = true }) {
  const [faqs, setFaqs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadFAQs() {
      if (!userId || !userGlpiId) {
        const currentUser = getUser();
        if (currentUser?.user_id && currentUser?.glpi_id) {
          await fetchFAQs(currentUser.user_id, currentUser.glpi_id);
        } else {
          setLoading(false);
        }
        return;
      }
      await fetchFAQs(userId, userGlpiId);
    }

    loadFAQs();
  }, [userId, userGlpiId]);

  async function fetchFAQs(uid, glpiId) {
    try {
      setLoading(true);
      const userFAQs = await getUserFAQs(uid, glpiId);
      setFaqs(userFAQs || []);
    } catch (error) {
      console.error("Error loading FAQs:", error);
      setFaqs([]);
    } finally {
      setLoading(false);
    }
  }

  const handleFAQClick = async (faq) => {
    // Track interaction
    if (userId) {
      await trackFAQInteraction(faq.id, userId, "click");
    }

    // Send the question as a user message
    if (onFAQClick) {
      onFAQClick(faq.question, true); // true = send immediately
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-8">
        <div className="flex items-center gap-2 text-muted-foreground">
          <Sparkles className="w-4 h-4 animate-pulse" />
          <span className="text-sm">Loading suggestions...</span>
        </div>
      </div>
    );
  }

  if (faqs.length === 0) {
    return null;
  }

  return (
    <div className="w-full max-w-4xl mx-auto py-8">
      {/* Header */}
      <div className="flex items-center gap-2 mb-6 justify-center">
        <Sparkles className="w-5 h-5 text-primary" />
        <h2 className="text-lg font-semibold text-foreground">
          Suggested Questions
        </h2>
      </div>

      {/* FAQ Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {faqs.map((faq, index) => (
          <motion.button
            key={faq.id}
            custom={index}
            initial="hidden"
            animate="show"
            whileHover="hover"
            variants={cardVariants}
            onClick={() => handleFAQClick(faq)}
            className="group relative text-left p-4 rounded-xl border border-border bg-card hover:border-primary/50 hover:bg-primary/5 transition-all duration-200 shadow-sm hover:shadow-md"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-foreground group-hover:text-primary transition-colors line-clamp-2">
                  {faq.question}
                </p>
                {faq.category && (
                  <span className="inline-block mt-2 text-xs text-muted-foreground bg-muted px-2 py-0.5 rounded-full">
                    {faq.category}
                  </span>
                )}
              </div>
              <ArrowRight className="w-4 h-4 text-muted-foreground group-hover:text-primary group-hover:translate-x-1 transition-all shrink-0 mt-0.5" />
            </div>
          </motion.button>
        ))}
      </div>
    </div>
  );
}

