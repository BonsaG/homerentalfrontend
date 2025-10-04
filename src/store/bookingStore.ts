import { create } from 'zustand';
import api, { handleApiError } from '../lib/axios';
import { Booking, BookingStatus, PaymentStatus } from '../types';

interface ApiResponse<T> {
  status: 'success' | 'error';
  data: T;
  message?: string;
}

interface BookingStore {
  bookings: Booking[];
  isLoading: boolean;
  loadingStates: {
    [key: string]: boolean;
  };
  error: string | null;
  fetchBookings: () => Promise<void>;
  createBooking: (bookingData: {
    propertyId: string;
    startDate: string;
    endDate: string;
    specialRequests?: string;
  }) => Promise<Booking>;
  cancelBooking: (bookingId: string) => Promise<void>;
  updateBookingStatus: (bookingId: string, status: BookingStatus) => Promise<void>;
}

export const useBookingStore = create<BookingStore>((set, get) => ({
  bookings: [],
  isLoading: false,
  loadingStates: {},
  error: null,

  fetchBookings: async () => {
    set({ isLoading: true, error: null });
    try {
      const response = await api.get<ApiResponse<{ bookings: Booking[] }>>('/tenant/bookings');
      if (response.data.status === 'success') {
        set({ bookings: response.data.data.bookings });
      } else {
        throw new Error(response.data.message || 'Failed to fetch bookings');
      }
    } catch (error: any) {
      const errorMessage = handleApiError(error);
      set({ error: errorMessage });
      if (error.response?.status === 401) {
        // Redirect to login if unauthorized
        window.location.href = '/login';
      }
      throw new Error(errorMessage);
    } finally {
      set({ isLoading: false });
    }
  },

  createBooking: async (bookingData) => {
    set({ isLoading: true, error: null });
    try {
      const response = await api.post<ApiResponse<{ booking: Booking }>>('/tenant/bookings', bookingData);
      
      if (response.data.status === 'success') {
        // Update with real data only after successful API call
        set(state => ({
          bookings: [response.data.data.booking, ...state.bookings]
        }));
        // Fetch all bookings again to ensure the list is up-to-date
        get().fetchBookings();
        return response.data.data.booking;
      } else {
        throw new Error(response.data.message || 'Failed to create booking');
      }
    } catch (error) {
      const errorMessage = handleApiError(error);
      // Removed optimistic update revert logic
      set({ error: errorMessage });
      throw new Error(errorMessage);
    } finally {
      set({ isLoading: false });
    }
  },

  cancelBooking: async (bookingId: string) => {
    set(state => ({ 
      loadingStates: { ...state.loadingStates, [bookingId]: true },
      error: null 
    }));
    try {
      // Removed optimistic update logic

      const response = await api.post<ApiResponse<{ booking: Booking }>>(`/tenant/bookings/${bookingId}/cancel`);
      if (response.data.status === 'success') {
        // Update with real data after successful API call
        set(state => ({
          bookings: state.bookings.map(booking =>
            booking.id === bookingId ? response.data.data.booking : booking
          ),
          loadingStates: { ...state.loadingStates, [bookingId]: false }
        }));
      } else {
        throw new Error(response.data.message || 'Failed to cancel booking');
      }
    } catch (error) {
      const errorMessage = handleApiError(error);
      // Removed optimistic update revert logic
      set(state => ({
        loadingStates: { ...state.loadingStates, [bookingId]: false },
        error: errorMessage
      }));
      throw new Error(errorMessage);
    }
  },

  updateBookingStatus: async (bookingId: string, status: BookingStatus) => {
    set(state => ({ 
      loadingStates: { ...state.loadingStates, [bookingId]: true },
      error: null 
    }));
    try {
      // Removed optimistic update logic

      const response = await api.patch<ApiResponse<{ booking: Booking }>>(`/tenant/bookings/${bookingId}`, { status });
      if (response.data.status === 'success') {
        // Update with real data after successful API call
        set(state => ({
          bookings: state.bookings.map(booking =>
            booking.id === bookingId ? response.data.data.booking : booking
          ),
          loadingStates: { ...state.loadingStates, [bookingId]: false }
        }));
      } else {
        throw new Error(response.data.message || 'Failed to update booking status');
      }
    } catch (error) {
      const errorMessage = handleApiError(error);
      // Removed optimistic update revert logic
      set(state => ({
        loadingStates: { ...state.loadingStates, [bookingId]: false },
        error: errorMessage
      }));
      throw new Error(errorMessage);
    }
  },
})); 