import React, { useEffect, useState } from 'react';
import { usePaymentStore } from '../../store/paymentStore';
import { format } from 'date-fns';
import { DollarSign, Calendar, Building2, User, Search } from 'lucide-react';

const PaymentManagementPage: React.FC = () => {
  const { payments, isLoading, error, fetchPayments } = usePaymentStore();
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'paid' | 'failed' | 'refunded'>('all');

  useEffect(() => {
    fetchPayments();
  }, [fetchPayments]);

  const filteredPayments = payments.filter(payment => {
    const propertyTitle = typeof payment.propertyId === 'object' ? payment.propertyId?.title || '' : '';
    const tenantName = typeof payment.tenantId === 'object' ? payment.tenantId?.name || '' : '';
    const matchesSearch = 
      propertyTitle.toLowerCase().includes(searchTerm.toLowerCase()) ||
      tenantName.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesStatus = statusFilter === 'all' || payment.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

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
            onClick={() => fetchPayments()}
            className="mt-4 px-4 py-2 bg-primary-600 text-white rounded-md hover:bg-primary-700 transition-colors"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'paid':
        return 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400';
      case 'pending':
        return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400';
      case 'failed':
        return 'bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400';
      case 'refunded':
        return 'bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-400';
      default:
        return 'bg-gray-100 text-gray-800 dark:bg-gray-900/20 dark:text-gray-400';
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
          Payment Management
        </h1>
        <p className="mt-2 text-gray-600 dark:text-gray-400">
          View and manage payments for your properties.
        </p>
      </div>

      {/* Filters and Search */}
      <div className="mb-6 flex flex-col md:flex-row gap-4">
        <div className="flex-1">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
            <input
              type="text"
              placeholder="Search by property or tenant..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:ring-primary-500 focus:border-primary-500 dark:bg-gray-700 dark:text-white"
            />
          </div>
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as any)} // Cast to any for now
          className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:ring-primary-500 focus:border-primary-500 dark:bg-gray-700 dark:text-white"
        >
          <option value="all">All Status</option>
          <option value="pending">Pending</option>
          <option value="paid">Paid</option>
          <option value="failed">Failed</option>
          <option value="refunded">Refunded</option>
        </select>
      </div>

      {filteredPayments.length > 0 ? (
        <div className="space-y-6">
          {filteredPayments.map(payment => (
            <div key={payment._id} className="bg-white dark:bg-gray-800 rounded-lg shadow-md overflow-hidden">
              <div className="p-6">
                <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
                  <h3 className="text-xl font-semibold text-gray-900 dark:text-white">
                    {typeof payment.propertyId === 'object' ? payment.propertyId?.title || 'N/A' : 'N/A'}
                  </h3>
                  <span className={`px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(payment.status)}`}>
                    {payment.status.charAt(0).toUpperCase() + payment.status.slice(1)}
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-gray-700 dark:text-gray-300">
                  <div className="flex items-center">
                    <DollarSign size={20} className="mr-2 text-gray-400" />
                    Amount: <span className="font-medium text-gray-900 dark:text-white ml-1">${payment.amount.toLocaleString()}</span>
                  </div>
                  <div className="flex items-center">
                    <User size={20} className="mr-2 text-gray-400" />
                    Tenant: <span className="font-medium text-gray-900 dark:text-white ml-1">{typeof payment.tenantId === 'object' ? payment.tenantId?.name || 'N/A' : 'N/A'}</span>
                  </div>
                  <div className="flex items-center">
                    <Calendar size={20} className="mr-2 text-gray-400" />
                    Date: <span className="font-medium text-gray-900 dark:text-white ml-1">{format(new Date(payment.createdAt), 'MMM dd, yyyy')}</span>
                  </div>
                  <div className="flex items-center">
                    <span className="font-medium text-gray-900 dark:text-white ml-1">Method: {payment.method}</span>
                  </div>
                </div>

                {/* Add more details or actions here if needed */}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-8 text-center">
          <DollarSign className="w-16 h-16 text-gray-400 mx-auto mb-4" />
          <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
            No payments found
          </h3>
          <p className="text-gray-600 dark:text-gray-400 mb-4">
            {searchTerm || statusFilter !== 'all'
              ? 'Try adjusting your search or filters'
              : 'Payments for your properties will appear here.'}
          </p>
        </div>
      )}
    </div>
  );
};

export default PaymentManagementPage; 