import React, { useEffect, useState } from 'react';
import { Calendar, Clock, MapPin, Building2, DollarSign, CheckCircle, Search } from 'lucide-react';
import { Booking, BookingStatus } from '../../types';
import { format } from 'date-fns';
import { useBookingStore } from '../../store/bookingStore';
import { useAuthStore } from '../../store/authStore';
import toast from 'react-hot-toast';
import ChapaPayButton from '../../components/payments/ChapaPayButton';

const BookingHistoryPage: React.FC = () => {
  const { bookings, isLoading, error, fetchBookings, cancelBooking } = useBookingStore();
  const { user } = useAuthStore();
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<BookingStatus | 'all'>('all');

  useEffect(() => {
    const loadBookings = async () => {
      await fetchBookings();
      // Reset filters after fetching bookings to show all items initially
      setSearchTerm('');
      setStatusFilter('all');
    };
    loadBookings();
  }, [fetchBookings]);

  const handleCancelBooking = async (bookingId: string) => {
    try {
      await cancelBooking(bookingId);
      toast.success('Booking cancelled successfully');
    } catch (error: any) {
      toast.error(error.message || 'Failed to cancel booking');
    }
  };

  const getStatusColor = (status: BookingStatus) => {
    switch (status) {
      case 'confirmed':
        return 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400';
      case 'pending_confirmation':
        return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400';
      case 'cancelled':
        return 'bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400';
      case 'completed':
        return 'bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-400';
      default:
        return 'bg-gray-100 text-gray-800 dark:bg-gray-900/20 dark:text-gray-400';
    }
  };

  const filteredBookings = bookings.filter(booking => {
    // Check if propertyId is an object before accessing its properties
    const propertyTitle = typeof booking.propertyId === 'object' ? booking.propertyId?.title || '' : '';
    // propertyLocation is not available in the provided data, use placeholder for filtering
    const propertyLocation = 'Location not available'; // Use a placeholder or empty string for filtering if needed

    const matchesSearch =
      propertyTitle.toLowerCase().includes(searchTerm.toLowerCase()) ||
      propertyLocation.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesStatus = statusFilter === 'all' || booking.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  console.log('Bookings from store:', bookings);
  console.log('Filtered bookings:', filteredBookings);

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
            onClick={() => fetchBookings()}
            className="mt-4 px-4 py-2 bg-primary-600 text-white rounded-md hover:bg-primary-700 transition-colors"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  const renderBookingCard = (booking: Booking) => (
    <div
      key={booking.id}
      className="bg-white dark:bg-gray-800 rounded-lg shadow-md overflow-hidden mb-6"
    >
      <div className="flex flex-col md:flex-row">
        <div className="md:w-1/4">
          <img
            // Check if propertyId is an object before accessing its properties
            src={typeof booking.propertyId === 'object' ? booking.propertyId?.images?.[0] || '/placeholder-property.jpg' : '/placeholder-property.jpg'}
            alt={typeof booking.propertyId === 'object' ? booking.propertyId?.title || 'Property Image' : 'Property Image'}
            className="w-full h-48 md:h-full object-cover"
            onError={(e) => {
              e.currentTarget.src = '/placeholder-property.jpg';
            }}
          />
        </div>
        <div className="flex-1 p-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h3 className="text-xl font-semibold text-gray-900 dark:text-white">
                {/* Access property title from the nested propertyId object, checking if it's an object */}
                {typeof booking.propertyId === 'object' ? booking.propertyId?.title || 'Property Title not available' : 'Property Title not available'}
              </h3>
              <div className="mt-2 flex items-center text-gray-600 dark:text-gray-400">
                <MapPin size={16} className="mr-1" />
                {/* propertyLocation is not available in the provided data */}
                <span>{'Location not available'}</span>
              </div>
            </div>
            <div className="flex items-center space-x-3">
              <span className={`px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(booking.status)}`}>
                {booking.status.charAt(0).toUpperCase() + booking.status.slice(1)}
              </span>
              {booking.paymentStatus === 'paid' ? (
                <span className="flex items-center text-green-600 dark:text-green-400">
                  <CheckCircle size={16} className="mr-1" />
                  Paid
                </span>
              ) : (
                <span className="flex items-center text-yellow-600 dark:text-yellow-400">
                  <Clock size={16} className="mr-1" />
                  Payment Pending
                </span>
              )}
            </div>
          </div>

          <div className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-4">
            {[
              {
                icon: <Calendar size={20} className="text-gray-400 mr-2" />,
                label: 'Check-in',
                value: format(new Date(booking.startDate), 'MMM dd, yyyy')
              },
              {
                icon: <Calendar size={20} className="text-gray-400 mr-2" />,
                label: 'Check-out',
                value: format(new Date(booking.endDate), 'MMM dd, yyyy')
              },
              {
                icon: <DollarSign size={20} className="text-gray-400 mr-2" />,
                label: 'Total Price',
                value: `$${booking.totalPrice.toLocaleString()}`
              }
            ].map((item, index) => (
              <div key={`${booking.id}-${item.label}-${index}`} className="flex items-center">
                {item.icon}
                <div>
                  <p className="text-sm text-gray-600 dark:text-gray-400">{item.label}</p>
                  <p className="font-medium text-gray-900 dark:text-white">{item.value}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-6 flex flex-wrap gap-3">
            {booking.status === 'pending_confirmation' && (
              <div className="flex gap-3">
                <div className="flex flex-col gap-2">
                  <ChapaPayButton
                    amount={booking.totalPrice}
                    bookingId={booking._id}
                    onSuccess={() => {
                      toast.success('Payment initiated successfully');
                      fetchBookings();
                    }}
                    disabled={true}
                  />
                  <span className="text-sm text-gray-500 dark:text-gray-400">
                    Payment will be available after landlord confirmation
                  </span>
                </div>
                <button 
                  onClick={() => handleCancelBooking(booking._id)}
                  className="px-4 py-2 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-md hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors duration-200"
                >
                  Cancel Booking
                </button>
              </div>
            )}
            {booking.status === 'confirmed' && booking.paymentStatus === 'pending' && (
              <div className="flex flex-col gap-2">
                <ChapaPayButton
                  amount={booking.totalPrice}
                  bookingId={booking._id}
                  onSuccess={() => {
                    toast.success('Payment initiated successfully');
                    fetchBookings();
                  }}
                  disabled={false}
                />
                <button 
                  onClick={() => handleCancelBooking(booking._id)}
                  className="px-4 py-2 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-md hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors duration-200"
                >
                  Cancel Booking
                </button>
              </div>
            )}
            {booking.status === 'completed' && (
              <button 
                className="px-4 py-2 bg-primary-600 text-white rounded-md hover:bg-primary-700 transition-colors duration-200"
              >
                Write Review
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
          Booking History
        </h1>
        <p className="mt-2 text-gray-600 dark:text-gray-400">
          View and manage your property bookings
        </p>
      </div>

      {/* Filters and Search */}
      <div className="mb-6 flex flex-col md:flex-row gap-4">
        <div className="flex-1">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
            <input
              type="text"
              placeholder="Search by property or location..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:ring-primary-500 focus:border-primary-500 dark:bg-gray-700 dark:text-white"
            />
          </div>
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as BookingStatus | 'all')}
          className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:ring-primary-500 focus:border-primary-500 dark:bg-gray-700 dark:text-white"
        >
          <option value="all">All Status</option>
          <option value="pending_confirmation">Pending Confirmation</option>
          <option value="confirmed">Confirmed</option>
          <option value="completed">Completed</option>
          <option value="cancelled">Cancelled</option>
        </select>
      </div>

      {filteredBookings.length > 0 ? (
        <div className="space-y-6">
          {filteredBookings.map(booking => (
            <div key={booking.id}>
              {renderBookingCard(booking)}
            </div>
          ))}
        </div>
      ) : (
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-8 text-center">
          <Building2 className="w-16 h-16 text-gray-400 mx-auto mb-4" />
          <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
            No bookings found
          </h3>
          <p className="text-gray-600 dark:text-gray-400 mb-4">
            {searchTerm || statusFilter !== 'all'
              ? 'Try adjusting your search or filters'
              : 'When you book a property, your reservations will appear here.'}
          </p>
          {!searchTerm && statusFilter === 'all' && (
            <a
              href="/properties"
              className="inline-flex items-center justify-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-primary-600 hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500"
            >
              Browse Properties
            </a>
          )}
        </div>
      )}
    </div>
  );
};

export default BookingHistoryPage;