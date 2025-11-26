"use client"

import * as React from "react"
import * as RechartsPrimitives from "recharts"

const THEMES = { light: "", dark: ".dark" }

const ChartContext = React.createContext({
  config: {},
})

function useChart() {
  const context = React.useContext(ChartContext)

  if (!context) {
    throw new Error("useChart must be used within a <ChartContainer />")
  }

  return context
}

const ChartContainer = React.forwardRef(
  ({ id, className, children, config, ...props }, ref) => {
    const uniqueId = React.useId()
    const chartId = `chart-${id || uniqueId.replace(/:/g, "")}`

    return (
      <ChartContext.Provider value={{ config, chartId }}>
        <div
          data-chart={chartId}
          ref={ref}
          className={className}
          {...props}
        >
          <RechartsPrimitives.ResponsiveContainer>
            {children}
          </RechartsPrimitives.ResponsiveContainer>
        </div>
      </ChartContext.Provider>
    )
  }
)
ChartContainer.displayName = "ChartContainer"

const ChartTooltip = RechartsPrimitives.Tooltip

const ChartTooltipContent = React.forwardRef(
  ({ active, payload, className, indicator = "dot", ...props }, ref) => {
    const { config } = useChart()

    if (!active || !payload?.length) {
      return null
    }

    // Filter out Recharts-specific props that shouldn't be on DOM elements
    // Only keep standard HTML div props
    const {
      allowEscapeViewBox,
      animationBegin,
      animationDuration,
      animationEasing,
      axisId,
      coordinate,
      cursor,
      formatter,
      label,
      labelFormatter,
      offset,
      position,
      separator,
      trigger,
      viewBox,
      wrapperStyle,
      // Remove any other potential Recharts props
      ...rest
    } = props

    // Only spread safe DOM props (id, style, data-*, aria-*, etc.)
    const safeProps = Object.keys(rest).reduce((acc, key) => {
      // Allow standard HTML attributes
      if (
        key.startsWith('data-') ||
        key.startsWith('aria-') ||
        key === 'id' ||
        key === 'role' ||
        key === 'tabIndex'
      ) {
        acc[key] = rest[key]
      }
      return acc
    }, {})

    return (
      <div
        ref={ref}
        className={`rounded-lg border bg-white p-2 shadow-md ${className || ""}`}
        {...safeProps}
      >
        <div className="grid gap-1.5">
          {payload.map((item, index) => {
            const key = `${item.dataKey}-${index}`
            const itemConfig = config[item.dataKey] || {}
            const indicatorColor = item.payload.fill || item.color

            return (
              <div
                key={key}
                className="flex items-center gap-2 [&>svg]:h-2.5 [&>svg]:w-2.5 [&>svg]:text-muted-foreground"
              >
                {indicator === "dot" && (
                  <div
                    className="h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: indicatorColor }}
                  />
                )}
                {indicator === "line" && (
                  <div
                    className="h-0.5 w-4 shrink-0"
                    style={{ backgroundColor: indicatorColor }}
                  />
                )}
                <div
                  className="flex w-full items-center justify-between gap-2"
                  style={{ color: item.color }}
                >
                  <div className="flex items-center gap-2">
                    {itemConfig.icon && (
                      <div className="flex h-4 w-4 items-center justify-center">
                        {itemConfig.icon}
                      </div>
                    )}
                    <span className="text-gray-500">
                      {itemConfig.label || item.name}
                    </span>
                  </div>
                  {item.value && (
                    <span className="font-mono font-medium tabular-nums text-gray-900">
                      {item.value.toLocaleString()}
                    </span>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      </div>
    )
  }
)
ChartTooltipContent.displayName = "ChartTooltipContent"

const ChartLegend = RechartsPrimitives.Legend

const ChartLegendContent = React.forwardRef(
  ({ className, payload, ...props }, ref) => {
    const { config } = useChart()

    if (!payload?.length) {
      return null
    }

    // Filter out Recharts-specific props
    const {
      iconSize,
      layout,
      align,
      verticalAlign,
      wrapperStyle,
      ...domProps
    } = props

    return (
      <div
        ref={ref}
        className={`flex items-center justify-center gap-4 ${className || ""}`}
        {...domProps}
      >
        {payload.map((item) => {
          const key = `${item.dataKey}-${item.value}`
          const itemConfig = config[item.dataKey] || {}

          return (
            <div
              key={key}
              className="flex items-center gap-1.5 [&>svg]:h-3 [&>svg]:w-3 [&>svg]:text-muted-foreground"
            >
              {itemConfig.icon ? (
                <div className="flex h-3 w-3 items-center justify-center">
                  {itemConfig.icon}
                </div>
              ) : (
                <div
                  className="h-2 w-2 shrink-0 rounded-full"
                  style={{ backgroundColor: item.color }}
                />
              )}
              <span
                className="text-gray-500"
                style={{ color: item.color }}
              >
                {itemConfig.label || item.value}
              </span>
            </div>
          )
        })}
      </div>
    )
  }
)
ChartLegendContent.displayName = "ChartLegendContent"

export {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  ChartLegend,
  ChartLegendContent,
  useChart,
}

