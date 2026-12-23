// ---------------------------------------------
// src/contexts/ShipperLocationContext.js
// ---------------------------------------------
import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useRef,
} from "react";
import axios from "axios";
import { useAuth } from "../AuthContext";
import Toast from "../../components/common/Toast";
import { SHIPPER_API_BASE_URL as API_BASE_URL } from "../../config/api";

const ShipperLocationContext = createContext();
export const ShipperLocationProvider = ({ children }) => {
  const { token, user } = useAuth();

  const [location, setLocation] = useState(null);
  const [loading, setLoading] = useState(false);
  const locationRequestRef = useRef(null);

  // ---------------- TOAST HANDLER ----------------
  const showToast = useCallback((message, type = "info") => {
    if (Toast[type]) {
      Toast[type](message);
    } else {
      Toast.info(message);
    }
  }, []);

  // ---------------- FETCH CURRENT LOCATION (Silent) ----------------
  const fetchCurrentLocation = useCallback(async () => {
    if (!token) return;

    // Prevent duplicate requests when providers/pages mount together.
    if (locationRequestRef.current) return locationRequestRef.current;

    locationRequestRef.current = axios.get(`${API_BASE_URL}/current-location`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      .then((res) => {
        setLocation(res?.data?.data || null);
      })
      .catch(() => {
        // silent (no toast)
      })
      .finally(() => {
        locationRequestRef.current = null;
      });

    return locationRequestRef.current;
  }, [token]);

  // ---------------- UPDATE CURRENT LOCATION ----------------
  const updateLocation = async (locationData) => {
    if (!token) return { success: false };

    setLoading(true);
    try {
      const res = await axios.put(
        `${API_BASE_URL}/update-location`,
        locationData,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      setLocation(res?.data?.data || locationData);

      // showToast("Location updated successfully", "success");

      return { success: true };
    } catch (err) {
      

      showToast(
        err?.response?.data?.message || "Failed to update location",
        "error"
      );

      return { success: false };
    } finally {
      setLoading(false);
    }
  };

  // Location is fetched only when a screen explicitly requests it. This
  // provider is mounted app-wide, so fetching here adds a request to unrelated pages.
  useEffect(() => {
    if (!token || user?.role !== "shipper") {
      setLocation(null);
      locationRequestRef.current = null;
    }
  }, [token, user?.role]);

  // ---------------- CONTEXT PROVIDER ----------------
  return (
    <ShipperLocationContext.Provider
      value={{
        location,
        loading,
        fetchCurrentLocation,
        updateLocation,
      }}
    >
      {children}
    </ShipperLocationContext.Provider>
  );
};

export const useShipperLocation = () => useContext(ShipperLocationContext);
