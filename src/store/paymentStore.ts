import { create } from 'zustand';
import api, { handleApiError } from '../lib/axios';
import { Booking } from '../types'; // Assuming Booking type is defined here or import path is correct

// Define the Payment type based on your backend response structure
// Adjust property types as needed based on actual API response
export interface Payment {
  _id: string;
  bookingId: string | Booking; // It might be populated or just the ID
  propertyId: { _id: string; title: string; images?: string[] } | string; // Populated or just ID
  tenantId: { _id: string; name: string; email: string } | string; // Populated or just ID
  landlordId: { _id: string; name: string; email: string } | string; // Populated or just ID
  amount: number;
  method: string;
  status: 'pending' | 'paid' | 'failed' | 'refunded'; // Payment status
  transactionId?: string;
  receipt?: string;
  createdAt: string;
  updatedAt: string;
}

interface PaymentState {
  payments: Payment[];
  isLoading: boolean;
  error: string | null;
  fetchPayments: (status?: string) => Promise<void>; // Add filter options if needed later
  clearError: () => void;
}

export const usePaymentStore = create<PaymentState>((set) => ({
  payments: [],
  isLoading: false,
  error: null,

  fetchPayments: async (status?: string) => {
    set({ isLoading: true, error: null });
    try {
      // The backend /api/payments route already filters by user role (landlord/tenant)
      // based on the authenticated user.
      const params = status ? { status } : {};
      const response = await api.get<{ status: string; data: { payments: Payment[] } }>('/payments', { params });
      set({ payments: response.data.data.payments, isLoading: false });
    } catch (error) {
      set({ error: handleApiError(error), isLoading: false, payments: [] });
    }
  },

  clearError: () => set({ error: null }),
})); 