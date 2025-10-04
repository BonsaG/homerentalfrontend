import React, { useState, useEffect } from "react";
import { DateRange, RangeKeyDict } from "react-date-range";
import "react-date-range/dist/styles.css";
import "react-date-range/dist/theme/default.css";
import {
  addDays,
  eachDayOfInterval,
  isBefore,
  differenceInDays,
  format,
} from "date-fns";
import axios from "axios";
import toast from "react-hot-toast";

interface AvailabilityResponse {
  status: "success" | "error";
  data: {
    availabilityCalendar: Array<{
      date: string;
      isAvailable: boolean;
    }>;
  };
}

interface BookingCalendarProps {
  propertyId: string;
  minStay?: number;
  maxStay?: number;
  initialAvailability?: Array<{ date: string; isAvailable: boolean }>;
  onSave: (ranges: { startDate: Date; endDate: Date }[]) => void;
}

const BookingCalendar: React.FC<BookingCalendarProps> = ({
  propertyId,
  minStay = 1,
  maxStay = 365,
  initialAvailability = [],
  onSave,
}) => {
  const [ranges, setRanges] = useState([
    {
      startDate: new Date(),
      endDate: addDays(new Date(), 1),
      key: "selection" as const,
    },
  ]);

  const [availabilityCalendar, setAvailabilityCalendar] = useState<
    Array<{ date: Date; isAvailable: boolean }>
  >([]);

  useEffect(() => {
    // Initialize with initial availability if provided
    if (initialAvailability.length > 0) {
      const dates = initialAvailability.map((item) => ({
        date: new Date(item.date),
        isAvailable: item.isAvailable,
      }));
      setAvailabilityCalendar(dates);
    } else if (propertyId && propertyId !== "new") {
      // Fetch current availability when component mounts
      const fetchAvailability = async () => {
        try {
          const response = await axios.get<AvailabilityResponse>(
            `/api/properties/${propertyId}/availability`
          );
          if (response.data.status === "success") {
            const dates = response.data.data.availabilityCalendar.map(
              (item) => ({
                date: new Date(item.date),
                isAvailable: item.isAvailable,
              })
            );
            setAvailabilityCalendar(dates);
          }
        } catch (error) {
          console.error("Error fetching availability:", error);
          toast.error("Failed to load availability calendar");
        }
      };

      fetchAvailability();
    }
  }, [propertyId, initialAvailability]);

  const handleSave = async () => {
    try {
      const selectedRange = ranges[0];

      // Validate dates are in the future
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      if (isBefore(selectedRange.startDate, today)) {
        toast.error("Start date must be in the future");
        return;
      }

      // Validate stay duration
      const stayDuration = differenceInDays(
        selectedRange.endDate,
        selectedRange.startDate
      );
      if (stayDuration < minStay) {
        toast.error(`Minimum stay duration is ${minStay} days`);
        return;
      }
      if (stayDuration > maxStay) {
        toast.error(`Maximum stay duration is ${maxStay} days`);
        return;
      }

      const dates = eachDayOfInterval({
        start: selectedRange.startDate,
        end: selectedRange.endDate,
      });

      // Create availability calendar entries
      const availabilityData = dates.map((date) => ({
        date: date.toISOString(),
        isAvailable: true,
      }));

      // Save to backend
      const response = await axios.post<AvailabilityResponse>(
        "/api/landlord/availability",
        {
          propertyId,
          availability: availabilityData,
        }
      );

      if (response.data.status === "success") {
        toast.success("Availability updated successfully");
        // Update local state
        setAvailabilityCalendar((prev) => [
          ...prev.filter((item) => {
            const itemDate = new Date(item.date);
            return (
              itemDate < selectedRange.startDate ||
              itemDate > selectedRange.endDate
            );
          }),
          ...availabilityData.map((item) => ({
            date: new Date(item.date),
            isAvailable: item.isAvailable,
          })),
        ]);
        onSave(ranges);
      }
    } catch (error: any) {
      console.error("Error saving availability:", error);
      toast.error(
        error.response?.data?.message || "Failed to update availability"
      );
    }
  };

  const handleRangeChange = (item: RangeKeyDict) => {
    if (item.selection.startDate && item.selection.endDate) {
      // Validate stay duration
      const stayDuration = differenceInDays(
        item.selection.endDate,
        item.selection.startDate
      );
      if (stayDuration < minStay) {
        toast.error(`Minimum stay duration is ${minStay} days`);
        return;
      }
      if (stayDuration > maxStay) {
        toast.error(`Maximum stay duration is ${maxStay} days`);
        return;
      }

      setRanges([
        {
          startDate: item.selection.startDate,
          endDate: item.selection.endDate,
          key: "selection" as const,
        },
      ]);
    }
  };

  return (
    <div className="space-y-4 p-4">
      <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
        Set Availability
      </h2>
      <div className="text-sm text-gray-600 dark:text-gray-400 mb-4">
        <p>
          • Minimum stay: {minStay} day{minStay !== 1 ? "s" : ""}
        </p>
        <p>• Maximum stay: {maxStay} days</p>
      </div>
      <DateRange
        editableDateInputs
        onChange={handleRangeChange}
        moveRangeOnFirstSelection={false}
        ranges={ranges}
        minDate={new Date()}
        rangeColors={["#3B82F6"]}
        months={1}
        direction="horizontal"
        className="calendar-container"
      />
      <div className="mt-4">
        <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
          Current Availability
        </h3>
        <div className="grid grid-cols-7 gap-2">
          {availabilityCalendar.map((item, index) => (
            <div
              key={index}
              className={`p-2 text-center rounded text-sm ${
                item.isAvailable
                  ? "bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400"
                  : "bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400"
              }`}
            >
              {format(new Date(item.date), "MMM d")}
            </div>
          ))}
        </div>
      </div>
      <button
        className="w-full bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700 transition-colors duration-200"
        onClick={handleSave}
      >
        Save Availability
      </button>
    </div>
  );
};

export default BookingCalendar;
