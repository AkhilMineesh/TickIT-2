/**
 * Helper functions for alert/notification handling
 */

/**
 * Check if an error is a column-related error
 */
export const isColumnError = (error) => {
  const errorMessage = error?.message || "";
  const errorCode = error?.code || "";
  return (
    typeof errorMessage === "string" &&
    (errorMessage.includes("column") || errorCode === "42703")
  );
};

/**
 * Check if an error object is empty or meaningless
 */
export const isEmptyError = (error) => {
  if (!error) return true;
  const errorMessage = error?.message || "";
  const errorCode = error?.code || "";
  const errorKeys = Object.keys(error || {});

  return (
    errorKeys.length === 0 ||
    (errorKeys.length === 1 && errorKeys[0] === "message" && !errorMessage) ||
    (errorKeys.length === 1 && errorKeys[0] === "code" && !errorCode) ||
    (!errorMessage && !errorCode && errorKeys.length <= 1)
  );
};

/**
 * Build alert query with user filter
 */
export const buildAlertQuery = (
  supabase,
  alertType,
  alertCategory,
  userId,
  excludeCategory = null
) => {
  let query = supabase
    .from("sla_alerts")
    .select("*")
    .eq("alert_type", alertType);

  if (excludeCategory) {
    query = query.neq("alert_category", excludeCategory);
  } else if (alertCategory) {
    query = query.eq("alert_category", alertCategory);
  }

  query = query.eq("is_read", false);

  if (userId !== null) {
    query = query.eq("assigned_user_id", userId);
  } else {
    query = query.is("assigned_user_id", null);
  }

  return query.order("sent_at", { ascending: false }).limit(50);
};
