import { useEffect, useState } from "react";
import { api } from "../api";
import { DashboardStats } from "../types";
import { Users, TrendingUp, Trophy, BarChart3 } from "lucide-react";

export default function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .getSignalStats()
      .then(setStats)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600" />
      </div>
    );
  }

  if (!stats) return <p className="text-gray-500">Failed to load stats</p>;

  const cards = [
    {
      label: "Total Subscribers",
      value: stats.subscriberCount,
      icon: Users,
      color: "bg-blue-500",
    },
    {
      label: "Total Signals",
      value: stats.performance.totalSignals,
      icon: BarChart3,
      color: "bg-purple-500",
    },
    {
      label: "Win Rate",
      value: `${stats.performance.winRate}%`,
      icon: Trophy,
      color: "bg-green-500",
    },
    {
      label: "Wins / Losses",
      value: `${stats.performance.wins} / ${stats.performance.losses}`,
      icon: TrendingUp,
      color: "bg-orange-500",
    },
  ];

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Dashboard</h1>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <div key={card.label} className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
              <div className="flex items-center gap-4">
                <div className={`${card.color} p-3 rounded-lg`}>
                  <Icon size={24} className="text-white" />
                </div>
                <div>
                  <p className="text-sm text-gray-500">{card.label}</p>
                  <p className="text-2xl font-bold text-gray-900">{card.value}</p>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Performance Summary</h2>
        <p className="text-gray-600">
          You have sent <span className="font-semibold">{stats.performance.totalSignals}</span> signals
          with a <span className="font-semibold text-green-600">{stats.performance.winRate}%</span> win
          rate across {stats.subscriberCount} subscribers.
        </p>
      </div>

      <div className="mt-6 bg-yellow-50 border border-yellow-200 rounded-xl p-4">
        <p className="text-sm text-yellow-800">
          <strong>Disclaimer:</strong> Trading signals are not financial advice. Trading involves significant risk of loss.
        </p>
      </div>
    </div>
  );
}
