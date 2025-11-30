"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Wand2,
  Loader2,
  CheckCircle2,
  XCircle,
  Send,
  Sparkles,
  Lightbulb,
  Merge,
  Ticket,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

const exampleIssues = [
  "Find and merge duplicate tickets",
  "Merge duplicate tickets from different sources",
  "Find same tickets and merge them",
];

export default function AutonomousFixerCard() {
  const [userInput, setUserInput] = useState("");
  const [isRunning, setIsRunning] = useState(false);
  const [result, setResult] = useState(null);
  const [isExpanded, setIsExpanded] = useState(false);

  const runAutonomousFix = async () => {
    if (!userInput.trim() || isRunning) return;

    setIsRunning(true);
    setResult(null);
    setIsExpanded(false);

    try {
      const response = await fetch("/api/autonomous-fix", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          description: userInput,
          options: {
            timeWindow: 7,
            similarityThreshold: 0.85,
            autoMerge: true,
          },
        }),
      });

      const data = await response.json();

      if (data.success) {
        setResult(data);
        setIsExpanded(true);
      } else {
        setResult({
          error: data.error || "Failed to process request",
        });
      }
    } catch (error) {
      console.error("Error:", error);
      setResult({
        error: error.message || "Failed to connect to server",
      });
    } finally {
      setIsRunning(false);
    }
  };

  const handleExampleClick = (example) => {
    setUserInput(example);
  };

  return (
    <Card className="border-purple-200 bg-gradient-to-br from-purple-50/50 to-white">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="p-2 bg-purple-100 rounded-lg">
              <Wand2 className="w-5 h-5 text-purple-600" />
            </div>
            <CardTitle className="text-lg font-semibold text-gray-900">
              Autonomous Problem Solver
            </CardTitle>
          </div>
          {result && !result.error && (
            <Badge
              variant="outline"
              className="bg-green-50 text-green-700 border-green-200"
            >
              <CheckCircle2 className="w-3 h-3 mr-1" />
              Success
            </Badge>
          )}
        </div>
      </CardHeader>

      <CardContent className="space-y-3">
        {/* Input Field */}
        <div className="relative">
          <Input
            type="text"
            placeholder="Describe the issue to fix... (e.g., 'Find and merge duplicate tickets')"
            value={userInput}
            onChange={(e) => setUserInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !isRunning) {
                runAutonomousFix();
              }
            }}
            disabled={isRunning}
            className="pr-10 text-sm"
          />
          <Button
            onClick={() => runAutonomousFix()}
            disabled={isRunning || !userInput.trim()}
            size="sm"
            className="absolute right-1 top-1/2 -translate-y-1/2 h-7 px-2"
            variant="ghost"
          >
            {isRunning ? (
              <Loader2 className="h-3 w-3 animate-spin" />
            ) : (
              <Send className="h-3 w-3" />
            )}
          </Button>
        </div>

        {/* Example Issues */}
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-xs text-gray-500">
            <Lightbulb className="w-3 h-3" />
            <span>Try these examples:</span>
          </div>
          <div className="flex flex-col gap-1.5">
            {exampleIssues.map((example, index) => (
              <Button
                key={index}
                onClick={() => handleExampleClick(example)}
                disabled={isRunning}
                variant="outline"
                size="sm"
                className="w-full text-left justify-start text-xs h-8 text-gray-600 hover:text-gray-900"
              >
                <Sparkles className="mr-2 h-3 w-3 text-purple-500" />
                {example}
              </Button>
            ))}
          </div>
        </div>

        {/* Results */}
        <AnimatePresence>
          {result && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className="space-y-2 pt-2 border-t border-gray-100"
            >
              {result.error ? (
                <div className="flex items-start gap-2 p-2 bg-red-50 rounded text-xs">
                  <XCircle className="w-4 h-4 text-red-500 mt-0.5 shrink-0" />
                  <div className="flex-1">
                    <div className="font-medium text-red-900">Error</div>
                    <div className="text-red-700">{result.error}</div>
                  </div>
                </div>
              ) : (
                <>
                  {/* User Request Display */}
                  {result.userRequest && (
                    <div className="p-2 bg-blue-50 rounded text-xs">
                      <div className="font-medium text-blue-900 mb-1">
                        Your Request:
                      </div>
                      <div className="text-blue-700 italic">
                        "{result.userRequest}"
                      </div>
                    </div>
                  )}

                  {/* Summary Stats */}
                  {result.summary && (
                    <div className="grid grid-cols-3 gap-2 text-center">
                      <div>
                        <div className="text-lg font-bold text-blue-600">
                          {result.summary.groupsFound || 0}
                        </div>
                        <div className="text-xs text-gray-500">
                          Duplicate Groups
                        </div>
                      </div>
                      <div>
                        <div className="text-lg font-bold text-green-600">
                          {result.summary.ticketsMerged || 0}
                        </div>
                        <div className="text-xs text-gray-500">Merged</div>
                      </div>
                      <div>
                        <div className="text-lg font-bold text-purple-600">
                          {result.summary.ticketsAffected || 0}
                        </div>
                        <div className="text-xs text-gray-500">Affected</div>
                      </div>
                    </div>
                  )}

                  {/* Merged Tickets List */}
                  {result.merged && result.merged.length > 0 && (
                    <div className="mt-2 space-y-1 max-h-32 overflow-y-auto">
                      {result.merged.slice(0, 5).map((merge, index) => (
                        <div
                          key={index}
                          className="flex items-start gap-2 p-2 bg-green-50 rounded text-xs"
                        >
                          <Merge className="w-3 h-3 text-green-500 mt-0.5 shrink-0" />
                          <div className="flex-1 min-w-0">
                            <div className="font-medium text-gray-700">
                              Ticket #{merge.duplicateTicketId} → #
                              {merge.primaryTicketId}
                            </div>
                            <div className="text-gray-600 text-[10px]">
                              {merge.duplicateSource} → {merge.primarySource}
                            </div>
                          </div>
                        </div>
                      ))}
                      {result.merged.length > 5 && (
                        <div className="text-xs text-gray-500 text-center">
                          +{result.merged.length - 5} more
                        </div>
                      )}
                    </div>
                  )}

                  {/* Duplicate Groups */}
                  {result.duplicates && result.duplicates.length > 0 && (
                    <div className="mt-2">
                      <div className="text-xs font-medium text-gray-700 mb-1">
                        Duplicate Groups Found:
                      </div>
                      <div className="space-y-1 max-h-24 overflow-y-auto">
                        {result.duplicates.slice(0, 3).map((group, index) => (
                          <div
                            key={index}
                            className="flex items-center gap-2 p-1.5 bg-yellow-50 rounded text-xs"
                          >
                            <Ticket className="w-3 h-3 text-yellow-600" />
                            <span className="text-gray-700">
                              {group.tickets.length} duplicate(s) found
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Success Message */}
                  <div className="flex items-center gap-2 p-2 bg-green-50 rounded text-xs">
                    <CheckCircle2 className="w-4 h-4 text-green-500" />
                    <span className="text-green-700 font-medium">
                      {result.message || "Operation completed successfully"}
                    </span>
                  </div>
                </>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Info Text */}
        {!result && !isRunning && (
          <div className="text-xs text-gray-500 space-y-1 pt-2 border-t border-gray-100">
            <div className="flex items-center gap-2">
              <Wand2 className="w-3 h-3" />
              <span>AI autonomously fixes ticket issues</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-3 h-3" />
              <span>No suggestions - fixes are applied directly</span>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
