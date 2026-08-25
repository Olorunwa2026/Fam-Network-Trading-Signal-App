import { useEffect, useState, useCallback } from "react";
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  RefreshControl,
  ActivityIndicator,
} from "react-native";
import { api } from "../services/api";
import { Signal, PaginatedResponse } from "../types";

const STATUS_COLORS: Record<string, string> = {
  ACTIVE: "#16a34a",
  HIT_TP: "#2563eb",
  HIT_SL: "#dc2626",
  CANCELLED: "#6b7280",
  EXPIRED: "#ca8a04",
};

const DIRECTION_COLORS: Record<string, string> = {
  BUY: "#16a34a",
  SELL: "#dc2626",
  LONG: "#16a34a",
  SHORT: "#dc2626",
};

export default function FeedScreen({ navigation }: any) {
  const [signals, setSignals] = useState<Signal[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [statusFilter, setStatusFilter] = useState("");

  const fetchSignals = useCallback(
    async (pageNum: number = 1, refresh: boolean = false) => {
      try {
        const params: Record<string, string> = {
          page: String(pageNum),
          limit: "15",
        };
        if (statusFilter) params.status = statusFilter;

        const result: PaginatedResponse<Signal> = await api.getSignals(params);

        if (refresh) {
          setSignals(result.data);
        } else {
          setSignals((prev) => [...prev, ...result.data]);
        }

        setHasMore(pageNum < result.totalPages);
        setPage(pageNum);
      } catch (err) {
        console.error("Failed to fetch signals:", err);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [statusFilter]
  );

  useEffect(() => {
    setLoading(true);
    fetchSignals(1, true);
  }, [fetchSignals]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchSignals(1, true);
  };

  const loadMore = () => {
    if (!loading && hasMore) {
      fetchSignals(page + 1);
    }
  };

  const renderSignal = ({ item }: { item: Signal }) => (
    <TouchableOpacity
      style={styles.signalCard}
      onPress={() => navigation.navigate("SignalDetail", { signalId: item.id })}
    >
      <View style={styles.signalHeader}>
        <View style={styles.signalAssetRow}>
          <Text style={styles.signalAsset}>{item.asset}</Text>
          <View style={[styles.directionBadge, { backgroundColor: DIRECTION_COLORS[item.direction] + "20" }]}>
            <Text style={[styles.directionText, { color: DIRECTION_COLORS[item.direction] }]}>
              {item.direction}
            </Text>
          </View>
        </View>
        <View style={[styles.statusBadge, { backgroundColor: STATUS_COLORS[item.status] + "20" }]}>
          <Text style={[styles.statusText, { color: STATUS_COLORS[item.status] }]}>
            {item.status}
          </Text>
        </View>
      </View>

      <View style={styles.signalBody}>
        <View style={styles.priceRow}>
          <View>
            <Text style={styles.priceLabel}>Entry</Text>
            <Text style={styles.priceValue}>{item.entryPrice}</Text>
          </View>
          <View>
            <Text style={styles.priceLabel}>Stop Loss</Text>
            <Text style={[styles.priceValue, { color: "#dc2626" }]}>{item.stopLoss}</Text>
          </View>
          <View>
            <Text style={styles.priceLabel}>Take Profit</Text>
            <Text style={[styles.priceValue, { color: "#16a34a" }]}>
              {item.takeProfits[0]}
              {item.takeProfits.length > 1 ? ` +${item.takeProfits.length - 1}` : ""}
            </Text>
          </View>
        </View>
      </View>

      <View style={styles.signalFooter}>
        <Text style={styles.signalType}>
          {item.signalType} | {item.timeframe}
        </Text>
        <Text style={styles.signalDate}>
          {new Date(item.publishedAt).toLocaleDateString()}
        </Text>
      </View>
    </TouchableOpacity>
  );

  const filters = ["", "ACTIVE", "HIT_TP", "HIT_SL", "CANCELLED"];
  const filterLabels: Record<string, string> = {
    "": "All",
    ACTIVE: "Active",
    HIT_TP: "TP Hit",
    HIT_SL: "SL Hit",
    CANCELLED: "Closed",
  };

  if (loading && signals.length === 0) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color="#2563eb" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.filterRow}>
        {filters.map((f) => (
          <TouchableOpacity
            key={f}
            style={[styles.filterButton, statusFilter === f && styles.filterButtonActive]}
            onPress={() => setStatusFilter(f)}
          >
            <Text style={[styles.filterText, statusFilter === f && styles.filterTextActive]}>
              {filterLabels[f]}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <FlatList
        data={signals}
        keyExtractor={(item) => item.id}
        renderItem={renderSignal}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        onEndReached={loadMore}
        onEndReachedThreshold={0.5}
        ListEmptyComponent={
          <View style={styles.centered}>
            <Text style={styles.emptyText}>No signals yet</Text>
          </View>
        }
        ListFooterComponent={
          loading && signals.length > 0 ? (
            <ActivityIndicator style={{ marginVertical: 16 }} color="#2563eb" />
          ) : null
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f8fafc",
  },
  centered: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  filterRow: {
    flexDirection: "row",
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 8,
  },
  filterButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    backgroundColor: "#e2e8f0",
  },
  filterButtonActive: {
    backgroundColor: "#2563eb",
  },
  filterText: {
    fontSize: 13,
    color: "#475569",
    fontWeight: "500",
  },
  filterTextActive: {
    color: "white",
  },
  signalCard: {
    backgroundColor: "white",
    marginHorizontal: 16,
    marginBottom: 12,
    borderRadius: 12,
    padding: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  signalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  signalAssetRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  signalAsset: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#0f172a",
  },
  directionBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  directionText: {
    fontSize: 12,
    fontWeight: "600",
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  statusText: {
    fontSize: 11,
    fontWeight: "600",
  },
  signalBody: {
    marginBottom: 12,
  },
  priceRow: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  priceLabel: {
    fontSize: 12,
    color: "#94a3b8",
    marginBottom: 2,
  },
  priceValue: {
    fontSize: 15,
    fontWeight: "600",
    color: "#0f172a",
  },
  signalFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    borderTopWidth: 1,
    borderTopColor: "#f1f5f9",
    paddingTop: 10,
  },
  signalType: {
    fontSize: 12,
    color: "#64748b",
  },
  signalDate: {
    fontSize: 12,
    color: "#94a3b8",
  },
  emptyText: {
    color: "#94a3b8",
    fontSize: 16,
    marginTop: 40,
  },
});
