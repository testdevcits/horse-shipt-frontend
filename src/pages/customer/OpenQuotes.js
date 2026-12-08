import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { useAuth } from "../../contexts/AuthContext";
import { API_BASE_URL } from "../../config/api";
import PageLoader from "../../components/common/PageLoader";
import NoData from "../../components/common/NoData";

export default function OpenQuotes() {
  const { token } = useAuth();
  const navigate = useNavigate();
  const [quotes, setQuotes] = useState([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    if (!token) return;
    (async () => {
      try {
        const { data } = await axios.get(`${API_BASE_URL}/customer/shipments`, { headers: { Authorization: `Bearer ${token}` }, params: { dashboard: true, filter: "quoted", limit: 20 } });
        const groups = await Promise.all((data.shipments || []).map(async (shipment) => {
          const result = await axios.get(`${API_BASE_URL}/customer/quotes/${shipment._id}`, { headers: { Authorization: `Bearer ${token}` }, params: { limit: 20 } });
          return (result.data?.quotes || []).filter((quote) => quote.status === "pending").map((quote) => ({ quote, shipment }));
        }));
        setQuotes(groups.flat());
      } finally { setLoading(false); }
    })();
  }, [token]);
  if (loading) return <PageLoader text="Loading open quotes..." fullScreen={false} />;
  return <section className="w-full bg-[#F7F5F1] p-5 font-montserrat md:p-8"><h1 className="text-2xl font-bold text-gray-900">Open Quotes</h1><p className="mt-1 mb-6 text-sm text-gray-500">Review quotes received from shippers.</p>{!quotes.length ? <NoData title="No Open Quotes" description="You do not have any open quotes yet." showGoBack={false} showReload={false} /> : <div className="space-y-3">{quotes.map(({ quote, shipment }) => <div key={quote._id} className="flex flex-wrap items-center justify-between gap-3 bg-white p-4 shadow-sm"><div><p className="font-semibold">{quote.shipper?.companyName || quote.shipper?.name || "Shipper"}</p><p className="text-xs text-gray-500">{shipment.shipmentCode} · {shipment.pickupLocation} → {shipment.deliveryLocation}</p><p className="font-bold text-[#997C42]">${Number(quote.totalPrice || 0).toLocaleString()}</p></div><div className="flex gap-2"><button onClick={() => navigate(`/customer/chats?shipmentId=${shipment._id}&shipperId=${quote.shipper?._id || quote.shipper}`)} className="rounded border px-3 py-2 text-xs font-semibold">Open Chat</button><button onClick={() => navigate(`/customer/orders?shipmentId=${shipment._id}`)} className="rounded bg-[#BF9B53] px-3 py-2 text-xs font-semibold text-white">View Details</button></div></div>)}</div>}</section>;
}
