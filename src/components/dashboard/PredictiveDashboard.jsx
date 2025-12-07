"use client";

import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import {
  TrendingUp,
  TrendingDown,
  Calendar,
  Users,
  AlertCircle,
  BarChart3,
} from "lucide-react";
import { Line, Bar } from "react-chartjs-2";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  BarElement,
} from "chart.js";

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  BarElement
);

export default function PredictiveDashboard() {
  const [forecast, setForecast] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [forecastDays, setForecastDays] = useState(7);

  useEffect(() => {
    loadForecast();
  }, [forecastDays]);

  const loadForecast = async () => {
    setLoading(true);
    setError(null);

    try {
      const response = await fetch(
        `/api/analytics/forecast?days=${forecastDays}`
      );
      const data = await response.json();

      if (data.success) {
        setForecast(data.forecast);
      } else {
        setError(data.error || "Failed to load forecast");
      }
    } catch (err) {
      console.error("Error loading forecast:", err);
      setError("Failed to load forecast");
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading forecast...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6">
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <p className="text-red-800">{error}</p>
        </div>
      </div>
    );
  }

  if (!forecast) {
    return (
      <div className="p-6">
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-8 text-center">
          <BarChart3 className="w-16 h-16 text-blue-400 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-gray-900 mb-2">
            No Forecast Data Available
          </h3>
          <p className="text-gray-600">
            Forecasts will be available once there's enough historical ticket
            data.
          </p>
        </div>
      </div>
    );
  }

  // Prepare chart data
  const historicalData = forecast.historical || [];
  const forecastData = forecast.forecast || [];
  const forecastDates = forecast.forecastDates || [];

  // Combine historical and forecast data
  const allLabels = [...historicalData.map((d) => d.period), ...forecastDates];
  const allData = [...historicalData.map((d) => d.count), ...forecastData];

  const lineData = {
    labels: allLabels,
    datasets: [
      {
        label: "Historical",
        data: [
          ...historicalData.map((d) => d.count),
          ...Array(forecastData.length).fill(null),
        ],
        borderColor: "rgb(59, 130, 246)",
        backgroundColor: "rgba(59, 130, 246, 0.1)",
        tension: 0.4,
      },
      {
        label: "Forecast",
        data: [...Array(historicalData.length).fill(null), ...forecastData],
        borderColor: "rgb(34, 197, 94)",
        backgroundColor: "rgba(34, 197, 94, 0.1)",
        borderDash: [5, 5],
        tension: 0.4,
      },
    ],
  };

  // Calculate statistics
  const avgForecast =
    forecastData.length > 0
      ? forecastData.reduce((sum, val) => sum + val, 0) / forecastData.length
      : 0;
  const maxForecast = forecastData.length > 0 ? Math.max(...forecastData) : 0;
  const minForecast = forecastData.length > 0 ? Math.min(...forecastData) : 0;

  // Staffing suggestions (assuming 10 tickets per agent per day)
  const recommendedStaff = Math.ceil(avgForecast / 10);
  const peakStaff = Math.ceil(maxForecast / 10);

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">
            Predictive Analytics
          </h1>
          <p className="text-gray-600 mt-1">
            Ticket Volume Forecasting & Planning
          </p>
        </div>
        <div className="flex items-center gap-2">
          <select
            value={forecastDays}
            onChange={(e) => setForecastDays(parseInt(e.target.value))}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
          >
            <option value={7}>7 days</option>
            <option value={14}>14 days</option>
            <option value={30}>30 days</option>
          </select>
        </div>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white rounded-lg border border-gray-200 p-6 shadow-sm"
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Avg Daily Volume</p>
              <p className="text-3xl font-bold text-gray-900 mt-2">
                {Math.round(avgForecast)}
              </p>
              <p className="text-xs text-gray-500 mt-1">tickets/day</p>
            </div>
            <div className="p-3 bg-blue-100 rounded-full">
              <BarChart3 className="w-6 h-6 text-blue-600" />
            </div>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="bg-white rounded-lg border border-gray-200 p-6 shadow-sm"
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Peak Daily Volume</p>
              <p className="text-3xl font-bold text-gray-900 mt-2">
                {maxForecast}
              </p>
              <p className="text-xs text-gray-500 mt-1">tickets/day</p>
            </div>
            <div className="p-3 bg-orange-100 rounded-full">
              <TrendingUp className="w-6 h-6 text-orange-600" />
            </div>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="bg-white rounded-lg border border-gray-200 p-6 shadow-sm"
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Recommended Staff</p>
              <p className="text-3xl font-bold text-gray-900 mt-2">
                {recommendedStaff}
              </p>
              <p className="text-xs text-gray-500 mt-1">agents</p>
            </div>
            <div className="p-3 bg-green-100 rounded-full">
              <Users className="w-6 h-6 text-green-600" />
            </div>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="bg-white rounded-lg border border-gray-200 p-6 shadow-sm"
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Peak Staff Needed</p>
              <p className="text-3xl font-bold text-gray-900 mt-2">
                {peakStaff}
              </p>
              <p className="text-xs text-gray-500 mt-1">agents</p>
            </div>
            <div className="p-3 bg-red-100 rounded-full">
              <AlertCircle className="w-6 h-6 text-red-600" />
            </div>
          </div>
        </motion.div>
      </div>

      {/* Forecast Chart */}
      <div className="bg-white rounded-lg border border-gray-200 p-6 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-gray-900">
            Ticket Volume Forecast
          </h3>
          <div className="flex items-center gap-4 text-sm">
            <div className="flex items-center gap-2">
              <div className="w-4 h-0.5 bg-blue-500"></div>
              <span className="text-gray-600">Historical</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-0.5 bg-green-500 border-dashed border-2"></div>
              <span className="text-gray-600">Forecast</span>
            </div>
          </div>
        </div>
        <div className="h-96">
          <Line
            data={lineData}
            options={{
              responsive: true,
              maintainAspectRatio: false,
              plugins: {
                legend: {
                  display: true,
                  position: "top",
                },
                tooltip: {
                  mode: "index",
                  intersect: false,
                },
              },
              scales: {
                y: {
                  beginAtZero: true,
                  title: {
                    display: true,
                    text: "Number of Tickets",
                  },
                },
                x: {
                  title: {
                    display: true,
                    text: "Date",
                  },
                },
              },
            }}
          />
        </div>
        {forecast.confidence && (
          <p className="text-sm text-gray-500 mt-4 text-center">
            Forecast confidence: {forecast.confidence}%
          </p>
        )}
      </div>

      {/* Seasonal Patterns */}
      {forecast.patterns && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Day of Week Pattern */}
          {forecast.patterns.dayOfWeek && (
            <div className="bg-white rounded-lg border border-gray-200 p-6 shadow-sm">
              <h4 className="text-md font-semibold text-gray-900 mb-4">
                Day of Week Pattern
              </h4>
              <div className="space-y-2">
                {Object.entries(forecast.patterns.dayOfWeek)
                  .sort(([a], [b]) => parseInt(a) - parseInt(b))
                  .map(([day, avg]) => {
                    const dayNames = [
                      "Sunday",
                      "Monday",
                      "Tuesday",
                      "Wednesday",
                      "Thursday",
                      "Friday",
                      "Saturday",
                    ];
                    return (
                      <div
                        key={day}
                        className="flex items-center justify-between"
                      >
                        <span className="text-sm text-gray-600">
                          {dayNames[parseInt(day)]}
                        </span>
                        <div className="flex items-center gap-2">
                          <div className="w-24 h-2 bg-gray-200 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-blue-500"
                              style={{
                                width: `${Math.min(
                                  (avg / maxForecast) * 100,
                                  100
                                )}%`,
                              }}
                            ></div>
                          </div>
                          <span className="text-sm font-medium text-gray-900 w-8 text-right">
                            {avg.toFixed(1)}
                          </span>
                        </div>
                      </div>
                    );
                  })}
              </div>
            </div>
          )}

          {/* Hour of Day Pattern */}
          {forecast.patterns.hourOfDay && (
            <div className="bg-white rounded-lg border border-gray-200 p-6 shadow-sm">
              <h4 className="text-md font-semibold text-gray-900 mb-4">
                Hour of Day Pattern
              </h4>
              <div className="space-y-2 max-h-64 overflow-y-auto">
                {Object.entries(forecast.patterns.hourOfDay)
                  .sort(([a], [b]) => parseInt(a) - parseInt(b))
                  .map(([hour, avg]) => (
                    <div
                      key={hour}
                      className="flex items-center justify-between"
                    >
                      <span className="text-sm text-gray-600">{hour}:00</span>
                      <div className="flex items-center gap-2">
                        <div className="w-24 h-2 bg-gray-200 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-green-500"
                            style={{
                              width: `${Math.min(
                                (avg / maxForecast) * 100,
                                100
                              )}%`,
                            }}
                          ></div>
                        </div>
                        <span className="text-sm font-medium text-gray-900 w-8 text-right">
                          {avg.toFixed(1)}
                        </span>
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
