import React, { useEffect } from 'react';
import { useAuthStore } from '../../store/authStore';
import { usePropertyStore } from '../../store/propertyStore';
import { Building2, Users, CreditCard } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../../lib/axios';
import toast from 'react-hot-toast';
import { User, Property } from '../../types';

interface DashboardStats {
  totalUsers: number;
  activeUsers: number;
  totalProperties: number;
  totalRevenue: number;
  recentUsers: User[];
  recentProperties: Property[];
}

interface ApiResponse {
  status: string;
  data: {
    stats: {
      totalUsers: number;
      totalProperties: number;
      totalPayments: number;
    };
    users: User[];
  };
}

const AdminDashboardPage: React.FC = () => {
  const { user, isAuthenticated, checkAuth, token } = useAuthStore();
  const { properties } = usePropertyStore();
  const navigate = useNavigate();
  const [isLoading, setIsLoading] = React.useState(true);
  const [stats, setStats] = React.useState<DashboardStats>({
    totalUsers: 0,
    activeUsers: 0,
    totalProperties: 0,
    totalRevenue: 0,
    recentUsers: [],
    recentProperties: [],
  });

  useEffect(() => {
    const verifyAuth = async () => {
      try {
        setIsLoading(true);
        
        // First check if we have a token
        if (!token) {
          navigate('/login');
          return;
        }

        // Then verify the auth
        await checkAuth();
        
        // Double check the role after auth verification
        if (!isAuthenticated || user?.role !== 'admin') {
          navigate('/login');
          return;
        }

        // Only fetch dashboard data if we're authenticated and have the right role
        await fetchDashboardData();
      } catch (error) {
        console.error('Auth verification failed:', error);
        navigate('/login');
      } finally {
        setIsLoading(false);
      }
    };
    verifyAuth();
  }, [checkAuth, isAuthenticated, user?.role, navigate, token]);

  const fetchDashboardData = async () => {
    if (!isAuthenticated || user?.role !== 'admin') {
      navigate('/login');
      return;
    }
    
    try {
      setIsLoading(true);
      
      const [statsResponse, usersResponse] = await Promise.all([
        api.get<ApiResponse>('/admin/stats'),
        api.get<ApiResponse>('/admin/users')
      ]);

      if (statsResponse.data.status === 'success' && usersResponse.data.status === 'success') {
        const dashboardStats = statsResponse.data.data.stats;
        const users = usersResponse.data.data.users;

        if (dashboardStats && users) {
          setStats({
            totalUsers: dashboardStats.totalUsers,
            activeUsers: users.filter((u: any) => u.isActive).length,
            totalProperties: dashboardStats.totalProperties,
            totalRevenue: dashboardStats.totalPayments,
            recentUsers: users.slice(0, 5),
            recentProperties: properties.slice(0, 5),
          });
        }
      }
    } catch (error: any) {
      console.error('Error fetching dashboard data:', error);
      if (error.response?.status === 401) {
        toast.error('Your session has expired. Please login again.');
        navigate('/login');
      } else {
        toast.error('Failed to fetch dashboard data');
      }
    } finally {
      setIsLoading(false);
    }
  };

  if (!isAuthenticated || user?.role !== 'admin') {
    return null;
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[70vh]">
        <div className="w-16 h-16 border-4 border-primary-600 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
          Admin Dashboard
        </h1>
        <p className="text-gray-600 dark:text-gray-400 mt-1">
          Welcome back, {user?.firstName} {user?.lastName}
        </p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">Total Users</p>
              <h3 className="text-2xl font-semibold mt-2 text-gray-900 dark:text-white">
                {stats.totalUsers}
              </h3>
            </div>
            <div className="p-3 bg-primary-50 dark:bg-primary-900/20 rounded-lg">
              <Users className="w-6 h-6 text-primary-600 dark:text-primary-400" />
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">Active Users</p>
              <h3 className="text-2xl font-semibold mt-2 text-gray-900 dark:text-white">
                {stats.activeUsers}
              </h3>
            </div>
            <div className="p-3 bg-primary-50 dark:bg-primary-900/20 rounded-lg">
              <Users className="w-6 h-6 text-primary-600 dark:text-primary-400" />
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">Total Properties</p>
              <h3 className="text-2xl font-semibold mt-2 text-gray-900 dark:text-white">
                {stats.totalProperties}
              </h3>
            </div>
            <div className="p-3 bg-primary-50 dark:bg-primary-900/20 rounded-lg">
              <Building2 className="w-6 h-6 text-primary-600 dark:text-primary-400" />
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">Total Revenue</p>
              <h3 className="text-2xl font-semibold mt-2 text-gray-900 dark:text-white">
                ${stats.totalRevenue.toLocaleString()}
              </h3>
            </div>
            <div className="p-3 bg-primary-50 dark:bg-primary-900/20 rounded-lg">
              <CreditCard className="w-6 h-6 text-primary-600 dark:text-primary-400" />
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Properties */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
              Recent Properties
            </h2>
            <Link
              to="/admin/listings"
              className="text-primary-600 dark:text-primary-400 hover:text-primary-700 dark:hover:text-primary-300 text-sm"
            >
              View all
            </Link>
          </div>
          <div className="space-y-4">
            {stats.recentProperties.map((property) => (
              <div key={property._id} className="flex items-center space-x-4">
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
                    ${property.price.toLocaleString()}
                  </p>
                  <p className={`text-sm ${
                    property.status === 'available' ? 'text-green-600' : 'text-amber-600'
                  }`}>
                    {property.status.charAt(0).toUpperCase() + property.status.slice(1)}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Recent Users */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
              Recent Users
            </h2>
            <Link
              to="/admin/users"
              className="text-primary-600 dark:text-primary-400 hover:text-primary-700 dark:hover:text-primary-300 text-sm"
            >
              View all
            </Link>
          </div>
          <div className="space-y-4">
            {stats.recentUsers.map((user) => (
              <div key={user._id} className="flex items-start space-x-3">
                <div className="flex-shrink-0">
                  <div className="w-8 h-8 rounded-full bg-primary-100 dark:bg-primary-900/20 flex items-center justify-center">
                    <Users className="w-4 h-4 text-primary-600 dark:text-primary-400" />
                  </div>
                </div>
                <div className="flex-1">
                  <p className="text-sm text-gray-900 dark:text-white">
                    {user.firstName} {user.lastName}
                  </p>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    {user.email}
                  </p>
                </div>
                <div className="text-right">
                  <span className={`px-2 py-1 text-xs rounded-full ${
                    user.isActive ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                  }`}>
                    {user.isActive ? 'Active' : 'Inactive'}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboardPage;