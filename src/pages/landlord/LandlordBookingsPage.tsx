import React, { useEffect, useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Calendar, Clock, MapPin, Building2, DollarSign, CheckCircle, XCircle, AlertCircle, Search } from 'lucide-react';
import { Booking, BookingStatus, PaymentStatus } from '../../types';
import { format } from 'date-fns';
import toast from 'react-hot-toast';
import api from '../../lib/axios';

interface ApiResponse<T> {
  status: 'success' | 'error';
  data: T;
  message?: string;
}

interface BookingResponse {
  bookings: Booking[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    pages: number;
  };
}

const LandlordBookingsPage: React.FC = () => {
  const navigate = useNavigate();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<BookingStatus | 'all'>('all');
  const [sortBy, setSortBy] = useState<'date' | 'status' | 'price'>('date');

  const filteredBookings = useMemo(() => {
    return bookings.filter(booking => {
      const searchLower = searchTerm.toLowerCase();
      return (
        (booking.propertyTitle?.toLowerCase() || '').includes(searchLower) ||
        (booking.tenantName?.toLowerCase() || '').includes(searchLower) ||
        (booking.propertyLocation?.toLowerCase() || '').includes(searchLower)
      );
    });
  }, [bookings, searchTerm]);

  useEffect(() => {
    fetchBookings();
  }, [currentPage, statusFilter, sortBy]);

  const fetchBookings = async () => {
    try {
      setIsLoading(true);
      setError(null);
      const response = await api.get<ApiResponse<BookingResponse>>('/landlord/bookings', {
        params: {
          page: currentPage,
          limit: 10,
          status: statusFilter !== 'all' ? statusFilter : undefined,
          sortBy
        }
      });

      if (response.data.status === 'success' && response.data.data) {
        setBookings(response.data.data.bookings || []);
        setTotalPages(response.data.data.pagination?.pages || 1);
      } else {
        throw new Error(response.data.message || 'Failed to fetch bookings');
      }
    } catch (error: any) {
      const errorMessage = error.response?.data?.message || error.message || 'Failed to fetch bookings';
      setError(errorMessage);
      toast.error(errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  const handleStatusUpdate = async (bookingId: string, newStatus: BookingStatus) => {
    if (!bookingId || bookingId === 'undefined') {
      toast.error('Invalid booking ID');
      return;
    }

    try {
      const response = await api.patch<ApiResponse<{ booking: Booking }>>(`/landlord/bookings/${bookingId}/status`, {
        status: newStatus
      });

      if (response.data.status === 'success') {
        setBookings(prevBookings =>
          prevBookings.map(booking =>
            booking._id === bookingId ? { ...booking, status: newStatus } : booking
          )
        );
        toast.success('Booking status updated successfully');
      } else {
        throw new Error(response.data.message || 'Failed to update booking status');
      }
    } catch (error: any) {
      const errorMessage = error.response?.data?.message || error.message || 'Failed to update booking status';
      toast.error(errorMessage);
    }
  };

  const getStatusColor = (status: BookingStatus) => {
    switch (status) {
      case 'confirmed':
        return 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400';
      case 'pending_confirmation':
        return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400';
      case 'payment_pending':
        return 'bg-orange-100 text-orange-800 dark:bg-orange-900/20 dark:text-orange-400';
      case 'paid':
        return 'bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-400';
      case 'cancelled':
        return 'bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400';
      case 'completed':
        return 'bg-purple-100 text-purple-800 dark:bg-purple-900/20 dark:text-purple-400';
      default:
        return 'bg-gray-100 text-gray-800 dark:bg-gray-900/20 dark:text-gray-400';
    }
  };

  const getPaymentStatusColor = (status: PaymentStatus) => {
    switch (status) {
      case 'paid':
        return 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400';
      case 'pending':
        return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400';
      case 'refunded':
        return 'bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-400';
      case 'failed':
        return 'bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400';
      default:
        return 'bg-gray-100 text-gray-800 dark:bg-gray-900/20 dark:text-gray-400';
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[70vh]">
        <div className="w-16 h-16 border-4 border-primary-600 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center min-h-[70vh]">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">Error</h2>
          <p className="text-gray-600 dark:text-gray-300">{error}</p>
          <button
            onClick={() => navigate('/landlord/dashboard')}
            className="mt-4 px-4 py-2 bg-primary-600 text-white rounded-md hover:bg-primary-700 transition-colors"
          >
            Back to Dashboard
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">Booking Management</h1>
        <p className="text-gray-600 dark:text-gray-300">Manage and track all bookings for your properties</p>
      </div>

      {/* Filters and Search */}
      <div className="mb-6 flex flex-col md:flex-row gap-4">
        <div className="flex-1">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
            <input
              type="text"
              placeholder="Search by property, tenant, or location..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:ring-primary-500 focus:border-primary-500 dark:bg-gray-700 dark:text-white"
            />
          </div>
        </div>
        <div className="flex gap-4">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as BookingStatus | 'all')}
            className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:ring-primary-500 focus:border-primary-500 dark:bg-gray-700 dark:text-white"
          >
            <option value="all">All Status</option>
            <option value="pending_confirmation">Pending Confirmation</option>
            <option value="confirmed">Confirmed</option>
            <option value="payment_pending">Payment Pending</option>
            <option value="paid">Paid</option>
            <option value="completed">Completed</option>
            <option value="cancelled">Cancelled</option>
          </select>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'date' | 'status' | 'price')}
            className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:ring-primary-500 focus:border-primary-500 dark:bg-gray-700 dark:text-white"
          >
            <option value="date">Sort by Date</option>
            <option value="status">Sort by Status</option>
            <option value="price">Sort by Price</option>
          </select>
        </div>
      </div>

      {/* Bookings List */}
      <div className="space-y-4">
        {filteredBookings.length > 0 ? (
          filteredBookings.map((booking) => {
            return (
              <div
                key={booking._id}
                className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6 hover:shadow-lg transition-shadow"
              >
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                  {/* Property Info */}
                  <div key={`${booking._id}-property-info`} className="space-y-2">
                    <div className="flex items-center gap-2">
                      <Building2 size={20} className="text-primary-600 dark:text-primary-400" />
                      <h3 className="font-semibold text-gray-900 dark:text-white">{booking.propertyTitle}</h3>
                    </div>
                    <div className="flex items-center gap-2 text-gray-600 dark:text-gray-300">
                      <MapPin size={16} />
                      <span>{booking.propertyLocation}</span>
                    </div>
                  </div>

                  {/* Dates */}
                  <div key={`${booking._id}-dates`} className="space-y-2">
                    <div className="flex items-center gap-2">
                      <Calendar size={20} className="text-primary-600 dark:text-primary-400" />
                      <span className="text-gray-900 dark:text-white">Booking Period</span>
                    </div>
                    <div className="flex items-center gap-2 text-gray-600 dark:text-gray-300">
                      <Clock size={16} />
                      <span>
                        {format(new Date(booking.startDate), 'MMM d, yyyy')} -{' '}
                        {format(new Date(booking.endDate), 'MMM d, yyyy')}
                      </span>
                    </div>
                  </div>

                  {/* Tenant Info */}
                  <div key={`${booking._id}-tenant-info`} className="space-y-2">
                    <h4 className="font-semibold text-gray-900 dark:text-white">Tenant Details</h4>
                    <div className="space-y-1">
                      <p className="text-gray-600 dark:text-gray-300">
                        <span className="font-medium">Name:</span> {booking.tenantName}
                      </p>
                      {booking.tenantPhone && (
                        <p className="text-gray-600 dark:text-gray-300">
                          <span className="font-medium">Phone:</span> {booking.tenantPhone}
                        </p>
                      )}
                      {booking.numberOfGuests && (
                        <p className="text-gray-600 dark:text-gray-300">
                          <span className="font-medium">Guests:</span> {booking.numberOfGuests}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Status and Actions */}
                  <div key={`${booking._id}-status-actions`} className="space-y-4">
                    <div className="flex flex-wrap gap-2">
                      <span key={`${booking._id}-status`} className={`px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(booking.status)}`}>
                        {booking.status.charAt(0).toUpperCase() + booking.status.slice(1)}
                      </span>
                      <span key={`${booking._id}-payment-status`} className={`px-3 py-1 rounded-full text-sm font-medium ${getPaymentStatusColor(booking.paymentStatus)}`}>
                        {booking.paymentStatus.charAt(0).toUpperCase() + booking.paymentStatus.slice(1)}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {booking.status === 'pending_confirmation' && (
                        <>
                          <button
                            key={`${booking._id}-confirm-btn`}
                            onClick={() => handleStatusUpdate(booking._id, 'confirmed')}
                            className="px-3 py-1 bg-green-600 text-white rounded-md hover:bg-green-700 transition-colors"
                          >
                            Confirm Booking
                          </button>
                          <button
                            key={`${booking._id}-cancel-btn`}
                            onClick={() => handleStatusUpdate(booking._id, 'cancelled')}
                            className="px-3 py-1 bg-red-600 text-white rounded-md hover:bg-red-700 transition-colors"
                          >
                            Cancel Booking
                          </button>
                        </>
                      )}
                      {booking.status === 'confirmed' && booking.paymentStatus === 'paid' && (
                        <button
                          key={`${booking._id}-complete-btn`}
                          onClick={() => handleStatusUpdate(booking._id, 'completed')}
                          className="px-3 py-1 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
                        >
                          Mark as Completed
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {/* Additional Details */}
                <div className="mt-4 pt-4 border-t border-gray-200 dark:border-gray-700">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div key={`${booking._id}-price`} className="flex items-center gap-2">
                      <span className="text-gray-900 dark:text-white">
                        Total Price: ETB {booking.totalPrice}
                      </span>
                    </div>
                    <div key={`${booking._id}-created`} className="flex items-center gap-2">
                      <Clock size={20} className="text-primary-600 dark:text-primary-400" />
                      <span className="text-gray-600 dark:text-gray-300">
                        Created: {format(new Date(booking.createdAt), 'MMM d, yyyy')}
                      </span>
                    </div>
                    {booking.specialRequests && (
                      <div key={`${booking._id}-requests`} className="flex items-start gap-2">
                        <AlertCircle size={20} className="text-primary-600 dark:text-primary-400 mt-1" />
                        <div>
                          <span className="text-gray-900 dark:text-white font-medium">Special Requests:</span>
                          <p className="text-gray-600 dark:text-gray-300 text-sm mt-1">{booking.specialRequests}</p>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        ) : (
          <div className="text-center py-12">
            <p className="text-gray-600 dark:text-gray-300">No bookings found</p>
          </div>
        )}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="mt-8 flex justify-center">
          <div className="flex gap-2">
            <button
              onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
              disabled={currentPage === 1}
              className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-md disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Previous
            </button>
            <span className="px-4 py-2 text-gray-600 dark:text-gray-300">
              Page {currentPage} of {totalPages}
            </span>
            <button
              onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
              disabled={currentPage === totalPages}
              className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-md disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default LandlordBookingsPage; 