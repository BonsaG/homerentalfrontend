// src/pages/payment/PaymentSuccessPage.tsx
import React, { useEffect, useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import { verifyChapaPayment } from '../../services/chapaService';
import PaymentReceipt from '../../components/payments/PaymentReceipt';
import { Spinner } from '../../components/ui/Spinner';

interface PaymentDetails {
  payment: {
    id: string;
    amount: number;
    currency: string;
    status: string;
    method: string;
    createdAt: string;
    transactionId: string;
    isTestMode?: boolean;
  };
  booking: {
    id: string;
    startDate: string;
    endDate: string;
    totalPrice: number;
    propertyTitle: string;
  };
  tenant: {
    name: string;
    email: string;
  };
  landlord: {
    name: string;
    email: string;
  };
}

const PaymentSuccessPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [paymentDetails, setPaymentDetails] = useState<PaymentDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const verifyPayment = async () => {
      try {
        const tx_ref = searchParams.get('tx_ref');
        const status = searchParams.get('status');

        if (!tx_ref) {
          setError('No transaction reference found');
          setLoading(false);
          return;
        }

        if (status === 'error') {
          const errorMessage = searchParams.get('message') || 'Payment verification failed';
          setError(errorMessage);
          setLoading(false);
          return;
        }

        // Verify the payment with the backend
        const response = await verifyChapaPayment(tx_ref);
        
        if (response.status === 'success' && response.data) {
          setPaymentDetails(response.data);
        } else {
          setError(response.message || 'Failed to verify payment');
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'An error occurred while verifying payment');
      } finally {
        setLoading(false);
      }
    };

    verifyPayment();
  }, [searchParams]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Spinner size="lg" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center max-w-md mx-auto p-6 bg-white dark:bg-gray-800 rounded-lg shadow-lg">
          <h2 className="text-2xl font-bold text-gray-800 dark:text-white mb-4">Payment Verification Failed</h2>
          <p className="text-gray-600 dark:text-gray-400 mb-6">{error}</p>
          <button
            onClick={() => navigate('/bookings')}
            className="w-full px-4 py-2 bg-primary-600 text-white rounded-md hover:bg-primary-700 transition-colors"
          >
            Return to Bookings
          </button>
        </div>
      </div>
    );
  }

  if (!paymentDetails) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center max-w-md mx-auto p-6 bg-white dark:bg-gray-800 rounded-lg shadow-lg">
          <h2 className="text-2xl font-bold text-gray-800 dark:text-white mb-4">Payment Details Not Found</h2>
          <p className="text-gray-600 dark:text-gray-400 mb-6">
            Unable to retrieve payment details. Please contact support if you believe this is an error.
          </p>
          <button
            onClick={() => navigate('/bookings')}
            className="w-full px-4 py-2 bg-primary-600 text-white rounded-md hover:bg-primary-700 transition-colors"
          >
            Return to Bookings
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <PaymentReceipt
        payment={paymentDetails.payment}
        booking={paymentDetails.booking}
        tenant={paymentDetails.tenant}
        landlord={paymentDetails.landlord}
      />
    </div>
  );
};

export default PaymentSuccessPage;
