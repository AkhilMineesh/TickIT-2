/**
 * Clustering Service
 * Groups users based on their ticket patterns using K-means clustering
 * Features extracted from tickets:
 * - Category distribution
 * - Priority distribution
 * - Keywords/topics
 * - Ticket frequency
 */

import { supabase } from "./supabaseClient";

// Feature extraction for clustering
export async function extractUserFeatures(userId, userGlpiId) {
  try {
    // Fetch user's past tickets (both regular and SAP)
    const [ticketDetailsResult, solmanTicketsResult] = await Promise.all([
      supabase
        .from("ticket_details")
        .select("itilcategory_label, priority_id, content, name, created_at")
        .eq("_users_requester_id", userGlpiId)
        .limit(100),
      supabase
        .from("solman_tickets")
        .select("category, priority, description, title, created_at")
        .eq("requester_email", (await supabase.from("users").select("email").eq("user_id", userId).single()).data?.email)
        .limit(100),
    ]);

    const regularTickets = ticketDetailsResult.data || [];
    const sapTickets = solmanTicketsResult.data || [];
    const allTickets = [...regularTickets, ...sapTickets];

    if (allTickets.length === 0) {
      return null; // No tickets to analyze
    }

    // Extract features
    const features = {
      userId,
      userGlpiId,
      ticketCount: allTickets.length,
      
      // Category distribution
      categoryDistribution: {},
      
      // Priority distribution
      priorityDistribution: {
        veryLow: 0,
        low: 0,
        medium: 0,
        high: 0,
        veryHigh: 0,
      },
      
      // Common keywords (extracted from titles and descriptions)
      keywords: [],
      
      // Average ticket frequency (tickets per month)
      avgTicketFrequency: 0,
    };

    // Process tickets
    const keywordMap = {};
    const categories = new Set();
    let totalDays = 0;
    let firstTicketDate = null;
    let lastTicketDate = null;

    allTickets.forEach((ticket) => {
      // Category
      const category = ticket.itilcategory_label || ticket.category || "Uncategorized";
      categories.add(category);
      features.categoryDistribution[category] = (features.categoryDistribution[category] || 0) + 1;

      // Priority
      const priority = ticket.priority_id || ticket.priority || "Medium";
      if (typeof priority === "number") {
        if (priority === 1) features.priorityDistribution.veryLow++;
        else if (priority === 2) features.priorityDistribution.low++;
        else if (priority === 3) features.priorityDistribution.medium++;
        else if (priority === 4) features.priorityDistribution.high++;
        else if (priority === 5) features.priorityDistribution.veryHigh++;
      } else {
        const priorityLower = priority.toLowerCase();
        if (priorityLower.includes("very low")) features.priorityDistribution.veryLow++;
        else if (priorityLower.includes("low")) features.priorityDistribution.low++;
        else if (priorityLower.includes("medium")) features.priorityDistribution.medium++;
        else if (priorityLower.includes("high") && !priorityLower.includes("very")) features.priorityDistribution.high++;
        else if (priorityLower.includes("very high")) features.priorityDistribution.veryHigh++;
      }

      // Extract keywords from title and content
      const text = `${ticket.name || ticket.title || ""} ${ticket.content || ticket.description || ""}`.toLowerCase();
      const words = text
        .replace(/[^\w\s]/g, " ")
        .split(/\s+/)
        .filter((w) => w.length > 4 && !isStopWord(w));

      words.forEach((word) => {
        keywordMap[word] = (keywordMap[word] || 0) + 1;
      });

      // Track dates for frequency calculation
      const ticketDate = new Date(ticket.created_at);
      if (!firstTicketDate || ticketDate < firstTicketDate) {
        firstTicketDate = ticketDate;
      }
      if (!lastTicketDate || ticketDate > lastTicketDate) {
        lastTicketDate = ticketDate;
      }
    });

    // Get top keywords
    features.keywords = Object.entries(keywordMap)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10)
      .map(([word]) => word);

    // Calculate average ticket frequency
    if (firstTicketDate && lastTicketDate) {
      const daysDiff = Math.max(1, (lastTicketDate - firstTicketDate) / (1000 * 60 * 60 * 24));
      features.avgTicketFrequency = allTickets.length / (daysDiff / 30); // Tickets per month
    }

    // Normalize category distribution
    const total = allTickets.length;
    Object.keys(features.categoryDistribution).forEach((cat) => {
      features.categoryDistribution[cat] = features.categoryDistribution[cat] / total;
    });

    return features;
  } catch (error) {
    console.error("Error extracting user features:", error);
    return null;
  }
}

// Stop words to filter out
function isStopWord(word) {
  const stopWords = new Set([
    "this", "that", "with", "from", "have", "been", "they", "there",
    "which", "their", "these", "would", "other", "after", "first",
    "never", "where", "being", "every", "about", "under", "while",
    "should", "might", "could", "shall", "ticket", "issue", "problem",
    "please", "help", "need", "access", "system", "error", "unable",
  ]);
  return stopWords.has(word);
}

// Calculate distance between two feature vectors (Euclidean distance)
function calculateDistance(features1, features2) {
  if (!features1 || !features2) return Infinity;

  let distance = 0;

  // Category distribution distance
  const allCategories = new Set([
    ...Object.keys(features1.categoryDistribution || {}),
    ...Object.keys(features2.categoryDistribution || {}),
  ]);

  allCategories.forEach((cat) => {
    const diff =
      (features1.categoryDistribution[cat] || 0) - (features2.categoryDistribution[cat] || 0);
    distance += diff * diff;
  });

  // Priority distribution distance
  const priorities = ["veryLow", "low", "medium", "high", "veryHigh"];
  priorities.forEach((p) => {
    const diff =
      (features1.priorityDistribution[p] || 0) - (features2.priorityDistribution[p] || 0);
    distance += diff * diff;
  });

  // Keyword overlap (Jaccard similarity converted to distance)
  const keywords1 = new Set(features1.keywords || []);
  const keywords2 = new Set(features2.keywords || []);
  const intersection = new Set([...keywords1].filter((x) => keywords2.has(x)));
  const union = new Set([...keywords1, ...keywords2]);
  const jaccard = union.size > 0 ? 1 - intersection.size / union.size : 1;
  distance += jaccard * 10; // Weight keyword similarity

  // Ticket frequency difference (normalized)
  const freqDiff = Math.abs(
    (features1.avgTicketFrequency || 0) - (features2.avgTicketFrequency || 0)
  ) / 10; // Normalize
  distance += freqDiff * freqDiff;

  return Math.sqrt(distance);
}

// K-means clustering (simplified for small datasets)
export async function performClustering(userFeatures, allUserFeatures, k = 3) {
  if (!allUserFeatures || allUserFeatures.length < k) {
    return { clusterId: 0, clusterMembers: [] }; // Default cluster
  }

  // Initialize centroids randomly
  const centroids = [];
  const featureCount = allUserFeatures.length;
  for (let i = 0; i < k; i++) {
    const randomIndex = Math.floor(Math.random() * featureCount);
    centroids.push({ ...allUserFeatures[randomIndex], centroidId: i });
  }

  // K-means iteration
  let iterations = 0;
  let converged = false;

  while (!converged && iterations < 10) {
    // Assign users to clusters
    const clusters = Array(k)
      .fill(null)
      .map(() => []);
    
    allUserFeatures.forEach((features) => {
      let minDistance = Infinity;
      let closestCluster = 0;

      centroids.forEach((centroid, idx) => {
        const distance = calculateDistance(features, centroid);
        if (distance < minDistance) {
          minDistance = distance;
          closestCluster = idx;
        }
      });

      clusters[closestCluster].push(features);
    });

    // Update centroids
    let hasChanged = false;
    const newCentroids = centroids.map((centroid, idx) => {
      const cluster = clusters[idx];
      if (cluster.length === 0) return centroid;

      // Calculate average features for cluster
      const avgFeatures = {
        categoryDistribution: {},
        priorityDistribution: {
          veryLow: 0,
          low: 0,
          medium: 0,
          high: 0,
          veryHigh: 0,
        },
        keywords: [],
        avgTicketFrequency: 0,
      };

      cluster.forEach((features) => {
        Object.keys(features.categoryDistribution || {}).forEach((cat) => {
          avgFeatures.categoryDistribution[cat] =
            (avgFeatures.categoryDistribution[cat] || 0) +
            features.categoryDistribution[cat] / cluster.length;
        });

        ["veryLow", "low", "medium", "high", "veryHigh"].forEach((p) => {
          avgFeatures.priorityDistribution[p] +=
            (features.priorityDistribution[p] || 0) / cluster.length;
        });

        avgFeatures.avgTicketFrequency +=
          (features.avgTicketFrequency || 0) / cluster.length;
      });

      // Check if centroid changed significantly
      const oldDistance = calculateDistance(centroid, avgFeatures);
      if (oldDistance > 0.1) {
        hasChanged = true;
      }

      return { ...avgFeatures, centroidId: idx };
    });

    centroids.forEach((_, idx) => {
      centroids[idx] = newCentroids[idx];
    });

    converged = !hasChanged;
    iterations++;
  }

  // Find user's cluster
  let minDistance = Infinity;
  let userClusterId = 0;

  centroids.forEach((centroid, idx) => {
    const distance = calculateDistance(userFeatures, centroid);
    if (distance < minDistance) {
      minDistance = distance;
      userClusterId = idx;
    }
  });

  // Get cluster members
  const allClusters = Array(k)
    .fill(null)
    .map(() => []);
  
  allUserFeatures.forEach((features) => {
    let minDist = Infinity;
    let closest = 0;
    centroids.forEach((centroid, idx) => {
      const dist = calculateDistance(features, centroid);
      if (dist < minDist) {
        minDist = dist;
        closest = idx;
      }
    });
    allClusters[closest].push(features);
  });

  return {
    clusterId: userClusterId,
    clusterMembers: allClusters[userClusterId] || [],
    allClusters,
  };
}

// Check if user's ticket patterns have changed significantly
async function shouldUpdateCluster(userId, userGlpiId, lastUpdated, existingFeatures) {
  try {
    // Always update if cluster was never set
    if (!lastUpdated) return true;

    // Check if more than 30 days have passed (force periodic refresh)
    const daysSinceUpdate = (new Date() - new Date(lastUpdated)) / (1000 * 60 * 60 * 24);
    if (daysSinceUpdate > 30) {
      return true;
    }

    // Get user email for solman tickets check
    const { data: userData } = await supabase
      .from("users")
      .select("email")
      .eq("user_id", userId)
      .single();
    
    const userEmail = userData?.email;

    // Check if user has new tickets since last update
    const queries = [
      supabase
        .from("ticket_details")
        .select("id, created_at")
        .eq("_users_requester_id", userGlpiId)
        .gt("created_at", lastUpdated)
        .limit(1),
    ];

    // Only check solman tickets if we have user email
    if (userEmail) {
      queries.push(
        supabase
          .from("solman_tickets")
          .select("id, created_at")
          .eq("requester_email", userEmail)
          .gt("created_at", lastUpdated)
          .limit(1)
      );
    }

    const results = await Promise.all(queries);
    const ticketDetailsResult = results[0];
    const solmanTicketsResult = results[1];

    const hasNewTickets = 
      (ticketDetailsResult.data && ticketDetailsResult.data.length > 0) ||
      (solmanTicketsResult.data && solmanTicketsResult.data.length > 0);

    // Update if user has new tickets and it's been at least 7 days
    if (hasNewTickets && daysSinceUpdate > 7) {
      return true;
    }

    // Extract current features and compare with existing
    const currentFeatures = await extractUserFeatures(userId, userGlpiId);
    if (!currentFeatures || !existingFeatures) return false;

    // Check if ticket count changed significantly (20% increase)
    const ticketCountChange = Math.abs(
      (currentFeatures.ticketCount - (existingFeatures.ticketCount || 0)) / 
      Math.max(existingFeatures.ticketCount || 1, 1)
    );
    if (ticketCountChange > 0.2 && daysSinceUpdate > 7) {
      return true;
    }

    // Check if category distribution changed significantly
    const categoriesChanged = Object.keys(currentFeatures.categoryDistribution || {}).some(
      (cat) => {
        const oldFreq = existingFeatures.categoryDistribution?.[cat] || 0;
        const newFreq = currentFeatures.categoryDistribution[cat] || 0;
        return Math.abs(newFreq - oldFreq) > 0.15; // 15% change threshold
      }
    );

    if (categoriesChanged && daysSinceUpdate > 7) {
      return true;
    }

    return false;
  } catch (error) {
    console.error("Error checking if cluster should update:", error);
    return false; // On error, don't force update
  }
}

// Recalculate all clusters (periodic full recalculation)
export async function recalculateAllClusters() {
  try {
    console.log("Starting full cluster recalculation...");
    
    // Get all active users
    const { data: allUsers } = await supabase
      .from("users")
      .select("user_id, glpi_id")
      .limit(200); // Increased limit for better clustering

    if (!allUsers || allUsers.length === 0) {
      console.log("No users found for clustering");
      return;
    }

    // Extract features for all users
    const allUserFeatures = [];
    for (const user of allUsers) {
      const features = await extractUserFeatures(user.user_id, user.glpi_id);
      if (features) {
        allUserFeatures.push(features);
      }
    }

    if (allUserFeatures.length < 5) {
      console.log("Not enough users with tickets for clustering");
      return;
    }

    // Perform full clustering
    const clusters = {};
    const k = Math.min(5, Math.floor(allUserFeatures.length / 3)); // Adaptive k

    // Group users into clusters
    const centroids = [];
    const featureCount = allUserFeatures.length;
    
    // Initialize centroids
    for (let i = 0; i < k; i++) {
      const randomIndex = Math.floor(Math.random() * featureCount);
      centroids.push({ ...allUserFeatures[randomIndex], centroidId: i });
    }

    // K-means iterations
    let converged = false;
    let iterations = 0;

    while (!converged && iterations < 10) {
      const tempClusters = Array(k).fill(null).map(() => []);
      
      allUserFeatures.forEach((features) => {
        let minDistance = Infinity;
        let closestCluster = 0;

        centroids.forEach((centroid, idx) => {
          const distance = calculateDistance(features, centroid);
          if (distance < minDistance) {
            minDistance = distance;
            closestCluster = idx;
          }
        });

        tempClusters[closestCluster].push(features);
      });

      // Update centroids
      let hasChanged = false;
      const newCentroids = centroids.map((centroid, idx) => {
        const cluster = tempClusters[idx];
        if (cluster.length === 0) return centroid;

        const avgFeatures = {
          categoryDistribution: {},
          priorityDistribution: { veryLow: 0, low: 0, medium: 0, high: 0, veryHigh: 0 },
          keywords: [],
          avgTicketFrequency: 0,
        };

        cluster.forEach((features) => {
          Object.keys(features.categoryDistribution || {}).forEach((cat) => {
            avgFeatures.categoryDistribution[cat] =
              (avgFeatures.categoryDistribution[cat] || 0) +
              features.categoryDistribution[cat] / cluster.length;
          });

          ["veryLow", "low", "medium", "high", "veryHigh"].forEach((p) => {
            avgFeatures.priorityDistribution[p] +=
              (features.priorityDistribution[p] || 0) / cluster.length;
          });

          avgFeatures.avgTicketFrequency +=
            (features.avgTicketFrequency || 0) / cluster.length;
        });

        const oldDistance = calculateDistance(centroid, avgFeatures);
        if (oldDistance > 0.1) {
          hasChanged = true;
        }

        return { ...avgFeatures, centroidId: idx };
      });

      centroids.forEach((_, idx) => {
        centroids[idx] = newCentroids[idx];
      });

      converged = !hasChanged;
      iterations++;
    }

    // Assign users to clusters
    allUserFeatures.forEach((features) => {
      let minDistance = Infinity;
      let closestCluster = 0;

      centroids.forEach((centroid, idx) => {
        const distance = calculateDistance(features, centroid);
        if (distance < minDistance) {
          minDistance = distance;
          closestCluster = idx;
        }
      });

      if (!clusters[features.userId]) {
        clusters[features.userId] = {
          user_id: features.userId,
          cluster_id: closestCluster,
          features: features,
          updated_at: new Date().toISOString(),
        };
      }
    });

    // Batch update all cluster assignments
    const clusterAssignments = Object.values(clusters);
    if (clusterAssignments.length > 0) {
      await supabase.from("user_clusters").upsert(clusterAssignments, {
        onConflict: "user_id",
      });
      console.log(`Updated ${clusterAssignments.length} user cluster assignments`);
    }

    return clusterAssignments.length;
  } catch (error) {
    console.error("Error recalculating all clusters:", error);
    return 0;
  }
}

// Get or assign user to cluster (with dynamic updates)
export async function getUserCluster(userId, userGlpiId, forceUpdate = false) {
  try {
    // Check if user already has a cluster assignment
    const { data: existingCluster } = await supabase
      .from("user_clusters")
      .select("*")
      .eq("user_id", userId)
      .single();

    // Check if cluster needs updating
    if (existingCluster && !forceUpdate) {
      const needsUpdate = await shouldUpdateCluster(
        userId,
        userGlpiId,
        existingCluster.updated_at,
        existingCluster.features
      );

      if (!needsUpdate) {
        return {
          clusterId: existingCluster.cluster_id,
          lastUpdated: existingCluster.updated_at,
          needsUpdate: false,
        };
      }

      // Cluster needs updating - fall through to recalculate
      console.log(`Cluster update needed for user ${userId}`);
    }

    // Extract features for current user
    const userFeatures = await extractUserFeatures(userId, userGlpiId);
    if (!userFeatures) {
      return { clusterId: 0, lastUpdated: null }; // Default cluster
    }

    // Get features for all users (for clustering)
    const { data: allUsers } = await supabase
      .from("users")
      .select("user_id, glpi_id")
      .limit(100); // Limit for performance

    const allUserFeatures = [];
    for (const user of allUsers || []) {
      if (user.user_id === userId) continue; // Skip current user
      const features = await extractUserFeatures(user.user_id, user.glpi_id);
      if (features) {
        allUserFeatures.push(features);
      }
    }

    // Perform clustering
    const { clusterId } = await performClustering(userFeatures, allUserFeatures, 5);

    // Save cluster assignment
    await supabase.from("user_clusters").upsert({
      user_id: userId,
      cluster_id: clusterId,
      features: userFeatures,
      updated_at: new Date().toISOString(),
    });

    return { clusterId, lastUpdated: new Date().toISOString() };
  } catch (error) {
    console.error("Error getting user cluster:", error);
    return { clusterId: 0, lastUpdated: null };
  }
}

