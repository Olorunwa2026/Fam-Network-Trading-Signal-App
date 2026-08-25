import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { api } from "../api";
import { Save, X, Plus, Trash2 } from "lucide-react";

export default function CreateSignalPage() {
  const { id } = useParams();
  const isEdit = !!id;
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(isEdit);
  const [error, setError] = useState("");

  const [form, setForm] = useState({
    asset: "",
    direction: "BUY" as string,
    entryPrice: "",
    entryRangeLow: "",
    entryRangeHigh: "",
    stopLoss: "",
    takeProfits: [""],
    timeframe: "",
    signalType: "DAY_TRADE" as string,
    analysisNotes: "",
    chartImageUrl: "",
  });

  useEffect(() => {
    if (isEdit) {
      api
        .getSignal(id!)
        .then((signal) => {
          setForm({
            asset: signal.asset,
            direction: signal.direction,
            entryPrice: signal.entryPrice,
            entryRangeLow: signal.entryRangeLow || "",
            entryRangeHigh: signal.entryRangeHigh || "",
            stopLoss: signal.stopLoss,
            takeProfits: signal.takeProfits.length > 0 ? signal.takeProfits : [""],
            timeframe: signal.timeframe,
            signalType: signal.signalType,
            analysisNotes: signal.analysisNotes || "",
            chartImageUrl: signal.chartImageUrl || "",
          });
        })
        .catch((err) => setError(err.message))
        .finally(() => setFetching(false));
    }
  }, [id, isEdit]);

  const updateField = (field: string, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const addTakeProfit = () => {
    setForm((prev) => ({ ...prev, takeProfits: [...prev.takeProfits, ""] }));
  };

  const removeTakeProfit = (index: number) => {
    setForm((prev) => ({
      ...prev,
      takeProfits: prev.takeProfits.filter((_, i) => i !== index),
    }));
  };

  const updateTakeProfit = (index: number, value: string) => {
    setForm((prev) => ({
      ...prev,
      takeProfits: prev.takeProfits.map((tp, i) => (i === index ? value : tp)),
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    const payload = {
      ...form,
      takeProfits: form.takeProfits.filter((tp) => tp.trim() !== ""),
      entryRangeLow: form.entryRangeLow || undefined,
      entryRangeHigh: form.entryRangeHigh || undefined,
      analysisNotes: form.analysisNotes || undefined,
      chartImageUrl: form.chartImageUrl || undefined,
    };

    try {
      if (isEdit) {
        await api.updateSignal(id!, payload);
      } else {
        await api.createSignal(payload);
      }
      navigate("/signals");
    } catch (err: any) {
      setError(err.message || "Failed to save signal");
    } finally {
      setLoading(false);
    }
  };

  if (fetching) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600" />
      </div>
    );
  }

  return (
    <div className="max-w-2xl">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">
        {isEdit ? "Edit Signal" : "Create New Signal"}
      </h1>

      {error && (
        <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Signal Details</h2>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Asset/Pair *</label>
              <input
                type="text"
                value={form.asset}
                onChange={(e) => updateField("asset", e.target.value)}
                placeholder="EUR/USD, BTC/USDT..."
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 outline-none"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Direction *</label>
              <select
                value={form.direction}
                onChange={(e) => updateField("direction", e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 outline-none"
              >
                <option value="BUY">Buy</option>
                <option value="SELL">Sell</option>
                <option value="LONG">Long</option>
                <option value="SHORT">Short</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 mt-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Signal Type *</label>
              <select
                value={form.signalType}
                onChange={(e) => updateField("signalType", e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 outline-none"
              >
                <option value="SCALP">Scalp</option>
                <option value="SWING">Swing</option>
                <option value="DAY_TRADE">Day Trade</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Timeframe *</label>
              <input
                type="text"
                value={form.timeframe}
                onChange={(e) => updateField("timeframe", e.target.value)}
                placeholder="1H, 4H, 1D..."
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 outline-none"
                required
              />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Price Levels</h2>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Entry Price *</label>
              <input
                type="text"
                value={form.entryPrice}
                onChange={(e) => updateField("entryPrice", e.target.value)}
                placeholder="1.0850"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 outline-none"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Stop Loss *</label>
              <input
                type="text"
                value={form.stopLoss}
                onChange={(e) => updateField("stopLoss", e.target.value)}
                placeholder="1.0800"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 outline-none"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 mt-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Entry Range Low (optional)</label>
              <input
                type="text"
                value={form.entryRangeLow}
                onChange={(e) => updateField("entryRangeLow", e.target.value)}
                placeholder="1.0840"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 outline-none"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Entry Range High (optional)</label>
              <input
                type="text"
                value={form.entryRangeHigh}
                onChange={(e) => updateField("entryRangeHigh", e.target.value)}
                placeholder="1.0860"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 outline-none"
              />
            </div>
          </div>

          <div className="mt-4">
            <div className="flex items-center justify-between mb-2">
              <label className="text-sm font-medium text-gray-700">Take Profit Levels *</label>
              <button
                type="button"
                onClick={addTakeProfit}
                className="flex items-center gap-1 text-sm text-primary-600 hover:text-primary-700"
              >
                <Plus size={14} /> Add TP
              </button>
            </div>
            <div className="space-y-2">
              {form.takeProfits.map((tp, index) => (
                <div key={index} className="flex items-center gap-2">
                  <input
                    type="text"
                    value={tp}
                    onChange={(e) => updateTakeProfit(index, e.target.value)}
                    placeholder={`TP${index + 1}`}
                    className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 outline-none"
                    required
                  />
                  {form.takeProfits.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeTakeProfit(index)}
                      className="p-2 text-red-500 hover:text-red-700"
                    >
                      <Trash2 size={16} />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Additional Info</h2>

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Chart Image URL (optional)</label>
              <input
                type="url"
                value={form.chartImageUrl}
                onChange={(e) => updateField("chartImageUrl", e.target.value)}
                placeholder="https://..."
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 outline-none"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Analysis Notes (optional)</label>
              <textarea
                value={form.analysisNotes}
                onChange={(e) => updateField("analysisNotes", e.target.value)}
                placeholder="Your analysis and reasoning..."
                rows={4}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 outline-none resize-none"
              />
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={() => navigate("/signals")}
            className="flex items-center gap-2 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
          >
            <X size={16} />
            Cancel
          </button>
          <button
            type="submit"
            disabled={loading}
            className="flex items-center gap-2 px-6 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:opacity-50 transition-colors font-medium"
          >
            <Save size={16} />
            {loading ? "Saving..." : isEdit ? "Update Signal" : "Publish Signal"}
          </button>
        </div>
      </form>
    </div>
  );
}
