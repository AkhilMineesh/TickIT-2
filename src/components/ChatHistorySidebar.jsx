"use client";

import React from "react";
import { motion, AnimatePresence } from "framer-motion";
import { MessageSquare, Trash2, Plus, Clock, Check } from "lucide-react";

export default function ChatHistorySidebar({
  sidebarOpen,
  setSidebarOpen,
  chatSessions,
  loadingSessions,
  currentChatId,
  showClearConfirm,
  onNewChat,
  onSelectChat,
  onDeleteChat,
  onClearHistory,
  onClearAllChats,
  formatDate,
  confirmDeleteChatId,
}) {
  return (
    <>
      {/* Overlay for mobile */}
      <AnimatePresence>
        {sidebarOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="cursor-pointer fixed inset-0 bg-black/50 z-40 lg:hidden"
              onClick={() => setSidebarOpen(false)}
            />
            {/* Sidebar */}
            <motion.aside
              initial={{ x: -256 }}
              animate={{ x: 0 }}
              exit={{ x: -256 }}
              transition={{ duration: 0.3, ease: "easeInOut" }}
              className="fixed left-0 top-0 h-screen w-64 bg-card border-r border-border z-40 flex flex-col shadow-xl lg:relative lg:h-screen lg:w-64 lg:z-30 flex-shrink-0"
              style={{ overflow: 'hidden' }}
            >
              {/* Sidebar Header */}
              <div className="p-4 border-b border-border flex-shrink-0">
                <div className="flex items-center justify-between pl-5">
                  <h2 className="text-lg font-semibold text-foreground -left-10">
                    Chat History
                  </h2>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={onClearAllChats}
                      className={`cursor-pointer p-2 rounded-lg transition-colors ${
                        showClearConfirm
                          ? "bg-destructive text-destructive-foreground hover:bg-destructive/90"
                          : "hover:bg-muted text-foreground"
                      }`}
                      aria-label={showClearConfirm ? "Confirm clear all" : "Clear all chats"}
                      title={showClearConfirm ? "Confirm clear all" : "Clear all chats"}
                    >
                      <Trash2 className="w-5 h-5" />
                    </button>
                    <button
                      onClick={onNewChat}
                      className="cursor-pointer p-2 rounded-lg hover:bg-muted transition-colors"
                      aria-label="New chat"
                      title="New chat"
                    >
                      <Plus className="w-5 h-5 text-foreground" />
                    </button>
                  </div>
                </div>
              </div>

              {/* Chat Sessions List */}
              <div className="flex-1 overflow-y-auto p-2 min-h-0" style={{ minHeight: 0 }}>
                {loadingSessions ? (
                  <div className="text-center py-8 text-muted-foreground">
                    <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-primary mb-2"></div>
                    <p className="text-sm">Loading chats...</p>
                  </div>
                ) : chatSessions.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    <MessageSquare className="w-12 h-12 mx-auto mb-2 opacity-50" />
                    <p className="text-sm">No chat history</p>
                    <p className="text-xs mt-1">Start a new conversation</p>
                  </div>
                ) : (
                  <div className="space-y-1">
                    {chatSessions.map((session) => (
                      <motion.div
                        key={session.id}
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        className={`w-full text-left p-3 rounded-lg transition-colors group relative ${
                          currentChatId === session.id
                            ? "bg-primary text-primary-foreground"
                            : "hover:bg-muted text-foreground"
                        }`}
                      >
                        <div
                          onClick={() => onSelectChat(session.id)}
                          className="flex items-start gap-3 cursor-pointer"
                        >
                          <MessageSquare
                            className={`w-5 h-5 mt-0.5 flex-shrink-0 ${
                              currentChatId === session.id
                                ? "text-primary-foreground"
                                : "text-muted-foreground"
                            }`}
                          />
                          <div className="flex-1 min-w-0">
                            <p
                              className={`text-sm font-medium truncate ${
                                currentChatId === session.id
                                  ? "text-primary-foreground"
                                  : "text-foreground"
                              }`}
                            >
                              {session.title || "New Chat"}
                            </p>
                            <div
                              className={`flex items-center gap-2 mt-1 text-xs ${
                                currentChatId === session.id
                                  ? "text-primary-foreground/70"
                                  : "text-muted-foreground"
                              }`}
                            >
                              <Clock className="w-3 h-3" />
                              <span>{formatDate(session.updatedAt)}</span>
                            </div>
                          </div>
                          <button
                            onClick={(e) => onDeleteChat(session.id, e)}
                            className={`cursor-pointer ${
                              confirmDeleteChatId === session.id
                                ? "opacity-100 bg-destructive/20 text-destructive"
                                : "opacity-0 group-hover:opacity-100"
                            } p-1 rounded hover:bg-black/10 transition-all flex-shrink-0 ${
                              currentChatId === session.id && confirmDeleteChatId !== session.id
                                ? "text-primary-foreground"
                                : confirmDeleteChatId !== session.id
                                ? "text-muted-foreground"
                                : ""
                            }`}
                            aria-label={
                              confirmDeleteChatId === session.id
                                ? "Confirm delete"
                                : "Delete chat"
                            }
                            type="button"
                          >
                            {confirmDeleteChatId === session.id ? (
                              <Check className="w-4 h-4" />
                            ) : (
                              <Trash2 className="w-4 h-4" />
                            )}
                          </button>
                        </div>
                      </motion.div>
                    ))}
                  </div>
                )}
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </>
  );
}

