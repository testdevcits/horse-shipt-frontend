import { createContext, useContext, useState, useCallback, useRef } from "react";
import axios from "axios";
import { useAuth } from "../AuthContext";
import { API_BASE_URL } from "../../config/api";

const ShipperPaymentContext = createContext();
export const ShipperPaymentProvider = ({ children }) => {
  const { token } = useAuth();

  const [stripeStatus, setStripeStatus] = useState(null);
  const [needsOnboarding, setNeedsOnboarding] = useState(false);

  const [hasCard, setHasCard] = useState(false);
  const [paymentCard, setPaymentCard] = useState(null);

  const [clientSecret, setClientSecret] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const stripeStatusRequestRef = useRef(null);
  const stripeStatusFetchedAtRef = useRef(0);

  // ================= FETCH STRIPE STATUS =================
  const fetchStripeStatus = useCallback(async ({ force = false } = {}) => {
    if (!token) return;
    if (stripeStatusRequestRef.current) return stripeStatusRequestRef.current;
    if (
      !force &&
      stripeStatus &&
      Date.now() - stripeStatusFetchedAtRef.current < 30_000
    ) return stripeStatus;

    setLoading(true);
    setError(null);

    const request = (async () => {
      try {
        const res = await axios.get(`${API_BASE_URL}/shipper/stripe/status`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        setStripeStatus(res.data);
        setNeedsOnboarding(!res.data.onboardingCompleted);
        stripeStatusFetchedAtRef.current = Date.now();
        return res.data;
      } catch (err) {
        setNeedsOnboarding(true);
        setError(err?.response?.data?.message);
        return null;
      } finally {
        stripeStatusRequestRef.current = null;
        setLoading(false);
      }
    })();
    stripeStatusRequestRef.current = request;
    return request;
  }, [stripeStatus, token]);

  // ================= ENABLE PAYMENTS =================
  const enablePayments = useCallback(async () => {
    if (!token) throw new Error("Authentication token is missing");
    setError(null);
    try {
      await axios.post(
        `${API_BASE_URL}/shipper/stripe/create-account`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      const res = await axios.post(
        `${API_BASE_URL}/shipper/stripe/onboarding`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (!res.data?.onboardingUrl) {
        throw new Error("Stripe onboarding link was not returned");
      }
      return res.data.onboardingUrl;
    } catch (err) {
      
      const message =
        err?.response?.data?.message ||
        err?.response?.data?.error ||
        err?.message ||
        "Failed to start Stripe onboarding";
      setError(message);
      throw new Error(message);
    }
  }, [token]);

  // ================= CREATE CUSTOMER =================
  const createCustomer = useCallback(async () => {
    if (!token) return;
    try {
      await axios.post(
        `${API_BASE_URL}/shipper/create-customer`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
    } catch (err) {
      
    }
  }, [token]);

  // ================= CREATE SETUP INTENT =================
  const createSetupIntent = useCallback(async () => {
    if (!token) return;
    try {
      const res = await axios.post(
        `${API_BASE_URL}/shipper/setup-intent`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setClientSecret(res.data.clientSecret);
      return res.data.clientSecret;
    } catch (err) {
      
      setError("Failed to initialize card setup");
      throw err;
    }
  }, [token]);

  // ================= SAVE PAYMENT METHOD =================
  const savePaymentMethod = useCallback(
    async (paymentMethodId) => {
      if (!token) return;
      try {
        const res = await axios.post(
          `${API_BASE_URL}/shipper/save-payment-method`,
          { paymentMethodId },
          { headers: { Authorization: `Bearer ${token}` } }
        );
        setHasCard(true);
        if (res.data?.cardBrand && res.data?.cardLast4) {
          setPaymentCard({
            cardBrand: res.data.cardBrand,
            cardLast4: res.data.cardLast4,
          });
        }
        setClientSecret(null);
        return res.data;
      } catch (err) {
        
        setError(err.response?.data?.message || "Failed to save card");
        throw err;
      }
    },
    [token]
  );

  // ================= FETCH PAYMENT STATUS =================
  const fetchPaymentStatus = useCallback(async () => {
    if (!token) return;
    try {
      const res = await axios.get(`${API_BASE_URL}/shipper/status`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setHasCard(res.data.hasCard || false);
      if (res.data.hasCard && res.data.cardBrand && res.data.cardLast4) {
        setPaymentCard({
          cardBrand: res.data.cardBrand,
          cardLast4: res.data.cardLast4,
        });
      } else {
        setPaymentCard(null);
      }
    } catch (err) {
      
    }
  }, [token]);

  return (
    <ShipperPaymentContext.Provider
      value={{
        stripeStatus,
        needsOnboarding,
        enablePayments,
        fetchStripeStatus,
        createCustomer,
        createSetupIntent,
        savePaymentMethod,
        fetchPaymentStatus,
        hasCard,
        paymentCard,
        clientSecret,
        loading,
        error,
      }}
    >
      {children}
    </ShipperPaymentContext.Provider>
  );
};

export const useShipperPayments = () => useContext(ShipperPaymentContext);
