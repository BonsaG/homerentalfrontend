import React, { useState } from 'react';
import { initiateChapaPayment } from '../../services/chapaService';
import { useAuthStore } from '../../store/authStore';
import toast from 'react-hot-toast';

interface ChapaPayButtonProps {
  amount: number;
  bookingId: string;
  onSuccess?: () => void;
  className?: string;
  disabled?: boolean;
}

const ChapaPayButton: React.FC<ChapaPayButtonProps> = ({
  amount,
  bookingId,
  onSuccess,
  className = '',
  disabled = false
}) => {
  const [isLoading, setIsLoading] = useState(false);
  const { user, isAuthenticated } = useAuthStore();

  const validatePaymentData = () => {
    if (!isAuthenticated || !user) {
      toast.error('Please login to make a payment');
      return false;
    }

    if (!amount || amount <= 0) {
      toast.error('Invalid payment amount');
      return false;
    }

    if (!bookingId) {
      toast.error('Invalid booking reference');
      return false;
    }

    if (!user?.email) {
      toast.error('Email is required for payment');
      return false;
    }

    if (!user?.firstName || !user?.lastName) {
      toast.error('Full name is required for payment');
      return false;
    }

    if (!user?.phone) {
      toast.error('Phone number is required for payment');
      return false;
    }

    return true;
  };

  const handlePayment = async () => {
    if (disabled) {
      return;
    }

    if (!validatePaymentData()) {
      return;
    }

    try {
      setIsLoading(true);
      const response = await initiateChapaPayment(bookingId, amount);

      if (response.status === 'success' && response.data.checkout_url) {
        window.location.href = response.data.checkout_url;
        onSuccess?.();
      } else {
        throw new Error(response.message || 'Failed to initiate payment');
      }
    } catch (error: any) {
      console.error('Payment error:', error);
      
      let errorMessage = 'Failed to process payment. Please try again later.';
      
      if (error.response?.data?.message) {
        errorMessage = error.response.data.message;
      } else if (error.message) {
        errorMessage = error.message;
      }
      
      toast.error(errorMessage, {
        duration: 5000,
        position: 'top-center',
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <button
      onClick={handlePayment}
      disabled={isLoading || disabled}
      className={`inline-flex items-center justify-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-primary-600 hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500 disabled:opacity-50 disabled:cursor-not-allowed ${className}`}
    >
      {isLoading ? (
        <>
          <svg
            className="animate-spin -ml-1 mr-3 h-5 w-5 text-white"
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
          >
            <circle
              className="opacity-25"
              cx="12"
              cy="12"
              r="10"
              stroke="currentColor"
              strokeWidth="4"
            ></circle>
            <path
              className="opacity-75"
              fill="currentColor"
              d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
            ></path>
          </svg>
          Processing...
        </>
      ) : (
        'Pay Now'
      )}
    </button>
  );
};

export default ChapaPayButton;
