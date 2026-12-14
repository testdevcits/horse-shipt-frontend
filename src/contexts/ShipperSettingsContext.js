// ---------------------------------------------
// src/contexts/ShipperSettingsContext.js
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
import { useAuth } from "./AuthContext";
import { SHIPPER_API_BASE_URL as API_BASE_URL } from "../config/api";
import Toast from "../components/common/Toast"; // ✅ correct usage

// ---------------------------------------------
// Context setup
// ---------------------------------------------
const ShipperSettingsContext = createContext();
// ---------------------------------------------
// Provider Component
// ---------------------------------------------
export const ShipperSettingsProvider = ({ children }) => {
  const { token, user } = useAuth();

  const [settings, setSettings] = useState({
    notifications: {
      quote: { email: false, sms: false },
      opportunity: { email: false, sms: false },
      message: { email: false, sms: false },
      question: { email: false, sms: false },
      review: { email: false, sms: false },
      shipment: { email: false, sms: false },
    },
  });

  const [loading, setLoading] = useState(false);
  const [fetched, setFetched] = useState(false);
  const fetchInFlight = useRef(null);

  // ---------------- TOAST HANDLER ----------------
  const showToast = (message, type = "info") => {
    if (Toast[type]) {
      Toast[type](message);
    } else {
      Toast.info(message);
    }
  };

  // ---------------- FETCH SETTINGS ----------------
  const fetchSettings = useCallback(async () => {
    if (!token || fetched) return;
    if (fetchInFlight.current) return fetchInFlight.current;

    setLoading(true);
    fetchInFlight.current = axios
      .get(`${API_BASE_URL}/settings`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      .then((res) => {
        setSettings(res?.data?.data || {});
        setFetched(true);
      })
      .catch((err) => {
        showToast(
          err?.response?.data?.message || "Failed to fetch settings",
          "error"
        );
      })
      .finally(() => {
        setLoading(false);
        fetchInFlight.current = null;
      });

    return fetchInFlight.current;
  }, [token, fetched]);

  // ---------------- FETCH SETTINGS BY ID ----------------
  const fetchSettingsById = async (shipperId) => {
    if (!token || !shipperId) return;

    setLoading(true);
    try {
      const res = await axios.get(`${API_BASE_URL}/settings/${shipperId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      setSettings(res?.data?.data || {});
      showToast("Settings fetched successfully", "success");

      return { success: true, data: res?.data?.data };
    } catch (err) {
      

      showToast(
        err?.response?.data?.message ||
          "Failed to fetch shipper settings by ID",
        "error"
      );

      return { success: false };
    } finally {
      setLoading(false);
    }
  };

  // ---------------- UPDATE SETTINGS ----------------
  const updateSettings = async (updatedData) => {
    if (!token) {
      showToast("Unauthorized. Please log in again.", "error");
      return { success: false };
    }

    setLoading(true);
    try {
      const res = await axios.post(
        `${API_BASE_URL}/settings/update-notifications`,
        updatedData,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      setSettings(res?.data?.data || updatedData);

      showToast("Settings updated successfully", "success");
      return { success: true };
    } catch (err) {
      

      showToast(
        err?.response?.data?.message || "Failed to update settings",
        "error"
      );

      return { success: false };
    } finally {
      setLoading(false);
    }
  };

  // ---------------- AUTO FETCH ----------------
  useEffect(() => {
    if (token && user?.role === "shipper") {
      fetchSettings();
    } else {
      setSettings(null);
      setFetched(false);
      fetchInFlight.current = null;
    }
  }, [token, user, fetchSettings]);

  // ---------------- CONTEXT VALUE ----------------
  return (
    <ShipperSettingsContext.Provider
      value={{
        settings,
        loading,
        fetchSettings,
        fetchSettingsById,
        updateSettings,
      }}
    >
      {children}
    </ShipperSettingsContext.Provider>
  );
};

// ---------------------------------------------
// Custom Hook
// ---------------------------------------------
export const useShipperSettings = () => useContext(ShipperSettingsContext);
