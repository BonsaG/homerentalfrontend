import React from "react";

interface AnalyticsWidgetProps {
  label: string;
  value: number | string;
}

const AnalyticsWidget: React.FC<AnalyticsWidgetProps> = ({ label, value }) => {
  return (
    <div className="bg-white dark:bg-gray-800 p-5 rounded-lg shadow-md">
      <div className="text-gray-500 dark:text-gray-400 text-sm">{label}</div>
      <div className="text-2xl font-semibold text-gray-800 dark:text-white">
        {value}
      </div>
    </div>
  );
};

export default AnalyticsWidget;
