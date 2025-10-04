import { create } from 'zustand';
import { Property, PropertyStatus } from '../types';
import api, { handleApiError } from '../lib/axios';

interface ApiResponse<T> {
  status: 'success' | 'error';
  data: T;
  message?: string;
}

interface PropertyResponse {
  property: Property;
}

interface PropertyState {
  properties: Property[];
  filteredProperties: Property[];
  selectedProperty: Property | null;
  isLoading: boolean;
  loadingStates: {
    [key: string]: boolean;
  };
  error: string | null;
  
  // Actions
  fetchProperties: () => Promise<void>;
  fetchPropertyById: (id: string) => Promise<void>;
  createProperty: (property: Omit<Property, 'id' | 'createdAt' | 'updatedAt' | 'reviews' | 'averageRating'>) => Promise<void>;
  updateProperty: (id: string, property: Partial<Property>) => Promise<void>;
  deleteProperty: (id: string) => Promise<void>;
  
  // Filters
  filterProperties: (filters: PropertyFilters) => void;
  clearFilters: () => void;
}

interface PropertyFilters {
  location?: string;
  minPrice?: number;
  maxPrice?: number;
  bedrooms?: number;
  bathrooms?: number;
  amenities?: string[];
  status?: PropertyStatus;
}

export const usePropertyStore = create<PropertyState>((set, get) => ({
  properties: [],
  filteredProperties: [],
  selectedProperty: null,
  isLoading: false,
  loadingStates: {},
  error: null,
  
  fetchProperties: async () => {
    set({ isLoading: true, error: null });
    try {
      const response = await api.get<ApiResponse<{ properties: Property[] }>>('/properties');
      
      // Transform MongoDB _id to id
      const transformedProperties = response.data.data.properties.map(property => ({
        ...property,
        id: property._id || property.id
      }));
      
      set({ 
        properties: transformedProperties, 
        filteredProperties: transformedProperties,
        isLoading: false 
      });
    } catch (error) {
      const errorMessage = handleApiError(error);
      set({ 
        isLoading: false, 
        error: errorMessage
      });
      throw new Error(errorMessage);
    }
  },
  
  fetchPropertyById: async (id: string) => {
    set(state => ({ 
      loadingStates: { ...state.loadingStates, [id]: true },
      error: null 
    }));
    try {
      const response = await api.get<ApiResponse<PropertyResponse>>(`/properties/${id}`);
      set({ 
        selectedProperty: response.data.data.property,
        loadingStates: { ...get().loadingStates, [id]: false }
      });
    } catch (error) {
      const errorMessage = handleApiError(error);
      set(state => ({ 
        loadingStates: { ...state.loadingStates, [id]: false },
        error: errorMessage
      }));
      throw new Error(errorMessage);
    }
  },
  
  createProperty: async (property) => {
    set({ isLoading: true, error: null });
    try {
      // Optimistic update
      const optimisticProperty = {
        ...property,
        id: 'temp-' + Date.now(),
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        reviews: [],
        averageRating: 0
      };
      
      set(state => ({ 
        properties: [...state.properties, optimisticProperty],
        filteredProperties: [...state.filteredProperties, optimisticProperty]
      }));

      const response = await api.post<ApiResponse<PropertyResponse>>('/properties', {
        ...property,
        availabilityCalendar: property.availabilityCalendar || []
      });
      
      const newProperty = response.data.data.property;
      
      // Update with real data
      set(state => ({ 
        properties: state.properties.map(p => 
          p.id === optimisticProperty.id ? newProperty : p
        ),
        filteredProperties: state.filteredProperties.map(p => 
          p.id === optimisticProperty.id ? newProperty : p
        ),
        isLoading: false 
      }));
    } catch (error) {
      const errorMessage = handleApiError(error);
      // Revert optimistic update
      set(state => ({ 
        properties: state.properties.filter(p => !p.id.startsWith('temp-')),
        filteredProperties: state.filteredProperties.filter(p => !p.id.startsWith('temp-')),
        isLoading: false,
        error: errorMessage
      }));
      throw new Error(errorMessage);
    }
  },
  
  updateProperty: async (id, propertyUpdate) => {
    set(state => ({ 
      loadingStates: { ...state.loadingStates, [id]: true },
      error: null 
    }));
    try {
      // Optimistic update
      set(state => {
        if (!state.selectedProperty) return state;
        const updatedProperty = { ...state.selectedProperty, ...propertyUpdate } as Property;
        return {
          properties: state.properties.map(p => 
            p.id === id ? updatedProperty : p
          ),
          filteredProperties: state.filteredProperties.map(p => 
            p.id === id ? updatedProperty : p
          ),
          selectedProperty: state.selectedProperty?.id === id ? updatedProperty : state.selectedProperty
        };
      });

      const response = await api.put<ApiResponse<PropertyResponse>>(`/properties/${id}`, {
        ...propertyUpdate,
        availabilityCalendar: propertyUpdate.availabilityCalendar || []
      });
      
      const updatedProperty = response.data.data.property;
      
      // Update with real data
      set(state => ({
        properties: state.properties.map(p => 
          p.id === id ? updatedProperty : p
        ),
        filteredProperties: state.filteredProperties.map(p => 
          p.id === id ? updatedProperty : p
        ),
        selectedProperty: state.selectedProperty?.id === id ? updatedProperty : state.selectedProperty,
        loadingStates: { ...state.loadingStates, [id]: false }
      }));
    } catch (error) {
      const errorMessage = handleApiError(error);
      // Revert optimistic update
      set(state => ({
        loadingStates: { ...state.loadingStates, [id]: false },
        error: errorMessage
      }));
      throw new Error(errorMessage);
    }
  },
  
  deleteProperty: async (id) => {
    set(state => ({ 
      loadingStates: { ...state.loadingStates, [id]: true },
      error: null 
    }));
    try {
      // Optimistic update
      set(state => ({
        properties: state.properties.filter(p => p.id !== id),
        filteredProperties: state.filteredProperties.filter(p => p.id !== id),
        selectedProperty: state.selectedProperty?.id === id ? null : state.selectedProperty
      }));

      await api.delete(`/properties/${id}`);
      
      set(state => ({
        loadingStates: { ...state.loadingStates, [id]: false }
      }));
    } catch (error) {
      const errorMessage = handleApiError(error);
      // Revert optimistic update
      set(state => ({
        loadingStates: { ...state.loadingStates, [id]: false },
        error: errorMessage
      }));
      throw new Error(errorMessage);
    }
  },
  
  filterProperties: (filters) => {
    const { properties } = get();
    
    let filtered = [...properties];
    
    if (filters.location) {
      const location = filters.location.toLowerCase();
      filtered = filtered.filter(
        p => p.address.city.toLowerCase().includes(location) || 
        p.address.state.toLowerCase().includes(location) ||
        p.address.country.toLowerCase().includes(location) ||
        p.address.zipCode.includes(filters.location!)
      );
    }
    
    if (filters.minPrice !== undefined) {
      filtered = filtered.filter(p => p.price >= filters.minPrice!);
    }
    
    if (filters.maxPrice !== undefined) {
      filtered = filtered.filter(p => p.price <= filters.maxPrice!);
    }
    
    if (filters.bedrooms !== undefined) {
      filtered = filtered.filter(p => p.bedrooms >= filters.bedrooms!);
    }
    
    if (filters.bathrooms !== undefined) {
      filtered = filtered.filter(p => p.bathrooms >= filters.bathrooms!);
    }
    
    if (filters.amenities && filters.amenities.length > 0) {
      filtered = filtered.filter(p => 
        filters.amenities!.every(amenity => p.amenities.includes(amenity))
      );
    }
    
    if (filters.status) {
      filtered = filtered.filter(p => p.status === filters.status);
    }
    
    set({ filteredProperties: filtered });
  },
  
  clearFilters: () => {
    set(state => ({ filteredProperties: state.properties }));
  },
}));