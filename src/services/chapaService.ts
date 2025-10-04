import axios from "axios";
import { useAuthStore } from "../store/authStore";

interface ChapaResponse {
  status: string;
  message: string;
  data?: any;
}

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

export const initiateChapaPayment = async (bookingId: string, amount: number) => {
  try {
    // Get the auth token from localStorage
    const token = localStorage.getItem('token');
    
    if (!token) {
      throw new Error('Please authenticate');
    }

    // Get user data from auth store
    const user = useAuthStore.getState().user;
    
    if (!user) {
      throw new Error('User data not found');
    }

    const paymentData = {
      bookingId,
      amount,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      phoneNumber: user.phone
    };

    const response = await axios.post(
      `${API_URL}/payments/chapa/initiate`, 
      paymentData,
      {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      }
    );
    return response.data;
  } catch (error: any) {
    throw new Error(error.response?.data?.message || 'Failed to initiate payment');
  }
};

export const verifyChapaPayment = async (tx_ref: string) => {
  try {
    // This is a public endpoint that doesn't require authentication
    const response = await axios.get(`${API_URL}/payments/chapa/verify/${tx_ref}`, {
      headers: {
        'Content-Type': 'application/json'
      }
    });
    return response.data;
  } catch (error) {
    if (axios.isAxiosError(error)) {
      throw new Error(error.response?.data?.message || 'Failed to verify payment');
    }
    throw error;
  }
};
