import React, { useState, useEffect } from 'react';
import { useAuthStore } from '../../store/authStore';
import { usePropertyStore } from '../../store/propertyStore';
import { Building2, Users, CreditCard, TrendingUp, Calendar, ArrowUpRight, ArrowDownRight } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { Property, DashboardStats, DashboardResponse } from '../../types';
import api from '../../lib/axios';
import toast from 'react-hot-toast';

const LandlordDashboardPage: React.FC = () => {
  const { user, token } = useAuthStore();
  const navigate = useNavigate();
  const { properties } = usePropertyStore();
  const [isLoading, setIsLoading] = useState(true);
  const [stats, setStats] = useState<DashboardStats>({
    totalBookings: 0,
    totalRevenue: 0,
    totalProperties: 0,
    activeListings: 0,
    pendingBookings: 0,
    completedBookings: 0,
    recentBookings: [],
    recentReviews: [],
    bookingsByMonth: [],
    revenueByMonth: [],
  });

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        if (!token) {
          toast.error('Please login to view the dashboard');
          navigate('/login');
          return;
        }

        const response = await api.get<DashboardResponse>('/landlord/dashboard');
        const { overview, recentBookings } = response.data.data;

        // Transform the data to match our DashboardStats interface
        const dashboardStats: DashboardStats = {
          totalBookings: overview.totalBookings || 0,
          totalRevenue: overview.totalRevenue || 0,
          totalProperties: overview.totalProperties || 0,
          activeListings: overview.activeListings || 0,
          pendingBookings: overview.pendingBookings || 0,
          completedBookings: overview.completedBookings || 0,
          recentBookings: recentBookings || [],
          recentReviews: [], // Will be populated from properties
          bookingsByMonth: [], // Will be calculated from recentBookings
          revenueByMonth: [], // Will be calculated from recentBookings
        };

        // Calculate monthly stats from recent bookings
        const monthlyStats = recentBookings.reduce((acc: any, booking: any) => {
          const month = new Date(booking.createdAt).toLocaleString('default', { month: 'short' });
          
          // Update bookings count
          const bookingMonth = acc.bookings.find((m: any) => m.month === month);
          if (bookingMonth) {
            bookingMonth.count++;
          } else {
            acc.bookings.push({ month, count: 1 });
          }

          // Update revenue
          const revenueMonth = acc.revenue.find((m: any) => m.month === month);
          if (revenueMonth) {
            revenueMonth.amount += booking.totalPrice || 0;
          } else {
            acc.revenue.push({ month, amount: booking.totalPrice || 0 });
          }

          return acc;
        }, { bookings: [], revenue: [] });

        dashboardStats.bookingsByMonth = monthlyStats.bookings;
        dashboardStats.revenueByMonth = monthlyStats.revenue;

        setStats(dashboardStats);
        setIsLoading(false);
      } catch (error: any) {
        console.error('Error fetching dashboard data:', error);
        if (error.response?.status === 401) {
          toast.error('Your session has expired. Please login again.');
          navigate('/login');
        } else {
          toast.error('Failed to load dashboard data');
        }
        setIsLoading(false);
      }
    };

    fetchDashboardData();
  }, [token, navigate]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[70vh]">
        <div className="w-16 h-16 border-4 border-primary-600 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  const StatCard = ({ title, value, icon: Icon, trend }: { title: string; value: string | number; icon: any; trend?: { value: number; isPositive: boolean } }) => (
    <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-gray-600 dark:text-gray-400">{title}</p>
          <h3 className="text-2xl font-semibold mt-2 text-gray-900 dark:text-white">{value}</h3>
          {trend && (
            <div className={`flex items-center mt-2 ${trend.isPositive ? 'text-green-600' : 'text-red-600'}`}>
              {trend.isPositive ? <ArrowUpRight size={16} /> : <ArrowDownRight size={16} />}
              <span className="text-sm ml-1">{trend.value}%</span>
            </div>
          )}
        </div>
        <div className="p-3 bg-primary-50 dark:bg-primary-900/20 rounded-lg">
          <Icon className="w-6 h-6 text-primary-600 dark:text-primary-400" />
        </div>
      </div>
    </div>
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
            Welcome back, {user?.firstName} {user?.lastName}
          </h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">
            Here's what's happening with your properties
          </p>
        </div>
        <Link
          to="/landlord/properties/add"
          className="bg-primary-600 hover:bg-primary-700 text-white px-4 py-2 rounded-lg transition-colors duration-200"
        >
          Add New Property
        </Link>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          key="total-properties"
          title="Total Properties"
          value={stats.totalProperties}
          icon={Building2}
        />
        <StatCard
          key="total-bookings"
          title="Total Bookings"
          value={stats.totalBookings}
          icon={Calendar}
        />
        <StatCard
          key="active-tenants"
          title="Active Tenants"
          value={stats.completedBookings}
          icon={Users}
        />
        <StatCard
          key="total-revenue"
          title="Total Revenue"
          value={`$${stats.totalRevenue.toLocaleString()}`}
          icon={CreditCard}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Properties */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Recent Properties</h2>
            <Link
              to="/landlord/properties"
              className="text-primary-600 dark:text-primary-400 hover:text-primary-700 dark:hover:text-primary-300 text-sm"
            >
              View all
            </Link>
          </div>
          <div className="space-y-4">
            {properties.slice(0, 3).map((property: Property) => (
              <div key={property.id} className="flex items-center space-x-4">
                <img
                  src={property.images[0]}
                  alt={property.title}
                  className="w-16 h-16 rounded-lg object-cover"
                />
                <div className="flex-1">
                  <h3 className="text-sm font-medium text-gray-900 dark:text-white">
                    {property.title}
                  </h3>
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    {property.address.city}, {property.address.state}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-medium text-gray-900 dark:text-white">
                    ETB{property.price}/month
                  </p>
                  <span className={`text-xs px-2 py-1 rounded-full ${
                    property.status === 'available'
                      ? 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400'
                      : property.status === 'booked'
                      ? 'bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-400'
                      : 'bg-gray-100 text-gray-800 dark:bg-gray-900/20 dark:text-gray-400'
                  }`}>
                    {property.status.charAt(0).toUpperCase() + property.status.slice(1)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Recent Reviews */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Recent Reviews</h2>
          </div>
          <div className="space-y-4">
            {properties
              .flatMap(p => p.reviews || [])
              .filter(review => review && review.tenantName)
              .slice(0, 3)
              .map((review) => (
                <div key={review.id} className="border-b border-gray-200 dark:border-gray-700 last:border-0 pb-4 last:pb-0">
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-900 dark:text-white">
                        {review.tenantName}
                      </p>
                      <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                        {review.comment}
                      </p>
                    </div>
                    <div className="flex items-center bg-primary-50 dark:bg-primary-900/20 px-2 py-1 rounded">
                      <TrendingUp size={12} className="text-primary-600 dark:text-primary-400 mr-1" />
                      <span className="text-sm font-medium text-primary-600 dark:text-primary-400">
                        {review.rating}/5
                      </span>
                    </div>
                  </div>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-2">
                    {new Date(review.createdAt).toLocaleDateString()}
                  </p>
                </div>
              ))}
            {properties.flatMap(p => p.reviews || []).length === 0 && (
              <p className="text-sm text-gray-500 dark:text-gray-400 text-center py-4">
                No reviews yet
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default LandlordDashboardPage;