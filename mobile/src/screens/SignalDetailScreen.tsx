import { useEffect, useState } from "react";
import {
  View,
  Text,
  ScrollView,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Alert,
} from "react-native";
import { api } from "../services/api";
import { Signal, Feedback } from "../types";

const STATUS_COLORS: Record<string, string> = {
  ACTIVE: "#16a34a",
  HIT_TP: "#2563eb",
  HIT_SL: "#dc2626",
  CANCELLED: "#6b7280",
  EXPIRED: "#ca8a04",
};

export default function SignalDetailScreen({ route, navigation }: any) {
  const { signalId } = route.params;
  const [signal, setSignal] = useState<Signal | null>(null);
  const [loading, setLoading] = useState(true);
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    loadSignal();
  }, [signalId]);

  const loadSignal = async () => {
    try {
      const data = await api.getSignal(signalId);
      setSignal(data);
      await api.markSignalRead(signalId);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const submitFeedback = async () => {
    if (!comment.trim()) return;

    setSubmitting(true);
    try {
      await api.createFeedback(signalId, comment.trim());
      setComment("");
      await loadSignal();
      Alert.alert("Success", "Feedback submitted");
    } catch (err: any) {
      Alert.alert("Error", err.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color="#2563eb" />
      </View>
    );
  }

  if (!signal) {
    return (
      <View style={styles.centered}>
        <Text style={styles.emptyText}>Signal not found</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.asset}>{signal.asset}</Text>
        <View style={[styles.statusBadge, { backgroundColor: STATUS_COLORS[signal.status] + "20" }]}>
          <Text style={[styles.statusText, { color: STATUS_COLORS[signal.status] }]}>
            {signal.status}
          </Text>
        </View>
      </View>

      <Text style={styles.meta}>
        {signal.direction} | {signal.signalType} | {signal.timeframe}
      </Text>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Price Levels</Text>

        <View style={styles.priceGrid}>
          <View style={styles.priceItem}>
            <Text style={styles.priceLabel}>Entry</Text>
            <Text style={styles.priceValue}>{signal.entryPrice}</Text>
            {signal.entryRangeLow && signal.entryRangeHigh && (
              <Text style={styles.priceRange}>
                {signal.entryRangeLow} – {signal.entryRangeHigh}
              </Text>
            )}
          </View>

          <View style={styles.priceItem}>
            <Text style={styles.priceLabel}>Stop Loss</Text>
            <Text style={[styles.priceValue, { color: "#dc2626" }]}>{signal.stopLoss}</Text>
          </View>
        </View>

        <View style={styles.tpSection}>
          <Text style={styles.priceLabel}>Take Profit Levels</Text>
          <View style={styles.tpRow}>
            {signal.takeProfits.map((tp, i) => (
              <View key={i} style={styles.tpBadge}>
                <Text style={styles.tpText}>TP{i + 1}: {tp}</Text>
              </View>
            ))}
          </View>
        </View>
      </View>

      {signal.analysisNotes && (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Analysis</Text>
          <Text style={styles.analysisText}>{signal.analysisNotes}</Text>
        </View>
      )}

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Leave Feedback</Text>
        <TextInput
          style={styles.commentInput}
          placeholder="Share your thoughts on this trade..."
          value={comment}
          onChangeText={setComment}
          multiline
          numberOfLines={3}
        />
        <TouchableOpacity
          style={[styles.submitButton, submitting && styles.submitButtonDisabled]}
          onPress={submitFeedback}
          disabled={submitting || !comment.trim()}
        >
          <Text style={styles.submitButtonText}>
            {submitting ? "Submitting..." : "Submit Feedback"}
          </Text>
        </TouchableOpacity>
      </View>

      {signal.feedbacks && signal.feedbacks.length > 0 && (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>
            Feedback ({signal.feedbacks.length})
          </Text>
          {signal.feedbacks.map((fb) => (
            <View key={fb.id} style={styles.feedbackItem}>
              <View style={styles.feedbackHeader}>
                <Text style={styles.feedbackName}>{fb.user.name}</Text>
                <Text style={styles.feedbackDate}>
                  {new Date(fb.createdAt).toLocaleDateString()}
                </Text>
              </View>
              <Text style={styles.feedbackComment}>{fb.comment}</Text>
            </View>
          ))}
        </View>
      )}

      <View style={styles.disclaimer}>
        <Text style={styles.disclaimerText}>
          Signals are not financial advice. Trading involves significant risk of loss.
        </Text>
      </View>

      <View style={{ height: 40 }} />
    </ScrollView>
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
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingTop: 16,
  },
  asset: {
    fontSize: 28,
    fontWeight: "bold",
    color: "#0f172a",
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  statusText: {
    fontSize: 12,
    fontWeight: "600",
  },
  meta: {
    fontSize: 14,
    color: "#64748b",
    paddingHorizontal: 16,
    marginTop: 4,
    marginBottom: 16,
  },
  card: {
    backgroundColor: "white",
    marginHorizontal: 16,
    marginBottom: 12,
    borderRadius: 12,
    padding: 16,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#0f172a",
    marginBottom: 12,
  },
  priceGrid: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 16,
  },
  priceItem: {
    flex: 1,
  },
  priceLabel: {
    fontSize: 12,
    color: "#94a3b8",
    marginBottom: 4,
  },
  priceValue: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#0f172a",
  },
  priceRange: {
    fontSize: 12,
    color: "#94a3b8",
    marginTop: 2,
  },
  tpSection: {
    borderTopWidth: 1,
    borderTopColor: "#f1f5f9",
    paddingTop: 12,
  },
  tpRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 8,
  },
  tpBadge: {
    backgroundColor: "#dcfce7",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  tpText: {
    color: "#16a34a",
    fontWeight: "600",
    fontSize: 14,
  },
  analysisText: {
    fontSize: 14,
    color: "#475569",
    lineHeight: 20,
  },
  commentInput: {
    borderWidth: 1,
    borderColor: "#e2e8f0",
    borderRadius: 10,
    padding: 12,
    fontSize: 14,
    minHeight: 80,
    textAlignVertical: "top",
    marginBottom: 10,
  },
  submitButton: {
    backgroundColor: "#2563eb",
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: "center",
  },
  submitButtonDisabled: {
    opacity: 0.5,
  },
  submitButtonText: {
    color: "white",
    fontWeight: "600",
    fontSize: 14,
  },
  feedbackItem: {
    borderBottomWidth: 1,
    borderBottomColor: "#f1f5f9",
    paddingVertical: 10,
  },
  feedbackHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 4,
  },
  feedbackName: {
    fontSize: 13,
    fontWeight: "600",
    color: "#0f172a",
  },
  feedbackDate: {
    fontSize: 12,
    color: "#94a3b8",
  },
  feedbackComment: {
    fontSize: 14,
    color: "#475569",
    lineHeight: 20,
  },
  disclaimer: {
    marginHorizontal: 16,
    marginTop: 8,
    padding: 12,
    backgroundColor: "#fefce8",
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#fef08a",
  },
  disclaimerText: {
    fontSize: 12,
    color: "#854d0e",
  },
  emptyText: {
    color: "#94a3b8",
    fontSize: 16,
  },
});
