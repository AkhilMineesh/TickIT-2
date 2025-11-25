"use client";

import * as React from "react";
import * as RechartsPrimitive from "recharts";

import { cn } from "@/lib/utils";

// Format: { THEME_NAME: CSS_SELECTOR }
const THEMES = { light: "", dark: ".dark" };

const ChartContainer = React.forwardRef(
  ({ id, className, children, config, ...props }, ref) => {
    const uniqueId = React.useId();
    const chartId = `chart-${id || uniqueId.replace(/:/g, "")}`;

    return (
      <div
        data-chart={chartId}
        ref={ref}
        className={cn(
          "flex aspect-video justify-center text-xs [&_.recharts-cartesian-axis-tick_text]:fill-muted-foreground [&_.recharts-cartesian-grid_line[stroke='#ccc']]:stroke-border/50 [&_.recharts-curve.recharts-tooltip-cursor]:stroke-border [&_.recharts-dot[stroke='#fff']]:stroke-transparent [&_.recharts-layer]:outline-none [&_.recharts-polar-grid_[stroke='#ccc']]:stroke-border [&_.recharts-radial-bar-background-sector]:fill-muted [&_.recharts-rectangle.recharts-tooltip-cursor]:fill-muted [&_.recharts-reference-line-line]:stroke-border [&_.recharts-sector[stroke='#fff']]:stroke-transparent [&_.recharts-sector]:outline-none [&_.recharts-surface]:outline-none",
          className
        )}
        {...props}
      >
        <ChartStyle id={chartId} config={config} />
        <RechartsPrimitive.ResponsiveContainer>
          {children}
        </RechartsPrimitive.ResponsiveContainer>
      </div>
    );
  }
);
ChartContainer.displayName = "Chart";

const ChartStyle = ({ id, config }) => {
  const colorConfig = Object.entries(config ?? {}).filter(
    ([_, config]) => config.theme || config.light || config.dark
  );

  if (!colorConfig.length) {
    return null;
  }

  return (
    <style
      dangerouslySetInnerHTML={{
        __html: Object.entries(THEMES)
          .map(
            ([theme, prefix]) => `
${prefix} [data-chart=${id}] {
${colorConfig
  .map(([key, itemConfig]) => {
    const color =
      itemConfig.theme?.[theme] || itemConfig[theme] || itemConfig.light;
    return color ? `  --color-${key}: ${color};` : null;
  })
  .join("\n")}
}
`
          )
          .join("\n"),
      }}
    />
  );
};

const ChartTooltip = RechartsPrimitive.Tooltip;

const ChartTooltipContent = React.forwardRef(
  (
    {
      active,
      payload,
      className,
      indicator = "dot",
      label,
      labelFormatter,
      labelClassName,
      formatter,
      color,
      nameKey,
      ...props
    },
    ref
  ) => {
    // Filter out recharts-specific props that shouldn't be passed to DOM elements
    const {
      allowEscapeViewBox,
      animationBegin,
      animationDuration,
      animationEasing,
      axisId,
      coordinate,
      cursor,
      offset,
      position,
      viewBox,
      ...domProps
    } = props;

    const tooltipLabel = React.useMemo(() => {
      if (label === undefined) return null;
      if (labelFormatter) {
        return (
          <div className={cn("font-medium", labelClassName)}>
            {labelFormatter(label, payload)}
          </div>
        );
      }
      return <div className={cn("font-medium", labelClassName)}>{label}</div>;
    }, [label, labelFormatter, labelClassName, payload]);

    if (!active || !payload?.length) return null;

    const nestLabel = payload.length === 1 && indicator === "line";

    return (
      <div
        ref={ref}
        className={cn(
          "grid min-w-[8rem] items-start gap-1.5 rounded-lg border border-border/50 bg-background px-2.5 py-1.5 text-xs shadow-xl",
          className
        )}
        {...domProps}
      >
        {!nestLabel ? tooltipLabel : null}
        <div
          className={cn(
            "grid gap-1.5",
            nestLabel && "grid-cols-[1fr_auto] items-center"
          )}
        >
          {payload.map((item, index) => {
            const key = `${item.dataKey || item.name || "value"}-${index}`;
            const itemConfig =
              item.payload?.payload?.[item.dataKey || ""] || {};
            const indicatorColor = color || item.payload.fill || item.color;

            return (
              <div
                key={key}
                className={cn(
                  "flex items-center gap-2 [&>svg]:h-3 [&>svg]:w-3 [&>svg]:text-muted-foreground",
                  nestLabel && "grid-cols-[1fr_auto] items-center"
                )}
                style={{
                  "--color": indicatorColor,
                }}
              >
                {indicator === "dot" && (
                  <div
                    className="h-2 w-2 shrink-0 rounded-full"
                    style={{
                      backgroundColor: "var(--color)",
                    }}
                  />
                )}
                {indicator === "line" && (
                  <div
                    className="h-0.5 w-4 shrink-0"
                    style={{
                      backgroundColor: "var(--color)",
                    }}
                  />
                )}
                {indicator === "dashed" && (
                  <div
                    className="h-0.5 w-4 shrink-0 border-t-2 border-dashed"
                    style={{
                      borderColor: "var(--color)",
                    }}
                  />
                )}
                <div
                  className={cn(
                    "flex flex-1 items-center justify-between gap-4",
                    nestLabel ? "gap-2" : "gap-4"
                  )}
                >
                  <div className="flex items-center gap-2">
                    {formatter &&
                    item?.value !== undefined &&
                    item.value !== null
                      ? formatter(
                          item.value,
                          item.name,
                          item,
                          index,
                          item.payload
                        )
                      : item.name && (
                          <span className="text-muted-foreground">
                            {item.name}
                          </span>
                        )}
                  </div>
                  {item.value !== undefined && item.value !== null && (
                    <span className="font-mono font-medium tabular-nums text-foreground">
                      {typeof item.value === "number"
                        ? item.value.toLocaleString()
                        : item.value}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }
);
ChartTooltipContent.displayName = "ChartTooltipContent";

const ChartLegend = RechartsPrimitive.Legend;

const ChartLegendContent = React.forwardRef(
  (
    {
      className,
      hideIcon = false,
      payload,
      verticalAlign = "bottom",
      nameKey,
      ...props
    },
    ref
  ) => {
    // Filter out recharts-specific props that shouldn't be passed to DOM elements
    const {
      align,
      chartType,
      formatter,
      iconType,
      layout,
      wrapperStyle,
      ...domProps
    } = props;

    if (!payload?.length) return null;

    return (
      <div
        ref={ref}
        className={cn(
          "flex items-center justify-center gap-4",
          verticalAlign === "top" ? "pb-3" : "pt-3",
          className
        )}
        {...domProps}
      >
        {payload.map((item) => {
          const key = `${item.dataKey || item.value}`;
          return (
            <div
              key={item.value ?? item.dataKey}
              className={cn(
                "flex items-center gap-1.5 [&>svg]:h-3 [&>svg]:w-3 [&>svg]:text-muted-foreground"
              )}
            >
              {!hideIcon && (
                <div
                  className="h-2 w-2 shrink-0 rounded-full"
                  style={{
                    backgroundColor: item.color,
                  }}
                />
              )}
              <span className="text-muted-foreground">
                {item.value ?? item.dataKey}
              </span>
            </div>
          );
        })}
      </div>
    );
  }
);
ChartLegendContent.displayName = "ChartLegendContent";

export {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  ChartLegend,
  ChartLegendContent,
};
