import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

// Server-side Supabase client
const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
);

const SOLMAN_TABLE = "solman_tickets";

// GET /api/solman/tickets - List all tickets with optional filters
export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const status = searchParams.get("status");
    const incidentType = searchParams.get("incident_type");
    const priority = searchParams.get("priority");
    const assignedTo = searchParams.get("assigned_to");
    const limit = parseInt(searchParams.get("limit") || "100");
    const offset = parseInt(searchParams.get("offset") || "0");

    let query = supabase
      .from(SOLMAN_TABLE)
      .select("*")
      .order("created_at", { ascending: false })
      .range(offset, offset + limit - 1);

    // Apply filters
    if (status) {
      query = query.eq("status", status);
    }
    if (incidentType) {
      query = query.eq("incident_type", incidentType);
    }
    if (priority) {
      query = query.eq("priority", priority);
    }
    if (assignedTo) {
      query = query.eq("assigned_to", assignedTo);
    }

    const { data, error, count } = await query;

    if (error) {
      console.error("Error fetching Solman tickets:", error);
      return NextResponse.json(
        { error: "Failed to fetch tickets", details: error.message },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      tickets: data || [],
      count: data?.length || 0,
      filters: { status, incidentType, priority, assignedTo },
    });
  } catch (error) {
    console.error("Solman tickets GET error:", error);
    return NextResponse.json(
      { error: "Internal server error", details: error.message },
      { status: 500 }
    );
  }
}

// POST /api/solman/tickets - Create a new ticket
export async function POST(request) {
  try {
    const body = await request.json();
    const {
      title,
      description,
      incident_type,
      priority = "Medium",
      status = "Processing", // Default to "Processing" since tickets are auto-assigned immediately
      requester_email,
      requester_name,
      assigned_to,
      category,
      system_id,
      component,
    } = body;

    // Validate required fields
    if (!title || !description || !incident_type) {
      return NextResponse.json(
        {
          error:
            "Missing required fields: title, description, and incident_type are required",
        },
        { status: 400 }
      );
    }

    // Build ticket record
    // Generate timestamps dynamically using current server time
    const currentTimestamp = new Date().toISOString();
    const ticketData = {
      title: title.trim(),
      description: description.trim(),
      incident_type,
      priority,
      status,
      requester_email: requester_email?.trim() || null,
      requester_name: requester_name?.trim() || null,
      assigned_to: assigned_to?.trim() || null,
      category: category?.trim() || null,
      system_id: system_id?.trim() || null,
      component: component?.trim() || null,
      created_at: currentTimestamp,
      updated_at: currentTimestamp,
    };

    const { data, error } = await supabase
      .from(SOLMAN_TABLE)
      .insert(ticketData)
      .select()
      .single();

    if (error) {
      console.error("Error creating Solman ticket:", error);
      return NextResponse.json(
        { error: "Failed to create ticket", details: error.message },
        { status: 500 }
      );
    }

    return NextResponse.json(
      {
        success: true,
        ticket: data,
        message: "Ticket created successfully",
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Solman tickets POST error:", error);
    return NextResponse.json(
      { error: "Internal server error", details: error.message },
      { status: 500 }
    );
  }
}
