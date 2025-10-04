import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { usePropertyStore } from "../../store/propertyStore";
import { useAuthStore } from "../../store/authStore";
import { toast } from "react-hot-toast";
import { Loader2 } from "lucide-react";
import BookingCalendar from "../../components/Calendar/BookingCalendar";
import type { Property, PropertyStatus } from "../../types";
import {
  Building2,
  MapPin,
  DollarSign,
  Home,
  Users,
  Bath,
  Plus,
} from "lucide-react";
import axios from "axios";

interface UploadResponse {
  status: "success" | "error";
  data: {
    urls: string[];
  };
  message?: string;
}

const propertySchema = z.object({
  title: z.string().min(1, "Title is required"),
  description: z.string().min(1, "Description is required"),
  price: z.number().min(0, "Price must be positive"),
  bedrooms: z.number().min(1, "At least 1 bedroom required"),
  bathrooms: z.number().min(1, "At least 1 bathroom required"),
  area: z.number().min(1, "Area must be positive"),
  address: z.object({
    street: z.string().min(1, "Street is required"),
    city: z.string().min(1, "City is required"),
    state: z.string().min(1, "State is required"),
    zipCode: z.string().min(1, "ZIP code is required"),
    country: z.string().min(1, "Country is required"),
  }),
  amenities: z.array(z.string()),
  images: z.array(z.string()).min(1, "At least one image is required"),
  minStay: z.number().min(1, "Minimum stay must be at least 1 day"),
  maxStay: z.number().min(1, "Maximum stay must be at least 1 day"),
  availabilityCalendar: z
    .array(
      z.object({
        date: z.string(),
        isAvailable: z.boolean(),
      })
    )
    .optional(),
});

type PropertyFormData = z.infer<typeof propertySchema>;

const AddPropertyPage: React.FC = () => {
  const navigate = useNavigate();
  const { createProperty } = usePropertyStore();
  const { user } = useAuthStore();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [selectedDates, setSelectedDates] = useState<
    { startDate: Date; endDate: Date }[]
  >([]);

  const form = useForm<PropertyFormData>({
    resolver: zodResolver(propertySchema),
    defaultValues: {
      title: "",
      description: "",
      price: 0,
      bedrooms: 1,
      bathrooms: 1,
      area: 0,
      address: {
        street: "",
        city: "",
        state: "",
        zipCode: "",
        country: "",
      },
      amenities: [],
      images: [],
      minStay: 1,
      maxStay: 30,
      availabilityCalendar: [],
    },
  });

  const amenitiesList = [
    "WiFi",
    "Air Conditioning",
    "Heating",
    "Kitchen",
    "Washer/Dryer",
    "Parking",
    "Gym",
    "Swimming Pool",
    "Balcony",
    "Garden",
    "Fireplace",
    "TV",
    "Dishwasher",
    "Pet Friendly",
  ];

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;

    const { token, isAuthenticated } = useAuthStore.getState();
    console.log("Auth state:", { token, isAuthenticated }); // Debug log

    if (!isAuthenticated || !token) {
      toast.error("Please log in to upload images");
      return;
    }

    setIsSubmitting(true);
    try {
      const formData = new FormData();
      Array.from(files).forEach((file) => {
        formData.append("images", file);
      });

      // Debug log for request headers
      const headers = {
        "Content-Type": "multipart/form-data",
        Authorization: `Bearer ${token}`,
      };
      console.log("Request headers:", headers);

      const response = await axios.post<UploadResponse>(
        "http://localhost:5000/api/upload/images",
        formData,
        {
          headers: headers,
        }
      );

      // Convert relative URLs to absolute URLs
      const imageUrls = response.data.data.urls.map(
        (url) => `http://localhost:5000${url}`
      );

      form.setValue("images", imageUrls);
      toast.success("Images uploaded successfully");
    } catch (error) {
      console.error("Full error object:", error); // Debug log
      if (error instanceof Error) {
        toast.error(error.message);
      } else {
        toast.error("Failed to upload images");
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const onSubmit = async (data: PropertyFormData) => {
    if (!user) {
      toast.error("You must be logged in to add a property");
      return;
    }

    if (form.watch("images").length === 0) {
      toast.error("Please upload at least one image");
      return;
    }

    try {
      setIsSubmitting(true);

      // SIMPLIFIED: Flatten all selected date ranges into a single array of available dates
      let availabilityCalendar: { date: string; isAvailable: boolean }[] = [];
      selectedDates.forEach(({ startDate, endDate }) => {
        let current = new Date(startDate);
        current.setHours(0, 0, 0, 0);
        const end = new Date(endDate);
        end.setHours(0, 0, 0, 0);
        while (current <= end) {
          availabilityCalendar.push({
            date: current.toISOString(),
            isAvailable: true,
          });
          current.setDate(current.getDate() + 1);
        }
      });

      const propertyData: Omit<
        Property,
        "id" | "createdAt" | "updatedAt" | "reviews" | "averageRating"
      > = {
        ...data,
        images: form.watch("images"),
        landlordId: user.id,
        landlordName: user.firstName,
        status: "available" as PropertyStatus,
        availabilityCalendar,
      };

      await createProperty(propertyData);
      toast.success("Property created successfully!");
      navigate("/landlord/properties");
    } catch (error: any) {
      console.error("Error creating property:", error);
      toast.error(error.response?.data?.message || "Failed to create property");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleAvailabilitySave = (
    ranges: { startDate: Date; endDate: Date }[]
  ) => {
    setSelectedDates(ranges);
  };

  return (
    <div className="max-w-4xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
          Add New Property
        </h1>
      </div>

      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
            Basic Information
          </h2>

          <div className="space-y-4">
            {/* Title */}
            <div>
              <label
                htmlFor="title"
                className="block text-sm font-medium text-gray-700 dark:text-gray-300"
              >
                Property Title
              </label>
              <div className="mt-1 relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Building2 className="h-5 w-5 text-gray-400" />
                </div>
                <input
                  type="text"
                  id="title"
                  className="block w-full pl-10 pr-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:ring-primary-500 focus:border-primary-500 dark:bg-gray-700 dark:text-white sm:text-sm"
                  placeholder="Enter property title"
                  {...form.register("title")}
                />
              </div>
              {form.formState.errors.title && (
                <p className="mt-1 text-sm text-red-600">
                  {form.formState.errors.title.message}
                </p>
              )}
            </div>

            {/* Description */}
            <div>
              <label
                htmlFor="description"
                className="block text-sm font-medium text-gray-700 dark:text-gray-300"
              >
                Description
              </label>
              <div className="mt-1">
                <textarea
                  id="description"
                  rows={4}
                  className="block w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:ring-primary-500 focus:border-primary-500 dark:bg-gray-700 dark:text-white sm:text-sm"
                  placeholder="Describe your property"
                  {...form.register("description")}
                />
              </div>
              {form.formState.errors.description && (
                <p className="mt-1 text-sm text-red-600">
                  {form.formState.errors.description.message}
                </p>
              )}
            </div>

            {/* Price, Bedrooms, Bathrooms, Area */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div>
                <label
                  htmlFor="price"
                  className="block text-sm font-medium text-gray-700 dark:text-gray-300"
                >
                  Monthly Rent
                </label>
                <div className="mt-1 relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <DollarSign className="h-5 w-5 text-gray-400" />
                  </div>
                  <input
                    type="number"
                    id="price"
                    className="block w-full pl-10 pr-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:ring-primary-500 focus:border-primary-500 dark:bg-gray-700 dark:text-white sm:text-sm"
                    placeholder="0"
                    {...form.register("price", { valueAsNumber: true })}
                  />
                </div>
                {form.formState.errors.price && (
                  <p className="mt-1 text-sm text-red-600">
                    {form.formState.errors.price.message}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="bedrooms"
                  className="block text-sm font-medium text-gray-700 dark:text-gray-300"
                >
                  Bedrooms
                </label>
                <div className="mt-1 relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <Users className="h-5 w-5 text-gray-400" />
                  </div>
                  <input
                    type="number"
                    id="bedrooms"
                    className="block w-full pl-10 pr-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:ring-primary-500 focus:border-primary-500 dark:bg-gray-700 dark:text-white sm:text-sm"
                    placeholder="0"
                    {...form.register("bedrooms", { valueAsNumber: true })}
                  />
                </div>
                {form.formState.errors.bedrooms && (
                  <p className="mt-1 text-sm text-red-600">
                    {form.formState.errors.bedrooms.message}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="bathrooms"
                  className="block text-sm font-medium text-gray-700 dark:text-gray-300"
                >
                  Bathrooms
                </label>
                <div className="mt-1 relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <Bath className="h-5 w-5 text-gray-400" />
                  </div>
                  <input
                    type="number"
                    id="bathrooms"
                    className="block w-full pl-10 pr-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:ring-primary-500 focus:border-primary-500 dark:bg-gray-700 dark:text-white sm:text-sm"
                    placeholder="0"
                    step="0.5"
                    {...form.register("bathrooms", { valueAsNumber: true })}
                  />
                </div>
                {form.formState.errors.bathrooms && (
                  <p className="mt-1 text-sm text-red-600">
                    {form.formState.errors.bathrooms.message}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="area"
                  className="block text-sm font-medium text-gray-700 dark:text-gray-300"
                >
                  Area (sq ft)
                </label>
                <div className="mt-1 relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <Home className="h-5 w-5 text-gray-400" />
                  </div>
                  <input
                    type="number"
                    id="area"
                    className="block w-full pl-10 pr-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:ring-primary-500 focus:border-primary-500 dark:bg-gray-700 dark:text-white sm:text-sm"
                    placeholder="0"
                    {...form.register("area", { valueAsNumber: true })}
                  />
                </div>
                {form.formState.errors.area && (
                  <p className="mt-1 text-sm text-red-600">
                    {form.formState.errors.area.message}
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Address */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
            Location
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="street"
                className="block text-sm font-medium text-gray-700 dark:text-gray-300"
              >
                Street Address
              </label>
              <div className="mt-1 relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <MapPin className="h-5 w-5 text-gray-400" />
                </div>
                <input
                  type="text"
                  id="street"
                  className="block w-full pl-10 pr-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:ring-primary-500 focus:border-primary-500 dark:bg-gray-700 dark:text-white sm:text-sm"
                  placeholder="Enter street address"
                  {...form.register("address.street")}
                />
              </div>
              {form.formState.errors.address?.street && (
                <p className="mt-1 text-sm text-red-600">
                  {form.formState.errors.address.street.message}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="city"
                className="block text-sm font-medium text-gray-700 dark:text-gray-300"
              >
                City
              </label>
              <input
                type="text"
                id="city"
                className="mt-1 block w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:ring-primary-500 focus:border-primary-500 dark:bg-gray-700 dark:text-white sm:text-sm"
                placeholder="Enter city"
                {...form.register("address.city")}
              />
              {form.formState.errors.address?.city && (
                <p className="mt-1 text-sm text-red-600">
                  {form.formState.errors.address.city.message}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="state"
                className="block text-sm font-medium text-gray-700 dark:text-gray-300"
              >
                State
              </label>
              <input
                type="text"
                id="state"
                className="mt-1 block w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:ring-primary-500 focus:border-primary-500 dark:bg-gray-700 dark:text-white sm:text-sm"
                placeholder="Enter state"
                {...form.register("address.state")}
              />
              {form.formState.errors.address?.state && (
                <p className="mt-1 text-sm text-red-600">
                  {form.formState.errors.address.state.message}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="zipCode"
                className="block text-sm font-medium text-gray-700 dark:text-gray-300"
              >
                ZIP Code
              </label>
              <input
                type="text"
                id="zipCode"
                className="mt-1 block w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:ring-primary-500 focus:border-primary-500 dark:bg-gray-700 dark:text-white sm:text-sm"
                placeholder="Enter ZIP code"
                {...form.register("address.zipCode")}
              />
              {form.formState.errors.address?.zipCode && (
                <p className="mt-1 text-sm text-red-600">
                  {form.formState.errors.address.zipCode.message}
                </p>
              )}
            </div>

            <div className="md:col-span-2">
              <label
                htmlFor="country"
                className="block text-sm font-medium text-gray-700 dark:text-gray-300"
              >
                Country
              </label>
              <input
                type="text"
                id="country"
                className="mt-1 block w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:ring-primary-500 focus:border-primary-500 dark:bg-gray-700 dark:text-white sm:text-sm"
                placeholder="Enter country"
                {...form.register("address.country")}
              />
              {form.formState.errors.address?.country && (
                <p className="mt-1 text-sm text-red-600">
                  {form.formState.errors.address.country.message}
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Amenities */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
            Amenities
          </h2>

          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {amenitiesList.map((amenity) => (
              <label key={amenity} className="inline-flex items-center">
                <input
                  type="checkbox"
                  value={amenity}
                  {...form.register("amenities")}
                  className="rounded border-gray-300 text-primary-600 shadow-sm focus:border-primary-500 focus:ring focus:ring-primary-500 focus:ring-opacity-50"
                />
                <span className="ml-2 text-sm text-gray-700 dark:text-gray-300">
                  {amenity}
                </span>
              </label>
            ))}
          </div>
          {form.formState.errors.amenities && (
            <p className="mt-2 text-sm text-red-600">
              {form.formState.errors.amenities.message}
            </p>
          )}
        </div>

        {/* Images */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
            Property Images
          </h2>

          <div className="space-y-4">
            <div className="flex items-center justify-center px-6 pt-5 pb-6 border-2 border-gray-300 dark:border-gray-600 border-dashed rounded-lg">
              <div className="space-y-1 text-center">
                <Plus className="mx-auto h-12 w-12 text-gray-400" />
                <div className="flex text-sm text-gray-600 dark:text-gray-400">
                  <label
                    htmlFor="images"
                    className="relative cursor-pointer bg-white dark:bg-gray-800 rounded-md font-medium text-primary-600 dark:text-primary-400 hover:text-primary-500 focus-within:outline-none focus-within:ring-2 focus-within:ring-offset-2 focus-within:ring-primary-500"
                  >
                    <span>Upload images</span>
                    <input
                      id="images"
                      type="file"
                      className="sr-only"
                      multiple
                      accept="image/*"
                      onChange={handleImageUpload}
                    />
                  </label>
                  <p className="pl-1">or drag and drop</p>
                </div>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  PNG, JPG, GIF up to 10MB each
                </p>
              </div>
            </div>

            {/* Preview Images */}
            {form.watch("images").length > 0 && (
              <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mt-4">
                {form.watch("images").map((image, index) => (
                  <div
                    key={index}
                    className="relative rounded-lg overflow-hidden"
                  >
                    <img
                      src={image}
                      alt={`Preview ${index + 1}`}
                      className="w-full h-48 object-cover"
                    />
                  </div>
                ))}
              </div>
            )}
            {form.formState.errors.images && (
              <p className="mt-2 text-sm text-red-600">
                {form.formState.errors.images.message}
              </p>
            )}
          </div>
        </div>

        {/* Add Availability Calendar */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
            Set Initial Availability
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Minimum Stay (days)
              </label>
              <input
                type="number"
                {...form.register("minStay", { valueAsNumber: true })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-800 dark:border-gray-600 dark:text-white"
                min={1}
              />
              {form.formState.errors.minStay && (
                <p className="mt-1 text-sm text-red-600 dark:text-red-400">
                  {form.formState.errors.minStay.message}
                </p>
              )}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Maximum Stay (days)
              </label>
              <input
                type="number"
                {...form.register("maxStay", { valueAsNumber: true })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-800 dark:border-gray-600 dark:text-white"
                min={1}
              />
              {form.formState.errors.maxStay && (
                <p className="mt-1 text-sm text-red-600 dark:text-red-400">
                  {form.formState.errors.maxStay.message}
                </p>
              )}
            </div>
          </div>
          <div className="mt-4">
            <BookingCalendar
              propertyId="new"
              onSave={handleAvailabilitySave}
              minStay={form.watch("minStay")}
              maxStay={form.watch("maxStay")}
            />
          </div>
        </div>

        {/* Submit Button */}
        <div className="flex justify-end space-x-4">
          <button
            type="button"
            onClick={() => navigate("/landlord/properties")}
            className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm text-sm font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            className="px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-primary-600 hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500 disabled:opacity-50 disabled:cursor-not-allowed inline-flex items-center"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="animate-spin -ml-1 mr-2 h-4 w-4" />
                Creating Property...
              </>
            ) : (
              "Create Property"
            )}
          </button>
        </div>
      </form>
    </div>
  );
};

export default AddPropertyPage;
