import React, {
  createContext,
  useCallback,
  useContext,
  useRef,
  useState,
} from "react";
import { BACKEND_BASE_URL as API_BASE_URL } from "../../config/api";

const LegalContext = createContext();

export const LegalProvider = ({ children }) => {
  const [privacyPolicies, setPrivacyPolicies] = useState([]);
  const [termsConditions, setTermsConditions] = useState([]);
  const [loading, setLoading] = useState(false);
  const pendingRequests = useRef(new Map());

  // Only legal pages request these documents. Share requests already in flight,
  // including repeated effects during development StrictMode checks.
  const fetchDocument = useCallback((path, setDocuments) => {
    if (pendingRequests.current.has(path)) {
      return pendingRequests.current.get(path);
    }

    setLoading(true);
    const request = (async () => {
      try {
        const response = await fetch(`${API_BASE_URL}/api/admin/${path}/active`);
        if (!response.ok) throw new Error("Unable to load legal document");
        const data = await response.json();
        const documents = data.success && Array.isArray(data.data)
          ? data.data
              .filter((document) => document.isActive)
              .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
          : [];
        setDocuments(documents);
      } catch {
        setDocuments([]);
      } finally {
        pendingRequests.current.delete(path);
        setLoading(pendingRequests.current.size > 0);
      }
    })();

    pendingRequests.current.set(path, request);
    return request;
  }, []);

  const fetchPrivacyPolicies = useCallback(
    () => fetchDocument("privacy-policy", setPrivacyPolicies),
    [fetchDocument]
  );
  const fetchTermsConditions = useCallback(
    () => fetchDocument("terms-condition", setTermsConditions),
    [fetchDocument]
  );

  return (
    <LegalContext.Provider
      value={{
        privacyPolicies,
        termsConditions,
        loading,
        refreshPrivacyPolicies: fetchPrivacyPolicies,
        refreshTermsConditions: fetchTermsConditions,
        refreshLegal: () => Promise.all([
          fetchPrivacyPolicies(),
          fetchTermsConditions(),
        ]),
      }}
    >
      {children}
    </LegalContext.Provider>
  );
};

export const useLegal = () => useContext(LegalContext);
