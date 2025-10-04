import React, { useEffect, useState } from "react";
import AnalyticsWidget from "../admin/AnalyticsWidget";
import api from "../../lib/axios";
import toast from "react-hot-toast";

interface StatsResponse {
  status: string;
  data: {
    stats: {
      totalUsers: number;
      totalProperties: number;
      totalBookings: number;
      totalPayments: number;
    };
  };
}

const ReportsPage: React.FC = () => {
  const [isLoading, setIsLoading] = useState(true);
  const [stats, setStats] = useState({
    totalUsers: 0,
    totalProperties: 0,
    totalBookings: 0,
    totalEarnings: 0,
  });

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const { data } = await api.get<StatsResponse>("/admin/stats");
        const { stats: dashboardStats } = data.data;
        
        setStats({
          totalUsers: dashboardStats.totalUsers,
          totalProperties: dashboardStats.totalProperties,
          totalBookings: dashboardStats.totalBookings,
          totalEarnings: dashboardStats.totalPayments,
        });
        setIsLoading(false);
      } catch (err) {
        console.error("Failed to fetch stats:", err);
        toast.error("Failed to fetch statistics");
        setIsLoading(false);
      }
    };

    fetchStats();
  }, []);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[70vh]">
        <div className="w-16 h-16 border-4 border-primary-600 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      <h1 className="text-2xl font-bold">Admin Reports</h1>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <AnalyticsWidget label="Total Users" value={stats.totalUsers} />
        <AnalyticsWidget
          label="Total Properties"
          value={stats.totalProperties}
        />
        <AnalyticsWidget label="Total Bookings" value={stats.totalBookings} />
        <AnalyticsWidget
          label="Total Earnings"
          value={`$${stats.totalEarnings}`}
        />
      </div>
    </div>
  );
};

export default ReportsPage;
