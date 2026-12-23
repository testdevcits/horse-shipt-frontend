import React, {
  createContext,
  useContext,
  useState,
  useCallback,
  useEffect,
  useRef,
} from "react";
import axios from "axios";
import { useAuth } from "../AuthContext";
import Toast from "../../components/common/Toast";
import { socket } from "../../services/socket";
import { API_BASE_URL } from "../../config/api";

const ShipperQuoteContext = createContext();
const mergeQuote = (current = {}, incoming = {}) => {
  if (!incoming?._id) return current;

  const merged = { ...current, ...incoming };
  const currentShipment = current.shipment;
  const incomingShipment = incoming.shipment;

  if (
    currentShipment &&
    typeof currentShipment === "object" &&
    incomingShipment
  ) {
    if (typeof incomingShipment === "string") {
      merged.shipment = currentShipment;
    } else {
      merged.shipment = {
        ...currentShipment,
        ...incomingShipment,
        horses: Array.isArray(incomingShipment.horses)
          ? incomingShipment.horses
          : currentShipment.horses,
      };
    }
  }

  return merged;
};

export const ShipperQuoteProvider = ({ children }) => {
  const { token, user, isShipper } = useAuth();

  const [quotes, setQuotes] = useState([]);
  const [acceptedQuote] = useState(null);
  const [loading, setLoading] = useState(false);
  const quotesRequestRef = useRef(false);
  const quotesRef = useRef(quotes);

  useEffect(() => {
    quotesRef.current = quotes;
  }, [quotes]);

  // ---------------- ADD QUOTE ----------------
  const addQuote = async (data) => {
    if (!token) {
      Toast.error("Your session has expired. Please log in again.");
      return { success: false, message: "Missing auth token" };
    }

    setLoading(true);
    try {
      const isFormData = data instanceof FormData;
      const res = await axios.post(`${API_BASE_URL}/shipper/quotes/add`, data, {
        headers: {
          Authorization: `Bearer ${token}`,
          ...(isFormData ? {} : { "Content-Type": "application/json" }),
        },
      });

      Toast.success("Quote sent successfully");
      return { success: true, data: res.data.quote };
    } catch (err) {
      const status = err.response?.status;
      const message = status === 413
        ? "The contract could not be uploaded because the request is too large. The maximum contract size is 18 MB. Please compress the PDF or choose a smaller file and try again."
        : err.response?.data?.message || err.message || "Failed to send quote";
      Toast.error(message);
      return {
        success: false,
        message,
        needsStripeAccount: Boolean(err.response?.data?.needsStripeAccount),
      };
    } finally {
      setLoading(false);
    }
  };

  // ---------------- GET MY QUOTES ----------------
  const getMyQuotes = useCallback(async () => {
    if (!token) return [];
    if (quotesRequestRef.current) return quotesRef.current;

    quotesRequestRef.current = true;
    setLoading(true);
    try {
      const res = await axios.get(`${API_BASE_URL}/shipper/quotes/mq`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setQuotes(res.data.quotes || []);
      return res.data.quotes || [];
    } catch (err) {
      Toast.error(
        err.response?.data?.message || err.message || "Failed to fetch quotes"
      );
      return [];
    } finally {
      quotesRequestRef.current = false;
      setLoading(false);
    }
  }, [token]);

  // ---------------- CANCEL QUOTE ----------------
  const cancelQuote = async (quoteId) => {
    if (!token || !quoteId) return;

    setLoading(true);
    try {
      const res = await axios.post(
        `${API_BASE_URL}/shipper/quotes/cancel`,
        { quoteId },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      Toast.success(res.data.message || "Quote cancelled successfully");

      setQuotes((prev) =>
        prev.map((q) => (q._id === quoteId ? { ...q, status: "cancelled" } : q))
      );

      return { success: true };
    } catch (err) {
      Toast.error(
        err.response?.data?.message || err.message || "Failed to cancel quote"
      );
      return { success: false };
    } finally {
      setLoading(false);
    }
  };

  // ---------------- DELETE QUOTE ----------------
  const deleteQuote = async (quoteId) => {
    if (!token || !quoteId) return;

    setLoading(true);
    try {
      const res = await axios.delete(
        `${API_BASE_URL}/shipper/delete/${quoteId}`,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      Toast.success(res.data.message || "Quote deleted successfully");

      setQuotes((prev) => prev.filter((q) => q._id !== quoteId));

      return { success: true };
    } catch (err) {
      Toast.error(
        err.response?.data?.message || err.message || "Failed to delete quote"
      );
      return { success: false };
    } finally {
      setLoading(false);
    }
  };

  // ---------------- ASSIGN VEHICLE ----------------
  const assignVehicleToQuote = async (quoteId, vehicleId) => {
    if (!token || !quoteId || !vehicleId) return;

    setLoading(true);
    try {
      const res = await axios.post(
        `${API_BASE_URL}/shipper/assign-vehicle`,
        { quoteId, vehicleId },
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      Toast.success(res.data.message || "Vehicle assigned successfully");

      setQuotes((prev) =>
        prev.map((q) =>
          q._id === quoteId ? { ...q, vehicle: res.data.quote.vehicle } : q
        )
      );

      return { success: true };
    } catch (err) {
      const message =
        err.response?.data?.message || err.message || "Failed to assign vehicle";
      Toast.error(message);
      return { success: false, message };
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!token || !isShipper || !user?._id) return;

    const upsertQuote = ({ quote }) => {
      if (!quote?._id) return;

      setQuotes((prev) => {
        const exists = prev.some((item) => item._id === quote._id);
        if (exists) {
          return prev.map((item) =>
            item._id === quote._id ? mergeQuote(item, quote) : item
          );
        }
        return [quote, ...prev];
      });
    };

    const handleQuoteRejected = ({ quote, quoteId }) => {
      const rejectedQuoteId = quote?._id || quoteId;
      if (!rejectedQuoteId) return;

      Toast.info(
        "Your quote was rejected by the customer and has been removed. You can send a new quote now."
      );
      setQuotes((prev) => prev.filter((item) => item._id !== rejectedQuoteId));
    };

    const markQuoteCancelled = ({ quote }) => {
      if (!quote?._id) return;

      setQuotes((prev) =>
        prev.map((item) =>
          item._id === quote._id
            ? mergeQuote(item, { ...quote, status: quote.status || "cancelled" })
            : item
        )
      );
    };

    socket.on("horse_shipt:quote_accepted", upsertQuote);
    socket.on("horse_shipt:quote_rejected", handleQuoteRejected);
    socket.on("horse_shipt:quote_cancelled", markQuoteCancelled);
    socket.on("horse_shipt:quote_vehicle_assigned", upsertQuote);

    return () => {
      socket.off("horse_shipt:quote_accepted", upsertQuote);
      socket.off("horse_shipt:quote_rejected", handleQuoteRejected);
      socket.off("horse_shipt:quote_cancelled", markQuoteCancelled);
      socket.off("horse_shipt:quote_vehicle_assigned", upsertQuote);
    };
  }, [token, isShipper, user?._id]);

  return (
    <ShipperQuoteContext.Provider
      value={{
        quotes,
        acceptedQuote,
        loading,
        addQuote,
        assignVehicleToQuote,
        getMyQuotes,
        cancelQuote,
        deleteQuote,
      }}
    >
      {children}
    </ShipperQuoteContext.Provider>
  );
};

export const useShipperQuote = () => useContext(ShipperQuoteContext);
