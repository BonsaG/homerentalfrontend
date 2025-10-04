import React from "react";
import BookingCalendar from "../../components/Calendar/BookingCalendar";
import toast from "react-hot-toast";
import axios from "axios";

const AvailabilityPage: React.FC = () => {
  const handleSave = (ranges: { startDate: Date; endDate: Date }[]) => {
    // Handle the saved date ranges here
    console.log('Saved ranges:', ranges);
  };

  return (
    <div className="max-w-2xl mx-auto p-6">
      <BookingCalendar propertyId={""} onSave={handleSave} />
    </div>
  );
};

export default AvailabilityPage;
