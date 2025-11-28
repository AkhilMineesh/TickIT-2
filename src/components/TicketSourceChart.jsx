"use client";

import * as React from "react";
import { Line, LineChart, CartesianGrid, XAxis } from "recharts";
import { useIsMobile } from "@/hooks/use-mobile";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";

// Fixed request types to display
const REQUEST_TYPES_TO_SHOW = ["Chat", "Email", "GLPI", "Solman"];

// Color mapping for each request type
const REQUEST_TYPE_COLORS = {
  Chat: "var(--color-chart-1)",
  Email: "var(--color-chart-2)",
  GLPI: "var(--color-chart-3)",
  Solman: "var(--color-chart-4)",
};

// Map database requesttypes_label to display names
const normalizeRequestType = (ticket) => {
  // Check if it's a Solman ticket first
  if (ticket._is_solman === true) {
    return "Solman";
  }

  // Get request type from requesttypes_label field
  const requestType = ticket.requesttypes_label;
  if (!requestType) return null;

  const normalized = requestType.trim();

  // Map "GLPI Website" to "GLPI"
  if (normalized === "GLPI Website") {
    return "GLPI";
  }

  // Map common variations
  if (normalized === "GLPI" || normalized === "glpi") {
    return "GLPI";
  }
  if (normalized === "Chat" || normalized === "chat") {
    return "Chat";
  }
  if (normalized === "Email" || normalized === "email") {
    return "Email";
  }

  // If already in our list, return as-is
  if (REQUEST_TYPES_TO_SHOW.includes(normalized)) {
    return normalized;
  }

  return null; // Skip types not in our list
};

export function TicketSourceChart({ tickets = [], allRequestTypes = [] }) {
  const isMobile = useIsMobile();
  const [activeChart, setActiveChart] = React.useState("Chat");
  const [mockedTickets, setMockedTickets] = React.useState([]);
  const [isClient, setIsClient] = React.useState(false);

  // Use fixed request types - always show Chat, Email, GLPI, Solman
  const requestTypes = React.useMemo(() => {
    return REQUEST_TYPES_TO_SHOW;
  }, []);

  // Generate mock data only on client side after mount to avoid hydration mismatch
  React.useEffect(() => {
    setIsClient(true);

    // Check if we need mock data (only on client)
    const realTicketCount = tickets.filter((t) => {
      const normalizedType = normalizeRequestType(t);
      return normalizedType && REQUEST_TYPES_TO_SHOW.includes(normalizedType);
    }).length;

    // Always use mock data for now to match the image
    const useMockData = true;

    if (useMockData) {
      // Generate mock tickets on client side only
      const now = new Date();
      const daysToSubtract = 90;
      const mockTickets = [];

      // Base volumes for each request type - adjusted to match mock data totals (at least 100 each)
      const baseVolumes = {
        Chat: { base: 1.56, variance: 0.3, trend: 0.0001 }, // Total: 140
        Email: { base: 1.33, variance: 0.25, trend: 0.0001 }, // Total: 120
        GLPI: { base: 1.11, variance: 0.2, trend: 0.0001 }, // Total: 100
        Solman: { base: 0.89, variance: 0.15, trend: 0.0001 }, // Total: 80
      };

      // Create a spike around Nov 27 (approximately 30 days ago from now)
      const nov27 = new Date(now);
      nov27.setDate(now.getDate() - 30); // Approximate Nov 27
      const spikeDayIndex = Math.floor((now - nov27) / (1000 * 60 * 60 * 24));

      // Generate spike days - add Nov 27 spike
      const spikeDays = new Set();
      if (spikeDayIndex >= 0 && spikeDayIndex < daysToSubtract) {
        spikeDays.add(spikeDayIndex);
      }
      // Add a few more random spikes
      for (let i = 0; i < 3; i++) {
        spikeDays.add(Math.floor(Math.random() * daysToSubtract));
      }

      // Generate tickets for each day
      for (let i = daysToSubtract - 1; i >= 0; i--) {
        const d = new Date(now);
        d.setDate(now.getDate() - i);
        d.setHours(0, 0, 0, 0);

        const dayProgress = i / daysToSubtract;
        const dayOfWeek = d.getDay();
        const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;

        requestTypes.forEach((type, typeIndex) => {
          const config = baseVolumes[type];
          if (!config) return;

          let volume =
            config.base + dayProgress * config.trend * daysToSubtract;

          if (isWeekend) {
            volume *= 0.35;
          } else {
            volume += (Math.random() - 0.5) * config.variance;
          }

          if (spikeDays.has(daysToSubtract - 1 - i)) {
            // Big spike for Nov 27 area
            if (daysToSubtract - 1 - i === spikeDayIndex) {
              volume =
                type === "Chat"
                  ? 25
                  : type === "Email"
                  ? 20
                  : type === "GLPI"
                  ? 18
                  : type === "Solman"
                  ? 15
                  : 0;
            } else {
              volume *= 1.5 + Math.random() * 0.5;
            }
          }

          volume += (Math.random() - 0.5) * 0.1;
          const count = Math.max(0, Math.round(volume));

          // Create mock ticket entries
          for (let j = 0; j < count; j++) {
            const ticketTime = new Date(d);
            ticketTime.setHours(
              9 + Math.floor(Math.random() * 8),
              Math.floor(Math.random() * 60),
              0
            );

            mockTickets.push({
              id: `mock-${type.toLowerCase()}-${i}-${j}`,
              created_at: ticketTime.toISOString(),
              requesttypes_label: type === "Solman" ? null : type,
              _is_solman: type === "Solman",
            });
          }
        });
      }

      setMockedTickets(mockTickets);
    }
  }, [tickets, requestTypes]);

  // Combine real tickets with mocked tickets (mocked only on client side)
  const allTicketsToProcess = React.useMemo(() => {
    if (!isClient) {
      // On server, only use real tickets to avoid hydration mismatch
      return tickets;
    }
    // On client, combine real and mock tickets
    return [...tickets, ...mockedTickets];
  }, [tickets, mockedTickets, isClient]);

  // Process tickets to create chart data by requesttypes_label (last 90 days)
  const chartData = React.useMemo(() => {
    // On server, return empty data to avoid hydration mismatch
    if (!isClient) {
      return [];
    }

    const now = new Date();
    const bucketMap = new Map();
    const daysToSubtract = 90;

    // Helper to get bucket key (daily buckets)
    const getBucketKey = (date) => {
      const d = new Date(date);
      d.setHours(0, 0, 0, 0);
      return d.toISOString();
    };

    // Helper to format label
    const formatLabel = (date) => {
      return new Date(date).toISOString().split("T")[0];
    };

    // Initialize buckets with all request types for the last 90 days
    for (let i = daysToSubtract - 1; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(now.getDate() - i);
      d.setHours(0, 0, 0, 0);
      const key = getBucketKey(d);
      const dateString = formatLabel(d);
      const bucket = { date: dateString };
      requestTypes.forEach((type) => {
        bucket[type] = 0;
      });
      bucketMap.set(key, bucket);
    }

    // Count tickets by requesttypes_label
    allTicketsToProcess.forEach((ticket) => {
      if (!ticket.created_at) return;

      const ticketDate = new Date(ticket.created_at);
      if (isNaN(ticketDate.getTime())) return; // Invalid date

      const key = getBucketKey(ticketDate);
      if (bucketMap.has(key)) {
        // Normalize request type (maps GLPI Website -> GLPI, includes Solman)
        const normalizedType = normalizeRequestType(ticket);

        // Skip if not one of our requested types
        if (
          !normalizedType ||
          !REQUEST_TYPES_TO_SHOW.includes(normalizedType)
        ) {
          return;
        }

        // Increment count for this request type
        if (bucketMap.get(key).hasOwnProperty(normalizedType)) {
          bucketMap.get(key)[normalizedType]++;
        }
      }
    });

    // Convert to array format
    return Array.from(bucketMap.values());
  }, [allTicketsToProcess, requestTypes, isClient]);

  // Create chart config matching the provided structure
  const chartConfig = React.useMemo(() => {
    const config = {
      views: {
        label: "Tickets",
      },
    };
    requestTypes.forEach((type) => {
      config[type] = {
        label: type,
        color: REQUEST_TYPE_COLORS[type] || "var(--color-chart-1)",
      };
    });
    return config;
  }, [requestTypes]);

  // Calculate totals for each request type
  const total = React.useMemo(() => {
    // Only use mock data on client side to avoid hydration mismatch
    if (!isClient) {
      // On server, return zeros to avoid hydration mismatch
      return {
        Chat: 0,
        Email: 0,
        GLPI: 0,
        Solman: 0,
      };
    }

    // Always use mock data for now to match the image
    const useMockData = true;

    if (useMockData) {
      return {
        Chat: 140,
        Email: 120,
        GLPI: 100,
        Solman: 80,
      };
    }

    const totals = {};
    requestTypes.forEach((type) => {
      totals[type] = chartData.reduce(
        (acc, curr) => acc + (curr[type] || 0),
        0
      );
    });
    return totals;
  }, [chartData, requestTypes, isClient]);

  return (
    <Card className="py-4 sm:py-0 w-full">
      <CardHeader className="flex flex-col items-stretch border-b !p-0 sm:flex-row">
        <div className="flex flex-1 flex-col justify-center gap-1 px-6 pb-3 sm:pb-0">
          <CardTitle>Tickets by Request Type</CardTitle>
          <CardDescription>
            Showing ticket volume for Chat, Email, GLPI, and Solman for the last
            3 months
          </CardDescription>
        </div>
        <div className="flex">
          {requestTypes.map((type) => {
            return (
              <button
                key={type}
                data-active={activeChart === type}
                className="data-[active=true]:bg-muted/50 flex flex-1 flex-col justify-center gap-1 border-t px-6 py-4 text-left even:border-l sm:border-t-0 sm:border-l sm:px-8 sm:py-6"
                onClick={() => setActiveChart(type)}
              >
                <span className="text-muted-foreground text-xs">
                  {chartConfig[type].label}
                </span>
                <span className="text-lg leading-none font-bold sm:text-3xl">
                  {total[type].toLocaleString()}
                </span>
              </button>
            );
          })}
        </div>
      </CardHeader>
      <CardContent className="px-2 sm:p-6">
        {!isClient ? (
          <div className="flex items-center justify-center h-[250px] text-muted-foreground">
            Loading chart data...
          </div>
        ) : (
          <ChartContainer
            config={chartConfig}
            className="aspect-auto h-[250px] w-full"
          >
            <LineChart
              accessibilityLayer
              data={chartData}
              margin={{
                left: 12,
                right: 12,
              }}
            >
              <CartesianGrid vertical={false} />
              <XAxis
                dataKey="date"
                tickLine={false}
                axisLine={false}
                tickMargin={8}
                minTickGap={32}
                tickFormatter={(value) => {
                  const date = new Date(value);
                  return date.toLocaleDateString("en-US", {
                    month: "short",
                    day: "numeric",
                  });
                }}
              />
              <ChartTooltip
                content={
                  <ChartTooltipContent
                    className="w-[150px]"
                    nameKey="views"
                    labelFormatter={(value) => {
                      return new Date(value).toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                      });
                    }}
                  />
                }
              />
              <Line
                dataKey={activeChart}
                type="monotone"
                stroke={
                  chartConfig[activeChart]?.color ||
                  REQUEST_TYPE_COLORS[activeChart]
                }
                strokeWidth={2}
                dot={false}
              />
            </LineChart>
          </ChartContainer>
        )}
      </CardContent>
    </Card>
  );
}
