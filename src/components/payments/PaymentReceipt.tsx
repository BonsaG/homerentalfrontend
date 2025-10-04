import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Printer, Download, ArrowLeft, AlertCircle } from 'lucide-react';
import { format } from 'date-fns';

interface PaymentReceiptProps {
  payment: {
    id: string;
    amount: number;
    currency: string;
    status: string;
    method: string;
    createdAt: string;
    transactionId: string;
    receipt?: string;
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

const PaymentReceipt: React.FC<PaymentReceiptProps> = ({
  payment,
  booking,
  tenant,
  landlord,
}) => {
  const navigate = useNavigate();

  const handlePrint = () => {
    window.print();
  };

  const handleDownload = () => {
    // Create a blob with the receipt content
    const receiptContent = `
      Payment Receipt
      ===============
      
      Receipt No: ${payment.id}
      Transaction ID: ${payment.transactionId}
      Date: ${format(new Date(payment.createdAt), 'PPP')}
      Amount: ${payment.amount} ${payment.currency}
      Status: ${payment.status}
      Payment Method: ${payment.method}
      ${payment.isTestMode ? 'Mode: Test Payment' : ''}
      
      Booking Details
      --------------
      Property: ${booking.propertyTitle}
      Start Date: ${format(new Date(booking.startDate), 'PPP')}
      End Date: ${format(new Date(booking.endDate), 'PPP')}
      Total Price: ${booking.totalPrice} ${payment.currency}
      
      Tenant Information
      -----------------
      Name: ${tenant.name}
      Email: ${tenant.email}
      
      Landlord Information
      -------------------
      Name: ${landlord.name}
      Email: ${landlord.email}
    `;

    const blob = new Blob([receiptContent], { type: 'text/plain' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `receipt-${payment.id}.txt`;
    document.body.appendChild(a);
    a.click();
    window.URL.revokeObjectURL(url);
    document.body.removeChild(a);
  };

  return (
    <div className="bg-white dark:bg-gray-800 shadow-lg rounded-lg overflow-hidden print:shadow-none">
      {/* Test Mode Banner */}
      {payment.isTestMode && (
        <div className="bg-yellow-100 dark:bg-yellow-900/20 p-4 border-b border-yellow-200 dark:border-yellow-800">
          <div className="flex items-center">
            <AlertCircle className="h-5 w-5 text-yellow-600 dark:text-yellow-400 mr-2" />
            <p className="text-sm text-yellow-800 dark:text-yellow-200">
              This is a test payment. No actual money was transferred.
            </p>
          </div>
        </div>
      )}

      {/* Receipt Header */}
      <div className="p-6 border-b border-gray-200 dark:border-gray-700">
        <div className="flex justify-between items-center">
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
            Payment Receipt
          </h1>
          <span className={`px-3 py-1 text-sm font-semibold rounded-full ${
            payment.status === 'paid' 
              ? 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400'
              : 'bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400'
          }`}>
            {payment.status.toUpperCase()}
          </span>
        </div>
      </div>

      {/* Receipt Content */}
      <div className="p-6">
        <div className="space-y-6">
          {/* Payment Information */}
          <div>
            <h2 className="text-lg font-semibold mb-4 text-gray-900 dark:text-white">Payment Information</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <p className="text-sm text-gray-500 dark:text-gray-400">Receipt No</p>
                <p className="font-medium text-gray-900 dark:text-white">{payment.id}</p>
              </div>
              <div>
                <p className="text-sm text-gray-500 dark:text-gray-400">Transaction ID</p>
                <p className="font-medium text-gray-900 dark:text-white">{payment.transactionId}</p>
              </div>
              <div>
                <p className="text-sm text-gray-500 dark:text-gray-400">Date</p>
                <p className="font-medium text-gray-900 dark:text-white">
                  {format(new Date(payment.createdAt), 'PPP')}
                </p>
              </div>
              <div>
                <p className="text-sm text-gray-500 dark:text-gray-400">Amount</p>
                <p className="font-medium text-gray-900 dark:text-white">
                  {payment.amount} {payment.currency}
                </p>
              </div>
              <div>
                <p className="text-sm text-gray-500 dark:text-gray-400">Payment Method</p>
                <p className="font-medium text-gray-900 dark:text-white">{payment.method}</p>
              </div>
              {payment.isTestMode && (
                <div>
                  <p className="text-sm text-gray-500 dark:text-gray-400">Mode</p>
                  <p className="font-medium text-yellow-600 dark:text-yellow-400">Test Payment</p>
                </div>
              )}
            </div>
          </div>

          {/* Booking Information */}
          <div>
            <h2 className="text-lg font-semibold mb-4 text-gray-900 dark:text-white">Booking Information</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <p className="text-sm text-gray-500 dark:text-gray-400">Property</p>
                <p className="font-medium text-gray-900 dark:text-white">{booking.propertyTitle}</p>
              </div>
              <div>
                <p className="text-sm text-gray-500 dark:text-gray-400">Total Price</p>
                <p className="font-medium text-gray-900 dark:text-white">
                  {booking.totalPrice} {payment.currency}
                </p>
              </div>
              <div>
                <p className="text-sm text-gray-500 dark:text-gray-400">Start Date</p>
                <p className="font-medium text-gray-900 dark:text-white">
                  {format(new Date(booking.startDate), 'PPP')}
                </p>
              </div>
              <div>
                <p className="text-sm text-gray-500 dark:text-gray-400">End Date</p>
                <p className="font-medium text-gray-900 dark:text-white">
                  {format(new Date(booking.endDate), 'PPP')}
                </p>
              </div>
            </div>
          </div>

          {/* Tenant Information */}
          <div>
            <h2 className="text-lg font-semibold mb-4 text-gray-900 dark:text-white">Tenant Information</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <p className="text-sm text-gray-500 dark:text-gray-400">Name</p>
                <p className="font-medium text-gray-900 dark:text-white">{tenant.name}</p>
              </div>
              <div>
                <p className="text-sm text-gray-500 dark:text-gray-400">Email</p>
                <p className="font-medium text-gray-900 dark:text-white">{tenant.email}</p>
              </div>
            </div>
          </div>

          {/* Landlord Information */}
          <div>
            <h2 className="text-lg font-semibold mb-4 text-gray-900 dark:text-white">Landlord Information</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <p className="text-sm text-gray-500 dark:text-gray-400">Name</p>
                <p className="font-medium text-gray-900 dark:text-white">{landlord.name}</p>
              </div>
              <div>
                <p className="text-sm text-gray-500 dark:text-gray-400">Email</p>
                <p className="font-medium text-gray-900 dark:text-white">{landlord.email}</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Receipt Footer */}
      <div className="p-6 border-t border-gray-200 dark:border-gray-700">
        <div className="flex flex-col sm:flex-row justify-between items-center gap-4">
          <button
            onClick={() => navigate('/bookings')}
            className="inline-flex items-center px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm text-sm font-medium text-gray-700 dark:text-gray-200 bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500"
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Bookings
          </button>
          <div className="flex gap-4">
            <button
              onClick={handleDownload}
              className="inline-flex items-center px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm text-sm font-medium text-gray-700 dark:text-gray-200 bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500"
            >
              <Download className="h-4 w-4 mr-2" />
              Download
            </button>
            <button
              onClick={handlePrint}
              className="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-primary-600 hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500"
            >
              <Printer className="h-4 w-4 mr-2" />
              Print Receipt
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PaymentReceipt; 