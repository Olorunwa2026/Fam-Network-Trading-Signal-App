import { useEffect, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { api } from "../api";
import { Signal, Feedback } from "../types";
import { ArrowLeft, Edit, Trash2, Send, Users, CheckCircle, XCircle, Clock } from "lucide-react";

const STATUS_COLORS: Record<string, string> = {
  ACTIVE: "bg-green-100 text-green-800",
  HIT_TP: "bg-blue-100 text-blue-800",
  HIT_SL: "bg-red-100 text-red-800",
  CANCELLED: "bg-gray-100 text-gray-800",
  EXPIRED: "bg-yellow-100 text-yellow-800",
};

export default function SignalDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [signal, setSignal] = useState<Signal | null>(null);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);

  useEffect(() => {
    if (!id) return;
    api
      .getSignal(id)
      .then(setSignal)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [id]);

  const handleStatusChange = async (status: string) => {
    if (!id) return;
    setUpdating(true);
    try {
      await api.updateSignal(id, { status });
      setSignal((prev) => (prev ? { ...prev, status: status as any } : prev));
    } catch (err) {
      console.error(err);
    } finally {
      setUpdating(false);
    }
  };

  const handleDelete = async () => {
    if (!id || !confirm("Are you sure you want to delete this signal?")) return;
    try {
      await api.deleteSignal(id);
      navigate("/signals");
    } catch (err) {
      console.error(err);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600" />
      </div>
    );
  }

  if (!signal) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-500">Signal not found</p>
        <Link to="/signals" className="text-primary-600 hover:underline mt-2 inline-block">
          Back to signals
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-4xl">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <button onClick={() => navigate("/signals")} className="p-2 hover:bg-gray-100 rounded-lg">
            <ArrowLeft size={20} />
          </button>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">{signal.asset}</h1>
            <p className="text-sm text-gray-500">
              {signal.direction} | {signal.signalType} | {signal.timeframe}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Link
            to={`/signals/${id}/edit`}
            className="flex items-center gap-2 px-3 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 text-sm"
          >
            <Edit size={14} /> Edit
          </Link>
          <button
            onClick={handleDelete}
            className="flex items-center gap-2 px-3 py-2 border border-red-300 text-red-600 rounded-lg hover:bg-red-50 text-sm"
          >
            <Trash2 size={14} /> Delete
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold">Signal Details</h2>
              <span className={`px-3 py-1 rounded-full text-sm font-medium ${STATUS_COLORS[signal.status]}`}>
                {signal.status}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-sm text-gray-500">Entry Price</p>
                <p className="font-semibold text-gray-900">{signal.entryPrice}</p>
                {signal.entryRangeLow && signal.entryRangeHigh && (
                  <p className="text-xs text-gray-400">
                    Range: {signal.entryRangeLow} – {signal.entryRangeHigh}
                  </p>
                )}
              </div>
              <div>
                <p className="text-sm text-gray-500">Stop Loss</p>
                <p className="font-semibold text-red-600">{signal.stopLoss}</p>
              </div>
            </div>

            <div className="mt-4">
              <p className="text-sm text-gray-500 mb-1">Take Profit Levels</p>
              <div className="flex flex-wrap gap-2">
                {signal.takeProfits.map((tp, i) => (
                  <span key={i} className="px-3 py-1 bg-green-50 text-green-700 rounded-full text-sm font-medium">
                    TP{i + 1}: {tp}
                  </span>
                ))}
              </div>
            </div>

            {signal.analysisNotes && (
              <div className="mt-4 pt-4 border-t border-gray-100">
                <p className="text-sm text-gray-500 mb-1">Analysis</p>
                <p className="text-gray-700 whitespace-pre-wrap">{signal.analysisNotes}</p>
              </div>
            )}

            <p className="text-xs text-gray-400 mt-4">
              Published: {new Date(signal.publishedAt).toLocaleString()}
            </p>
          </div>

          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
            <h2 className="text-lg font-semibold mb-4">Update Status</h2>
            <div className="flex flex-wrap gap-2">
              {(["ACTIVE", "HIT_TP", "HIT_SL", "CANCELLED", "EXPIRED"] as const).map((status) => (
                <button
                  key={status}
                  onClick={() => handleStatusChange(status)}
                  disabled={updating || signal.status === status}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors disabled:opacity-50 ${
                    signal.status === status
                      ? "bg-primary-600 text-white"
                      : "border border-gray-300 hover:bg-gray-50"
                  }`}
                >
                  {status}
                </button>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
            <h2 className="text-lg font-semibold mb-4">
              Subscriber Feedback ({signal.feedbacks?.length || 0})
            </h2>
            {signal.feedbacks && signal.feedbacks.length > 0 ? (
              <div className="space-y-3">
                {signal.feedbacks.map((fb) => (
                  <div key={fb.id} className="p-3 bg-gray-50 rounded-lg">
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-medium text-sm text-gray-900">{fb.user.name}</span>
                      <span className="text-xs text-gray-400">
                        {new Date(fb.createdAt).toLocaleString()}
                      </span>
                    </div>
                    <p className="text-gray-700 text-sm">{fb.comment}</p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-gray-500 text-sm">No feedback yet</p>
            )}
          </div>
        </div>

        <div className="space-y-6">
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
            <h2 className="text-lg font-semibold mb-4">Delivery Stats</h2>
            {signal.deliveryStats ? (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-sm text-gray-600">
                    <Users size={14} /> Total
                  </span>
                  <span className="font-semibold">{signal.deliveryStats.delivered + signal.deliveryStats.sent + signal.deliveryStats.failed + signal.deliveryStats.pending}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-sm text-green-600">
                    <CheckCircle size={14} /> Delivered
                  </span>
                  <span className="font-semibold text-green-600">{signal.deliveryStats.delivered}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-sm text-blue-600">
                    <Send size={14} /> Sent
                  </span>
                  <span className="font-semibold text-blue-600">{signal.deliveryStats.sent}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-sm text-red-600">
                    <XCircle size={14} /> Failed
                  </span>
                  <span className="font-semibold text-red-600">{signal.deliveryStats.failed}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-sm text-yellow-600">
                    <Clock size={14} /> Pending
                  </span>
                  <span className="font-semibold text-yellow-600">{signal.deliveryStats.pending}</span>
                </div>
              </div>
            ) : (
              <p className="text-gray-500 text-sm">Loading...</p>
            )}
          </div>

          <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-4">
            <p className="text-xs text-yellow-800">
              <strong>Disclaimer:</strong> Trading signals are not financial advice.
              Trading involves significant risk of loss.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
