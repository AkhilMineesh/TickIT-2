import "dotenv/config";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

class PredictiveAnalyticsService {
  constructor() {
    this.ticketTable = "ticket_details";
    this.solmanTable = "solman_tickets";
  }

  /**
   * Get historical ticket volume data for forecasting
   * @param {Date} startDate - Start date for historical data
   * @param {Date} endDate - End date for historical data
   * @param {string} granularity - 'hour', 'day', 'week', 'month'
   * @returns {Promise<Array>} Historical ticket counts grouped by time period
   */
  async getHistoricalVolume(startDate, endDate, granularity = "day") {
    try {
      // Get GLPI tickets
      const { data: glpiTickets, error: glpiError } = await supabase
        .from(this.ticketTable)
        .select("created_at")
        .gte("created_at", startDate.toISOString())
        .lte("created_at", endDate.toISOString());

      if (glpiError) throw glpiError;

      // Get SAP tickets
      const { data: sapTickets, error: sapError } = await supabase
        .from(this.solmanTable)
        .select("created_at")
        .gte("created_at", startDate.toISOString())
        .lte("created_at", endDate.toISOString());

      if (sapError) throw sapError;

      // Combine and group by time period
      const allTickets = [
        ...(glpiTickets || []).map((t) => ({ ...t, source: "glpi" })),
        ...(sapTickets || []).map((t) => ({ ...t, source: "sap" })),
      ];

      // Group by time period
      const grouped = this.groupByTimePeriod(allTickets, granularity);

      return grouped;
    } catch (error) {
      console.error("Error getting historical volume:", error);
      throw error;
    }
  }

  /**
   * Group tickets by time period
   * @param {Array} tickets - Array of tickets with created_at
   * @param {string} granularity - 'hour', 'day', 'week', 'month'
   * @returns {Array} Grouped data with period and count
   */
  groupByTimePeriod(tickets, granularity) {
    const groups = {};

    tickets.forEach((ticket) => {
      const date = new Date(ticket.created_at);
      let key;

      switch (granularity) {
        case "hour":
          key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(
            2,
            "0"
          )}-${String(date.getDate()).padStart(2, "0")} ${String(
            date.getHours()
          ).padStart(2, "0")}:00`;
          break;
        case "day":
          key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(
            2,
            "0"
          )}-${String(date.getDate()).padStart(2, "0")}`;
          break;
        case "week":
          const weekStart = new Date(date);
          weekStart.setDate(date.getDate() - date.getDay()); // Start of week (Sunday)
          key = `${weekStart.getFullYear()}-W${String(
            Math.ceil((weekStart.getDate() + 6) / 7)
          ).padStart(2, "0")}`;
          break;
        case "month":
          key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(
            2,
            "0"
          )}`;
          break;
        default:
          key = date.toISOString().split("T")[0];
      }

      if (!groups[key]) {
        groups[key] = { period: key, count: 0, tickets: [] };
      }
      groups[key].count++;
      groups[key].tickets.push(ticket);
    });

    return Object.values(groups).sort((a, b) =>
      a.period.localeCompare(b.period)
    );
  }

  /**
   * Simple moving average forecast
   * @param {Array} historicalData - Historical ticket counts
   * @param {number} periods - Number of periods to forecast
   * @param {number} windowSize - Moving average window size
   * @returns {Array} Forecasted values
   */
  movingAverageForecast(historicalData, periods = 7, windowSize = 7) {
    if (historicalData.length < windowSize) {
      // Not enough data, return average
      const avg =
        historicalData.reduce((sum, d) => sum + d.count, 0) /
          historicalData.length || 0;
      return Array(periods).fill(Math.round(avg));
    }

    // Calculate moving average
    const recentData = historicalData.slice(-windowSize);
    const avg = recentData.reduce((sum, d) => sum + d.count, 0) / windowSize;

    // Simple forecast: use moving average with trend
    const trend = this.calculateTrend(historicalData.slice(-windowSize * 2));
    const forecast = [];

    for (let i = 0; i < periods; i++) {
      forecast.push(Math.max(0, Math.round(avg + trend * (i + 1))));
    }

    return forecast;
  }

  /**
   * Calculate trend from historical data
   * @param {Array} data - Historical data
   * @returns {number} Trend value (positive = increasing, negative = decreasing)
   */
  calculateTrend(data) {
    if (data.length < 2) return 0;

    const firstHalf = data.slice(0, Math.floor(data.length / 2));
    const secondHalf = data.slice(Math.floor(data.length / 2));

    const firstAvg =
      firstHalf.reduce((sum, d) => sum + d.count, 0) / firstHalf.length;
    const secondAvg =
      secondHalf.reduce((sum, d) => sum + d.count, 0) / secondHalf.length;

    return (secondAvg - firstAvg) / firstHalf.length;
  }

  /**
   * Detect seasonal patterns (e.g., Monday morning spikes)
   * @param {Array} historicalData - Historical ticket counts
   * @returns {Object} Seasonal patterns
   */
  detectSeasonalPatterns(historicalData) {
    const patterns = {
      dayOfWeek: {},
      hourOfDay: {},
      dayOfMonth: {},
    };

    historicalData.forEach((item) => {
      // Parse period to extract day/hour
      const date = new Date(item.period);
      const dayOfWeek = date.getDay(); // 0 = Sunday, 1 = Monday, etc.
      const hourOfDay = date.getHours();
      const dayOfMonth = date.getDate();

      // Day of week pattern
      if (!patterns.dayOfWeek[dayOfWeek]) {
        patterns.dayOfWeek[dayOfWeek] = { count: 0, total: 0 };
      }
      patterns.dayOfWeek[dayOfWeek].count += item.count;
      patterns.dayOfWeek[dayOfWeek].total += 1;

      // Hour of day pattern
      if (!patterns.hourOfDay[hourOfDay]) {
        patterns.hourOfDay[hourOfDay] = { count: 0, total: 0 };
      }
      patterns.hourOfDay[hourOfDay].count += item.count;
      patterns.hourOfDay[hourOfDay].total += 1;

      // Day of month pattern
      if (!patterns.dayOfMonth[dayOfMonth]) {
        patterns.dayOfMonth[dayOfMonth] = { count: 0, total: 0 };
      }
      patterns.dayOfMonth[dayOfMonth].count += item.count;
      patterns.dayOfMonth[dayOfMonth].total += 1;
    });

    // Calculate averages
    Object.keys(patterns.dayOfWeek).forEach((day) => {
      const data = patterns.dayOfWeek[day];
      patterns.dayOfWeek[day] = data.total > 0 ? data.count / data.total : 0;
    });

    Object.keys(patterns.hourOfDay).forEach((hour) => {
      const data = patterns.hourOfDay[hour];
      patterns.hourOfDay[hour] = data.total > 0 ? data.count / data.total : 0;
    });

    Object.keys(patterns.dayOfMonth).forEach((day) => {
      const data = patterns.dayOfMonth[day];
      patterns.dayOfMonth[day] = data.total > 0 ? data.count / data.total : 0;
    });

    return patterns;
  }

  /**
   * Forecast ticket volume for next period
   * @param {number} days - Number of days to forecast
   * @returns {Promise<Object>} Forecast results
   */
  async forecastVolume(days = 7) {
    try {
      // Get last 60 days of data
      const endDate = new Date();
      const startDate = new Date();
      startDate.setDate(startDate.getDate() - 60);

      const historicalData = await this.getHistoricalVolume(
        startDate,
        endDate,
        "day"
      );

      if (historicalData.length === 0) {
        return {
          forecast: Array(days).fill(0),
          historical: [],
          patterns: null,
          confidence: 0,
        };
      }

      // Generate forecast
      const forecast = this.movingAverageForecast(historicalData, days, 7);

      // Detect patterns
      const patterns = this.detectSeasonalPatterns(historicalData);

      // Calculate confidence (based on data availability)
      const confidence = Math.min(1, historicalData.length / 30); // More data = higher confidence

      return {
        forecast,
        historical: historicalData.slice(-30), // Last 30 days
        patterns,
        confidence: Math.round(confidence * 100),
        forecastDates: this.generateForecastDates(days),
      };
    } catch (error) {
      console.error("Error forecasting volume:", error);
      throw error;
    }
  }

  /**
   * Generate forecast date labels
   * @param {number} days - Number of days
   * @returns {Array} Date strings
   */
  generateForecastDates(days) {
    const dates = [];
    const today = new Date();
    for (let i = 1; i <= days; i++) {
      const date = new Date(today);
      date.setDate(date.getDate() + i);
      dates.push(date.toISOString().split("T")[0]);
    }
    return dates;
  }

  /**
   * Suggest optimal staffing levels based on forecast
   * @param {Array} forecast - Forecasted ticket volumes
   * @param {number} ticketsPerAgentPerDay - Average tickets an agent can handle per day
   * @returns {Object} Staffing recommendations
   */
  suggestStaffing(forecast, ticketsPerAgentPerDay = 10) {
    const avgForecast =
      forecast.reduce((sum, v) => sum + v, 0) / forecast.length;
    const maxForecast = Math.max(...forecast);
    const minForecast = Math.min(...forecast);

    return {
      recommended: Math.ceil(avgForecast / ticketsPerAgentPerDay),
      peak: Math.ceil(maxForecast / ticketsPerAgentPerDay),
      minimum: Math.ceil(minForecast / ticketsPerAgentPerDay),
      averageDailyVolume: Math.round(avgForecast),
      peakDailyVolume: maxForecast,
    };
  }
}

export const predictiveAnalytics = new PredictiveAnalyticsService();
