import React, { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { usePropertyStore } from "../../store/propertyStore";
import { useAuthStore } from "../../store/authStore";
import { useBookingStore } from "../../store/bookingStore";
import {
  MapPin,
  Home,
  Users,
  Bath,
  Star,
  Calendar,
  DollarSign,
  Heart,
} from "lucide-react";
import toast from "react-hot-toast";
import axios from "axios";
import { Property } from "../../types";

interface ApiResponse<T> {
  status: "success" | "error";
  data: T;
  message?: string;
}

interface PropertyResponse {
  property: Property;
}

const PropertyDetailPage: React.FC = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { fetchPropertyById, selectedProperty } = usePropertyStore();
  const { isAuthenticated, user } = useAuthStore();
  const { createBooking } = useBookingStore();
  const [isLoading, setIsLoading] = useState(true);
  const [selectedImage, setSelectedImage] = useState(0);
  const [showBookingForm, setShowBookingForm] = useState(false);
  const [bookingDates, setBookingDates] = useState({
    startDate: "",
    endDate: "",
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadProperty = async () => {
      if (!id) {
        setError("Property ID is missing");
        navigate("/properties");
        return;
      }

      try {
        setIsLoading(true);
        setError(null);

        // First try to fetch from the store
        await fetchPropertyById(id);

        // If no property in store, fetch from API
        if (!selectedProperty) {
          const response = await axios.get<ApiResponse<PropertyResponse>>(
            `/api/properties/${id}`
          );
          if (
            response.data?.status === "success" &&
            response.data?.data?.property
          ) {
            // Update the property store with the fetched data
            await fetchPropertyById(id);
          } else {
            throw new Error(
              response.data?.message || "No property data received"
            );
          }
        }
      } catch (error: any) {
        console.error("Error loading property:", error);
        const errorMessage =
          error.response?.data?.message ||
          error.message ||
          "Failed to load property details";
        setError(errorMessage);
        toast.error(errorMessage);
        navigate("/properties");
      } finally {
        setIsLoading(false);
      }
    };

    if (id) {
      loadProperty();
    }
  }, [id, fetchPropertyById, navigate, selectedProperty]);

  const handleBookingSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!isAuthenticated) {
      toast.error("Please login to book a property");
      return;
    }

    if (user?.role !== "tenant") {
      toast.error("Only tenants can book properties");
      return;
    }

    // Validate dates
    if (!bookingDates.startDate || !bookingDates.endDate) {
      toast.error("Please select both check-in and check-out dates");
      return;
    }

    const startDate = new Date(bookingDates.startDate);
    const endDate = new Date(bookingDates.endDate);
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // Check if dates are in the future
    if (startDate < today) {
      toast.error("Check-in date must be in the future");
      return;
    }

    // Check if end date is after start date
    if (endDate <= startDate) {
      toast.error("Check-out date must be after check-in date");
      return;
    }

    // Check if booking is within property availability
    if (!selectedProperty?.availabilityCalendar) {
      toast.error("Property availability information is not available");
      return;
    }

    // Check if property is available
    if (selectedProperty.status !== "available") {
      toast.error("Property is not available for booking");
      return;
    }

    // Check if all dates in the range are available
    const getDatesInRange = (start: Date, end: Date): Date[] => {
      const dates: Date[] = [];
      const currentDate = new Date(start);
      currentDate.setHours(0, 0, 0, 0);

      const endDate = new Date(end);
      endDate.setHours(0, 0, 0, 0);

      while (currentDate <= endDate) {
        dates.push(new Date(currentDate));
        currentDate.setDate(currentDate.getDate() + 1);
      }

      return dates;
    };

    // Helper to compare two dates without time
    const isSameDay = (date1: Date, date2: Date): boolean => {
      return (
        date1.getFullYear() === date2.getFullYear() &&
        date1.getMonth() === date2.getMonth() &&
        date1.getDate() === date2.getDate()
      );
    };

    // Main availability check
    const requestedDates = getDatesInRange(startDate, endDate);

    // Add these logs here:
    console.log(
      "Availability Calendar Data:",
      selectedProperty.availabilityCalendar
    );
    console.log("Requested Dates:", requestedDates);

    const isAvailable = requestedDates.every((reqDate) => {
      const matchingDate = selectedProperty.availabilityCalendar.find((entry) =>
        isSameDay(new Date(entry.date), reqDate)
      );
      return matchingDate?.isAvailable ?? false;
    });

    if (!isAvailable) {
      toast.error("Property is not available for the selected dates");
      return;
    }
    try {
      setIsSubmitting(true);
      setError(null);

      if (!selectedProperty._id) {
        throw new Error("Property ID is missing");
      }

      // Format dates to ISO string to ensure consistent timezone handling
      await createBooking({
        propertyId: selectedProperty._id,
        startDate: startDate.toISOString(),
        endDate: endDate.toISOString(),
      });

      toast.success("Booking request submitted successfully");
      setBookingDates({ startDate: "", endDate: "" });
      setShowBookingForm(false);
    } catch (error: any) {
      console.error("Booking error:", error);
      const errorMessage =
        error.response?.data?.message ||
        error.message ||
        "Failed to create booking";
      setError(errorMessage);
      toast.error(errorMessage);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleAddToWishlist = async () => {
    if (!isAuthenticated) {
      toast.error("Please login to save properties");
      return;
    }

    if (user?.role !== "tenant") {
      toast.error("Only tenants can add properties to wishlist");
      return;
    }

    try {
      const response = await axios.post<ApiResponse<any>>("/api/wishlist", {
        propertyId: id,
        userId: user.id,
      });

      if (response.data.status === "success") {
        toast.success("Added to wishlist");
      } else {
        throw new Error(response.data.message || "Failed to add to wishlist");
      }
    } catch (error: any) {
      console.error("Wishlist error:", error);
      const errorMessage =
        error.response?.data?.message ||
        error.message ||
        "Failed to add to wishlist";
      toast.error(errorMessage);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[70vh]">
        <div className="w-16 h-16 border-4 border-primary-600 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  if (error || !selectedProperty) {
    return (
      <div className="flex items-center justify-center min-h-[70vh]">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
            Error
          </h2>
          <p className="text-gray-600 dark:text-gray-300">
            {error || "Property not found"}
          </p>
          <button
            onClick={() => navigate("/properties")}
            className="mt-4 px-4 py-2 bg-primary-600 text-white rounded-md hover:bg-primary-700 transition-colors"
          >
            Back to Properties
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Property Images and Details */}
        <div className="lg:col-span-2 space-y-6">
          {/* Image Gallery */}
          <div className="space-y-4">
            <div className="relative h-[400px] rounded-lg overflow-hidden">
              <img
                src={
                  (selectedProperty.images || [])[selectedImage] ||
                  "/placeholder-property.jpg"
                }
                alt={selectedProperty.title || "Property Image"}
                className="w-full h-full object-cover"
                onError={(e) => {
                  e.currentTarget.src = "/placeholder-property.jpg";
                }}
              />
              <div className="absolute bottom-4 right-4 bg-white dark:bg-gray-800 px-3 py-1 rounded-full text-sm font-medium">
                {selectedImage + 1} /{" "}
                {(selectedProperty.images || []).length || 1}
              </div>
            </div>
            <div className="grid grid-cols-4 gap-4">
              {(selectedProperty.images || []).length > 0 ? (
                (selectedProperty.images || []).map((image, index) => (
                  <button
                    key={`image-${index}`}
                    onClick={() => setSelectedImage(index)}
                    className={`relative rounded-lg overflow-hidden h-24 ${
                      selectedImage === index ? "ring-2 ring-primary-600" : ""
                    }`}
                  >
                    <img
                      src={image || "/placeholder-property.jpg"}
                      alt={`View ${index + 1}`}
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        e.currentTarget.src = "/placeholder-property.jpg";
                      }}
                    />
                  </button>
                ))
              ) : (
                <div className="col-span-4 text-center py-8 text-gray-500 dark:text-gray-400">
                  No images available
                </div>
              )}
            </div>
          </div>

          {/* Property Details */}
          <div className="space-y-6">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
                {selectedProperty.title || "Untitled Property"}
              </h1>
              <div className="flex items-center text-gray-600 dark:text-gray-300">
                <MapPin size={18} className="mr-1" />
                <span>
                  {selectedProperty.address?.street || "N/A"},{" "}
                  {selectedProperty.address?.city || "N/A"},{" "}
                  {selectedProperty.address?.state || "N/A"}{" "}
                  {selectedProperty.address?.zipCode || "N/A"}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-4">
              <div className="flex items-center p-4 bg-gray-50 dark:bg-gray-800 rounded-lg">
                <Home
                  size={20}
                  className="text-primary-600 dark:text-primary-400 mr-3"
                />
                <div>
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    Area
                  </p>
                  <p className="font-medium text-gray-900 dark:text-white">
                    {selectedProperty.area
                      ? `${selectedProperty.area} sq ft`
                      : "N/A"}
                  </p>
                </div>
              </div>
              <div className="flex items-center p-4 bg-gray-50 dark:bg-gray-800 rounded-lg">
                <Users
                  size={20}
                  className="text-primary-600 dark:text-primary-400 mr-3"
                />
                <div>
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    Bedrooms
                  </p>
                  <p className="font-medium text-gray-900 dark:text-white">
                    {selectedProperty.bedrooms || "N/A"}
                  </p>
                </div>
              </div>
              <div className="flex items-center p-4 bg-gray-50 dark:bg-gray-800 rounded-lg">
                <Bath
                  size={20}
                  className="text-primary-600 dark:text-primary-400 mr-3"
                />
                <div>
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    Bathrooms
                  </p>
                  <p className="font-medium text-gray-900 dark:text-white">
                    {selectedProperty.bathrooms || "N/A"}
                  </p>
                </div>
              </div>
            </div>

            <div>
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
                Description
              </h2>
              <p className="text-gray-600 dark:text-gray-300 whitespace-pre-line">
                {selectedProperty.description || "No description available"}
              </p>
            </div>

            <div>
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
                Amenities
              </h2>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                {(selectedProperty.amenities || []).length > 0 ? (
                  (selectedProperty.amenities || []).map((amenity) => (
                    <div
                      key={`amenity-${amenity}`}
                      className="flex items-center p-3 bg-gray-50 dark:bg-gray-800 rounded-lg"
                    >
                      <div className="h-2 w-2 bg-primary-600 dark:bg-primary-400 rounded-full mr-2"></div>
                      <span className="text-gray-700 dark:text-gray-300">
                        {amenity}
                      </span>
                    </div>
                  ))
                ) : (
                  <div className="col-span-3 text-center py-4 text-gray-500 dark:text-gray-400">
                    No amenities listed
                  </div>
                )}
              </div>
            </div>

            {/* Reviews Section */}
            <div>
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
                Reviews
              </h2>
              {(selectedProperty.reviews || []).length > 0 ? (
                <div className="space-y-4">
                  {(selectedProperty.reviews || []).map((review) => (
                    <div
                      key={`review-${review.id}`}
                      className="bg-gray-50 dark:bg-gray-800 p-4 rounded-lg"
                    >
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center">
                          <div className="h-8 w-8 rounded-full bg-primary-100 dark:bg-primary-900/20 flex items-center justify-center">
                            <span className="text-primary-600 dark:text-primary-400 font-medium">
                              {(review.tenantName || "A")[0].toUpperCase()}
                            </span>
                          </div>
                          <div className="ml-3">
                            <p className="text-sm font-medium text-gray-900 dark:text-white">
                              {review.tenantName || "Anonymous"}
                            </p>
                            <p className="text-xs text-gray-500 dark:text-gray-400">
                              {review.createdAt
                                ? new Date(
                                    review.createdAt
                                  ).toLocaleDateString()
                                : "N/A"}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center">
                          <Star
                            size={16}
                            className="text-yellow-400 fill-yellow-400 mr-1"
                          />
                          <span className="text-sm font-medium text-gray-900 dark:text-white">
                            {review.rating || "N/A"}
                          </span>
                        </div>
                      </div>
                      <p className="text-gray-600 dark:text-gray-300">
                        {review.comment || "No comment provided"}
                      </p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-gray-500 dark:text-gray-400">
                  No reviews yet
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Booking Card */}
        <div className="lg:col-span-1">
          <div className="sticky top-24">
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <p className="text-2xl font-bold text-gray-900 dark:text-white">
                    ${selectedProperty.price || "N/A"}
                    <span className="text-sm font-normal text-gray-500 dark:text-gray-400">
                      /month
                    </span>
                  </p>
                  {selectedProperty.averageRating > 0 && (
                    <div className="flex items-center mt-1">
                      <Star
                        size={16}
                        className="text-yellow-400 fill-yellow-400 mr-1"
                      />
                      <span className="text-sm text-gray-600 dark:text-gray-300">
                        {selectedProperty.averageRating.toFixed(1)} (
                        {(selectedProperty.reviews || []).length} reviews)
                      </span>
                    </div>
                  )}
                </div>
                <button
                  className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-700"
                  onClick={handleAddToWishlist}
                >
                  <Heart
                    size={24}
                    className="text-gray-400 hover:text-red-500 transition-colors"
                  />
                </button>
              </div>

              {showBookingForm ? (
                <form onSubmit={handleBookingSubmit} className="space-y-4">
                  <div>
                    <label
                      htmlFor="startDate"
                      className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1"
                    >
                      Move-in Date
                    </label>
                    <input
                      type="date"
                      id="startDate"
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:ring-primary-500 focus:border-primary-500 dark:bg-gray-700 dark:text-white"
                      value={bookingDates.startDate}
                      onChange={(e) =>
                        setBookingDates({
                          ...bookingDates,
                          startDate: e.target.value,
                        })
                      }
                      required
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="endDate"
                      className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1"
                    >
                      Move-out Date
                    </label>
                    <input
                      type="date"
                      id="endDate"
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:ring-primary-500 focus:border-primary-500 dark:bg-gray-700 dark:text-white"
                      value={bookingDates.endDate}
                      onChange={(e) =>
                        setBookingDates({
                          ...bookingDates,
                          endDate: e.target.value,
                        })
                      }
                      required
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full bg-primary-600 hover:bg-primary-700 text-white py-2 px-4 rounded-md transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {isSubmitting ? "Submitting..." : "Submit Booking Request"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowBookingForm(false)}
                    className="w-full bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 py-2 px-4 rounded-md hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors duration-200"
                  >
                    Cancel
                  </button>
                </form>
              ) : (
                <button
                  onClick={() => setShowBookingForm(true)}
                  className="w-full flex items-center justify-center gap-2 bg-primary-600 hover:bg-primary-700 text-white py-3 px-4 rounded-md transition-colors duration-200"
                >
                  <Calendar size={20} />
                  <span>Book Now</span>
                </button>
              )}

              <div className="mt-6">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                  Landlord
                </h3>
                <div className="flex items-center">
                  <div className="h-12 w-12 rounded-full bg-primary-100 dark:bg-primary-900/20 flex items-center justify-center">
                    <span className="text-xl font-medium text-primary-600 dark:text-primary-400">
                      {(selectedProperty.landlordName || "L")[0].toUpperCase()}
                    </span>
                  </div>
                  <div className="ml-4">
                    <p className="text-sm font-medium text-gray-900 dark:text-white">
                      {selectedProperty.landlordName || "Landlord"}
                    </p>
                    <p className="text-sm text-gray-500 dark:text-gray-400">
                      Member since{" "}
                      {selectedProperty.createdAt
                        ? new Date(
                            selectedProperty.createdAt
                          ).toLocaleDateString()
                        : "N/A"}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PropertyDetailPage;
