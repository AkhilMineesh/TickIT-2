/**
 * Chat Service for Supabase
 * Handles all chat-related database operations
 */

import { supabase } from "@/lib/supabaseClient";
import { getUser } from "@/lib/auth";

/**
 * Get all chat sessions for the current user
 */
export async function getUserChatSessions() {
  try {
    const user = getUser();
    if (!user?.user_id) {
      throw new Error("User not authenticated");
    }

    const { data, error } = await supabase
      .from("chat_sessions")
      .select("*")
      .eq("user_id", user.user_id)
      .is("deleted_at", null)
      .order("updated_at", { ascending: false });

    if (error) throw error;

    // Transform data - messages are loaded separately
    const sessions = (data || []).map((session) => ({
      id: session.id,
      user_id: session.user_id,
      title: session.title,
      messages: [], // Messages are loaded separately per session
      createdAt: session.created_at,
      updatedAt: session.updated_at,
    }));

    return { data: sessions, error: null };
  } catch (error) {
    console.error("Error fetching chat sessions:", error);
    return { data: [], error };
  }
}

/**
 * Create a new chat session
 */
export async function createChatSession(title = "New Chat") {
  try {
    const user = getUser();
    if (!user?.user_id) {
      throw new Error("User not authenticated");
    }

    console.log("Creating chat session for user:", user.user_id);

    const { data, error } = await supabase
      .from("chat_sessions")
      .insert({
        user_id: user.user_id,
        title: title,
      })
      .select()
      .single();

    if (error) {
      console.error("Supabase error details:", {
        message: error.message,
        details: error.details,
        hint: error.hint,
        code: error.code,
      });
      throw error;
    }

    return {
      data: {
        id: data.id,
        user_id: data.user_id,
        title: data.title,
        messages: [],
        createdAt: data.created_at,
        updatedAt: data.updated_at,
      },
      error: null,
    };
  } catch (error) {
    console.error("Error creating chat session:", error);
    return { data: null, error };
  }
}

/**
 * Get all messages for a chat session
 */
export async function getChatMessages(sessionId) {
  try {
    const user = getUser();
    if (!user?.user_id) {
      throw new Error("User not authenticated");
    }

    // Verify session belongs to user
    const { data: session, error: sessionError } = await supabase
      .from("chat_sessions")
      .select("id, user_id")
      .eq("id", sessionId)
      .eq("user_id", user.user_id)
      .is("deleted_at", null)
      .single();

    if (sessionError || !session) {
      throw new Error("Session not found or access denied");
    }

    const { data, error } = await supabase
      .from("chat_messages")
      .select("*")
      .eq("session_id", sessionId)
      .order("created_at", { ascending: true });

    if (error) throw error;

    // Transform messages to match component format
    const messages = (data || []).map((msg) => ({
      id: msg.id,
      role: msg.role,
      content: msg.content,
      kb_articles: msg.metadata?.kb_articles || null,
      kb_query: msg.metadata?.kb_query || null,
    }));

    return { data: messages, error: null };
  } catch (error) {
    console.error("Error fetching chat messages:", error);
    return { data: [], error };
  }
}

/**
 * Add a message to a chat session
 */
export async function addChatMessage(sessionId, role, content, metadata = {}) {
  try {
    const user = getUser();
    if (!user?.user_id) {
      throw new Error("User not authenticated");
    }

    // Verify session belongs to user
    const { data: session, error: sessionError } = await supabase
      .from("chat_sessions")
      .select("id, user_id")
      .eq("id", sessionId)
      .eq("user_id", user.user_id)
      .is("deleted_at", null)
      .single();

    if (sessionError || !session) {
      throw new Error("Session not found or access denied");
    }

    const { data, error } = await supabase
      .from("chat_messages")
      .insert({
        session_id: sessionId,
        role: role,
        content: content,
        metadata: metadata,
      })
      .select()
      .single();

    if (error) throw error;

    // Update session title if it's the first user message
    if (role === "user") {
      const { data: messages } = await supabase
        .from("chat_messages")
        .select("content")
        .eq("session_id", sessionId)
        .eq("role", "user")
        .order("created_at", { ascending: true })
        .limit(1)
        .single();

      if (messages) {
        const title = messages.content.length > 50
          ? messages.content.substring(0, 50) + "..."
          : messages.content;

        await supabase
          .from("chat_sessions")
          .update({ title: title || "New Chat" })
          .eq("id", sessionId);
      }
    }

    return {
      data: {
        id: data.id,
        role: data.role,
        content: data.content,
        kb_articles: data.metadata?.kb_articles || null,
        kb_query: data.metadata?.kb_query || null,
      },
      error: null,
    };
  } catch (error) {
    console.error("Error adding chat message:", error);
    return { data: null, error };
  }
}

/**
 * Update a chat session title
 */
export async function updateChatSessionTitle(sessionId, title) {
  try {
    const user = getUser();
    if (!user?.user_id) {
      throw new Error("User not authenticated");
    }

    const { data, error } = await supabase
      .from("chat_sessions")
      .update({ title: title })
      .eq("id", sessionId)
      .eq("user_id", user.user_id)
      .select()
      .single();

    if (error) throw error;

    return { data, error: null };
  } catch (error) {
    console.error("Error updating chat session title:", error);
    return { data: null, error };
  }
}

/**
 * Delete a chat session (soft delete)
 */
export async function deleteChatSession(sessionId) {
  try {
    const user = getUser();
    if (!user?.user_id) {
      throw new Error("User not authenticated");
    }

    const { error } = await supabase
      .from("chat_sessions")
      .update({ deleted_at: new Date().toISOString() })
      .eq("id", sessionId)
      .eq("user_id", user.user_id);

    if (error) throw error;

    return { data: true, error: null };
  } catch (error) {
    console.error("Error deleting chat session:", error);
    return { data: false, error };
  }
}

/**
 * Hard delete a chat session and all its messages
 */
export async function hardDeleteChatSession(sessionId) {
  try {
    const user = getUser();
    if (!user?.user_id) {
      throw new Error("User not authenticated");
    }

    // Delete messages first (cascade should handle this, but explicit is better)
    const { error: messagesError } = await supabase
      .from("chat_messages")
      .delete()
      .eq("session_id", sessionId);

    if (messagesError) throw messagesError;

    // Delete session
    const { error } = await supabase
      .from("chat_sessions")
      .delete()
      .eq("id", sessionId)
      .eq("user_id", user.user_id);

    if (error) throw error;

    return { data: true, error: null };
  } catch (error) {
    console.error("Error hard deleting chat session:", error);
    return { data: false, error };
  }
}

/**
 * Delete all chat sessions for the current user
 */
export async function deleteAllChatSessions() {
  try {
    const user = getUser();
    if (!user?.user_id) {
      throw new Error("User not authenticated");
    }

    const { error } = await supabase
      .from("chat_sessions")
      .update({ deleted_at: new Date().toISOString() })
      .eq("user_id", user.user_id)
      .is("deleted_at", null);

    if (error) throw error;

    return { data: true, error: null };
  } catch (error) {
    console.error("Error deleting all chat sessions:", error);
    return { data: false, error };
  }
}

/**
 * Delete all messages from a chat session
 */
export async function deleteChatMessages(sessionId) {
  try {
    const user = getUser();
    if (!user?.user_id) {
      throw new Error("User not authenticated");
    }

    // Verify session belongs to user
    const { data: session, error: sessionError } = await supabase
      .from("chat_sessions")
      .select("id, user_id")
      .eq("id", sessionId)
      .eq("user_id", user.user_id)
      .is("deleted_at", null)
      .single();

    if (sessionError || !session) {
      throw new Error("Session not found or access denied");
    }

    // Delete all messages for this session
    const { error } = await supabase
      .from("chat_messages")
      .delete()
      .eq("session_id", sessionId);

    if (error) throw error;

    // Reset session title
    await supabase
      .from("chat_sessions")
      .update({ title: "New Chat" })
      .eq("id", sessionId);

    return { data: true, error: null };
  } catch (error) {
    console.error("Error deleting chat messages:", error);
    return { data: false, error };
  }
}

