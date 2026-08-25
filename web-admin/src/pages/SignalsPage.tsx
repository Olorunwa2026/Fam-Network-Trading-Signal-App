import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api";
import { Signal, PaginatedResponse } from "../types";
import { Plus, Filter, ChevronLeft, ChevronRight } from "lucide-react";

const STATUS_COLORS: Record<string, string> = {
  ACTIVE: "bg-green-100 text-green-800",
  HIT_TP: "bg-blue-100 text-blue-800",
  HIT_SL: "bg-red-100 text-red-800",
  CANCELLED: "bg-gray-100 text-gray-800",
  EXPIRED: "bg-yellow-100 text-yellow-800",
};

const DIRECTION_COLORS: Record<string, string> = {
  BUY: "text-green-600",
  SELL: "text-red-600",
  LONG: "text-green-600",
  SHORT: "text-red-600",
};

export default function SignalsPage() {
  const [signals, setSignals] = useState<PaginatedResponse<Signal> | null>(null);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState("");
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    const params: Record<string, string> = { page: String(page), limit: "10" };
    if (statusFilter) params.status = statusFilter;
    api
      .getSignals(params)
      .then(setSignals)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [page, statusFilter]);

  const handleQuickStatus = async (id: string, status: string) => {
    setUpdatingId(id);
    try {
      await api.updateSignal(id, { status });
      setSignals((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          data: prev.data.map((s) => (s.id === id ? { ...s, status: status as any } : s)),
        };
      });
    } catch (err) {
      console.error(err);
    } finally {
      setUpdatingId(null);
    }
  };

  if (loading && !signals) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600" />
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Signals</h1>
        <Link
          to="/signals/new"
          className="flex items-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors"
        >
          <Plus size={18} />
          New Signal
        </Link>
      </div>

      <div className="flex items-center gap-3 mb-4">
        <Filter size={16} className="text-gray-400" />
        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
          className="border border-gray-300 rounded-lg px-3 py-1.5 text-sm focus:ring-2 focus:ring-primary-500 outline-none"
        >
          <option value="">All Statuses</option>
          <option value="ACTIVE">Active</option>
          <option value="HIT_TP">Hit TP</option>
          <option value="HIT_SL">Hit SL</option>
          <option value="CANCELLED">Cancelled</option>
          <option value="EXPIRED">Expired</option>
        </select>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        <table className="w-full">
          <thead className="bg-gray-50 border-b border-gray-200">
            <tr>
              <th className="text-left px-4 py-3 text-sm font-medium text-gray-500">Asset</th>
              <th className="text-left px-4 py-3 text-sm font-medium text-gray-500">Direction</th>
              <th className="text-left px-4 py-3 text-sm font-medium text-gray-500">Entry</th>
              <th className="text-left px-4 py-3 text-sm font-medium text-gray-500">Type</th>
              <th className="text-left px-4 py-3 text-sm font-medium text-gray-500">Status</th>
              <th className="text-left px-4 py-3 text-sm font-medium text-gray-500">Feedback</th>
              <th className="text-left px-4 py-3 text-sm font-medium text-gray-500">Date</th>
              <th className="text-right px-4 py-3 text-sm font-medium text-gray-500">Quick Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {signals?.data.map((signal) => (
              <tr key={signal.id} className="hover:bg-gray-50 transition-colors">
                <td className="px-4 py-3">
                  <Link to={`/signals/${signal.id}`} className="font-semibold text-gray-900 hover:text-primary-600">
                    {signal.asset}
                  </Link>
                </td>
                <td className={`px-4 py-3 font-medium ${DIRECTION_COLORS[signal.direction]}`}>
                  {signal.direction}
                </td>
                <td className="px-4 py-3 text-gray-700">{signal.entryPrice}</td>
                <td className="px-4 py-3 text-gray-500 text-sm">{signal.signalType}</td>
                <td className="px-4 py-3">
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${STATUS_COLORS[signal.status]}`}>
                    {signal.status}
                  </span>
                </td>
                <td className="px-4 py-3 text-gray-500 text-sm">{signal._count.feedbacks}</td>
                <td className="px-4 py-3 text-gray-500 text-sm">
                  {new Date(signal.publishedAt).toLocaleDateString()}
                </td>
                <td className="px-4 py-3 text-right">
                  <div className="flex items-center justify-end gap-1">
                    {signal.status === "ACTIVE" && (
                      <>
                        <button
                          onClick={() => handleQuickStatus(signal.id, "HIT_TP")}
                          disabled={updatingId === signal.id}
                          className="px-2 py-1 text-xs bg-green-50 text-green-700 rounded hover:bg-green-100 disabled:opacity-50"
                        >
                          TP
                        </button>
                        <button
                          onClick={() => handleQuickStatus(signal.id, "HIT_SL")}
                          disabled={updatingId === signal.id}
                          className="px-2 py-1 text-xs bg-red-50 text-red-700 rounded hover:bg-red-100 disabled:opacity-50"
                        >
                          SL
                        </button>
                        <button
                          onClick={() => handleQuickStatus(signal.id, "CANCELLED")}
                          disabled={updatingId === signal.id}
                          className="px-2 py-1 text-xs bg-gray-50 text-gray-700 rounded hover:bg-gray-100 disabled:opacity-50"
                        >
                          Cancel
                        </button>
                      </>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {signals && signals.data.length === 0 && (
          <div className="text-center py-12 text-gray-500">No signals found</div>
        )}
      </div>

      {signals && signals.totalPages > 1 && (
        <div className="flex items-center justify-between mt-4">
          <p className="text-sm text-gray-500">
            Showing {(signals.page - 1) * signals.limit + 1}–
            {Math.min(signals.page * signals.limit, signals.total)} of {signals.total}
          </p>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page === 1}
              className="p-2 rounded-lg border border-gray-300 hover:bg-gray-50 disabled:opacity-50"
            >
              <ChevronLeft size={16} />
            </button>
            <button
              onClick={() => setPage((p) => Math.min(signals.totalPages, p + 1))}
              disabled={page === signals.totalPages}
              className="p-2 rounded-lg border border-gray-300 hover:bg-gray-50 disabled:opacity-50"
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
