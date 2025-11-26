"use client";

import * as React from "react";
import { Area, AreaChart, CartesianGrid, XAxis } from "recharts";
import { useIsMobile } from "@/hooks/use-mobile";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";

// Color palette for different request types - dynamically assigns colors
const CHART_COLORS = [
  "var(--color-chart-1)",
  "var(--color-chart-2)",
  "var(--color-chart-3)",
  "var(--color-chart-4)",
  "var(--color-chart-5)",
];

// Get color for a request type (cycles through available colors)
const getColorForRequestType = (requestType, index) => {
  return CHART_COLORS[index % CHART_COLORS.length];
};

export function TicketSourceChart({ tickets = [], allRequestTypes = [] }) {
  const isMobile = useIsMobile();
  const [timeRange, setTimeRange] = React.useState("90d");

  React.useEffect(() => {
    if (isMobile) {
      setTimeRange("7d");
    }
  }, [isMobile]);

  // Get all unique request types - use values from database query OR from tickets
  // This ensures all requesttypes_label values from DB are shown, even if 0 tickets in current view
  const requestTypes = React.useMemo(() => {
    const types = new Set();
    const requestTypeCounts = {};

    // First, add all request types from the database query (allRequestTypes)
    // This ensures we show all possible request types even if they have 0 tickets
    if (allRequestTypes && allRequestTypes.length > 0) {
      allRequestTypes.forEach((type) => {
        if (type && type.trim() !== "") {
          types.add(type.trim());
        }
      });
    }

    // Then, also collect from actual tickets to catch any new types
    tickets.forEach((ticket) => {
      // Only use tickets that have a real requesttypes_label from the ticket_details table
      // Skip tickets that are normalized (like Solman tickets from solman_tickets table)
      if (ticket._is_solman === true) {
        // Skip Solman tickets - they don't have real requesttypes_label in the database
        return;
      }

      // Use requesttypes_label directly from the database (required field in schema)
      let requestType = ticket.requesttypes_label;

      // Only add if requesttypes_label exists and is not empty
      if (requestType && requestType.trim() !== "") {
        // Use the exact value from requesttypes_label field in database
        // This ensures any new request types added to the database will automatically appear
        const trimmedType = requestType.trim();
        types.add(trimmedType);
        requestTypeCounts[trimmedType] =
          (requestTypeCounts[trimmedType] || 0) + 1;
      }
    });

    const sortedTypes = Array.from(types).sort();

    // Debug logging - always log to help diagnose
    console.log("TicketSourceChart - Request Types Found:", {
      requestTypes: sortedTypes,
      counts: requestTypeCounts,
      totalTickets: tickets.length,
      nonSolmanTickets: tickets.filter((t) => !t._is_solman).length,
      allRequestTypesFromDB: allRequestTypes,
      sampleTickets: tickets
        .filter((t) => !t._is_solman && t.requesttypes_label)
        .slice(0, 5)
        .map((t) => ({
          id: t.id,
          requesttypes_label: t.requesttypes_label,
          created_at: t.created_at,
        })),
    });

    return sortedTypes;
  }, [tickets, allRequestTypes]);

  // Process tickets to create chart data by requesttypes_label
  const chartData = React.useMemo(() => {
    const now = new Date();
    const bucketMap = new Map();

    // Helper to get bucket key
    const getBucketKey = (date) => {
      const d = new Date(date);
      if (timeRange === "7d") {
        d.setHours(0, 0, 0, 0);
        return d.toISOString();
      } else if (timeRange === "30d") {
        d.setHours(0, 0, 0, 0);
        return d.toISOString();
      } else if (timeRange === "90d") {
        d.setHours(0, 0, 0, 0);
        return d.toISOString();
      }
      return d.toISOString();
    };

    // Helper to format label
    const formatLabel = (date) => {
      const d = new Date(date);
      if (timeRange === "7d" || timeRange === "30d" || timeRange === "90d") {
        return d.toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
        });
      }
      return d.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
      });
    };

    // Create buckets
    let daysToSubtract = 90;
    if (timeRange === "30d") daysToSubtract = 30;
    else if (timeRange === "7d") daysToSubtract = 7;

    // Initialize buckets with all request types
    for (let i = daysToSubtract - 1; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(now.getDate() - i);
      d.setHours(0, 0, 0, 0);
      const key = getBucketKey(d);
      const label = formatLabel(d);
      const bucket = { date: label };
      requestTypes.forEach((type) => {
        bucket[type] = 0;
      });
      bucketMap.set(key, bucket);
    }

    // Count tickets by requesttypes_label
    tickets.forEach((ticket) => {
      if (!ticket.created_at) return;

      const ticketDate = new Date(ticket.created_at);
      if (isNaN(ticketDate.getTime())) return; // Invalid date

      const key = getBucketKey(ticketDate);
      if (bucketMap.has(key)) {
        // Skip Solman tickets - they don't have real requesttypes_label from database
        if (ticket._is_solman === true) {
          return;
        }

        // Get request type from requesttypes_label field (required in schema)
        // Use EXACT value from database - no transformation
        let requestType = ticket.requesttypes_label;

        // Only process if requesttypes_label exists and is not empty
        if (!requestType || requestType.trim() === "") {
          return; // Skip tickets without valid requesttypes_label
        }

        // Use exact requesttypes_label value from database (e.g., "GLPI Website", "Chat")
        requestType = requestType.trim();

        // Increment count for this request type
        // This will work for any requesttypes_label value in the database
        if (bucketMap.get(key).hasOwnProperty(requestType)) {
          bucketMap.get(key)[requestType]++;
        } else {
          // Log if we encounter a request type that wasn't in the initial set
          console.warn(
            "TicketSourceChart - Unknown request type found:",
            requestType,
            ticket
          );
        }
      }
    });

    // Convert to array format
    const result = Array.from(bucketMap.values());

    // Debug logging - always log to help diagnose
    const totals = {};
    requestTypes.forEach((type) => {
      totals[type] = result.reduce((sum, item) => sum + (item[type] || 0), 0);
    });
    console.log("TicketSourceChart - Chart Data Summary:", {
      totalTickets: tickets.length,
      requestTypes: requestTypes,
      totals,
      timeRange,
      dataPoints: result.length,
      sampleData: result.slice(0, 3), // Show first 3 data points
    });

    return result;
  }, [tickets, timeRange, requestTypes]);

  // Create dynamic chart config based on request types
  // Automatically assigns colors to any request types found in the database
  const chartConfig = React.useMemo(() => {
    const config = {};
    requestTypes.forEach((type, index) => {
      config[type] = {
        label: type,
        color: getColorForRequestType(type, index),
      };
    });
    return config;
  }, [requestTypes]);

  // Generate gradient definitions dynamically for all request types
  const gradientDefs = React.useMemo(() => {
    return requestTypes.map((type, index) => {
      const color = getColorForRequestType(type, index);
      const id = `fill${type.replace(/\s+/g, "").replace(/[^a-zA-Z0-9]/g, "")}`;
      return (
        <linearGradient key={id} id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="5%" stopColor={color} stopOpacity={1.0} />
          <stop offset="95%" stopColor={color} stopOpacity={0.1} />
        </linearGradient>
      );
    });
  }, [requestTypes]);

  // Generate Area components dynamically for all request types
  const areaComponents = React.useMemo(() => {
    return requestTypes.map((type, index) => {
      const color = getColorForRequestType(type, index);
      const fillId = `fill${type
        .replace(/\s+/g, "")
        .replace(/[^a-zA-Z0-9]/g, "")}`;
      return (
        <Area
          key={type}
          dataKey={type}
          type="natural"
          fill={`url(#${fillId})`}
          stroke={color}
          stackId="a"
        />
      );
    });
  }, [requestTypes]);

  return (
    <Card className="@container/card w-full">
      <CardHeader>
        <CardTitle>Tickets by Request Type</CardTitle>
        <CardDescription>
          <span className="hidden @[540px]/card:block">
            Tickets by request type for the last{" "}
            {timeRange === "7d"
              ? "7 days"
              : timeRange === "30d"
              ? "30 days"
              : "3 months"}
          </span>
          <span className="@[540px]/card:hidden">
            Last{" "}
            {timeRange === "7d"
              ? "7 days"
              : timeRange === "30d"
              ? "30 days"
              : "3 months"}
          </span>
        </CardDescription>
        <CardAction>
          <ToggleGroup
            type="single"
            value={timeRange}
            onValueChange={setTimeRange}
            variant="outline"
            className="hidden *:data-[slot=toggle-group-item]:!px-4 @[767px]/card:flex"
          >
            <ToggleGroupItem value="90d">Last 3 months</ToggleGroupItem>
            <ToggleGroupItem value="30d">Last 30 days</ToggleGroupItem>
            <ToggleGroupItem value="7d">Last 7 days</ToggleGroupItem>
          </ToggleGroup>
          <Select value={timeRange} onValueChange={setTimeRange}>
            <SelectTrigger
              className="flex w-40 **:data-[slot=select-value]:block **:data-[slot=select-value]:truncate @[767px]/card:hidden"
              size="sm"
              aria-label="Select a value"
            >
              <SelectValue placeholder="Last 3 months" />
            </SelectTrigger>
            <SelectContent className="rounded-xl">
              <SelectItem value="90d" className="rounded-lg">
                Last 3 months
              </SelectItem>
              <SelectItem value="30d" className="rounded-lg">
                Last 30 days
              </SelectItem>
              <SelectItem value="7d" className="rounded-lg">
                Last 7 days
              </SelectItem>
            </SelectContent>
          </Select>
        </CardAction>
      </CardHeader>
      <CardContent className="px-2 pt-4 sm:px-6 sm:pt-6 w-full">
        <div className="w-full" style={{ maxWidth: "100%", overflowX: "auto" }}>
          <ChartContainer
            config={chartConfig}
            className="aspect-auto h-[250px]"
            style={{ minWidth: "100%", width: "100%" }}
          >
            <AreaChart data={chartData} width={undefined} height={250}>
              <defs>{gradientDefs}</defs>
              <CartesianGrid vertical={false} />
              <XAxis
                dataKey="date"
                tickLine={false}
                axisLine={false}
                tickMargin={8}
                minTickGap={32}
              />
              <ChartTooltip
                cursor={false}
                content={<ChartTooltipContent indicator="dot" />}
              />
              {areaComponents}
            </AreaChart>
          </ChartContainer>
        </div>
      </CardContent>
    </Card>
  );
}
