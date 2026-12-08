import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ChevronLeft, ChevronRight } from "lucide-react";
import CustomerShipmentCard from "../../components/common/ShipmentCard";
import axios from "axios";
import { useAuth } from "../../contexts/AuthContext";
import PageLoader from "../../components/common/PageLoader";
import NoData from "../../components/common/NoData";
import CustomDropdown from "../../components/common/CustomDropdown";
import { API_BASE_URL } from "../../config/api";

const filters = [
  { value: "all", label: "All Shipments" },
  { value: "draft", label: "Draft" },
  { value: "open", label: "Open" },
  { value: "quoted", label: "Quoted" },
  { value: "in_progress", label: "In Progress" },
  { value: "completed", label: "Completed" },
];
const labels = { draft: "Draft", open: "Open", quoted: "Quoted", in_progress: "In Progress", completed: "Completed", cancelled: "Cancelled" };

const MyUpcomingShipments = () => {
  const { token } = useAuth();
  const [shipments, setShipments] = useState([]);
  const [filter, setFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ page: 1, total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    if (!token) return;
    const controller = new AbortController();
    const fetchShipments = async () => {
      setLoading(true); setError(""); setShipments([]);
      for (let attempt = 0; attempt < 2; attempt += 1) {
        try {
          const { data } = await axios.get(`${API_BASE_URL}/customer/shipments`, {
            headers: { Authorization: `Bearer ${token}` },
            params: { dashboard: true, filter, page, limit: 4 },
            signal: controller.signal,
          });
          if (!data.success) throw new Error("Unable to load shipments.");
          if (!controller.signal.aborted) {
            setShipments(data.shipments || []);
            setPagination(data.pagination || { page: 1, total: 0, totalPages: 1 });
            setLoading(false);
          }
          return;
        } catch (err) {
          if (controller.signal.aborted) return;
          if (attempt === 0) {
            await new Promise((resolve) => setTimeout(resolve, 350));
            continue;
          }
          setError(err.response?.data?.message || "Unable to load shipments. Please try again.");
        }
      }
      if (!controller.signal.aborted) setLoading(false);
    };
    fetchShipments();
    return () => controller.abort();
  }, [token, filter, page, retry]);

  return (
    <section className="w-full min-w-0 bg-white px-4 py-5 shadow-sm sm:px-5 sm:py-6 md:px-6" aria-labelledby="dashboard-shipments-heading">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div><h2 id="dashboard-shipments-heading" className="font-montserrat text-[22px] font-bold leading-[30px] text-[#111827]">My Shipments</h2><p className="mt-1 text-xs text-gray-500">Manage your shipments from draft to delivery.</p></div>
        <CustomDropdown
          name="dashboard-shipment-status"
          aria-label="Filter shipments by status"
          value={filter}
          onChange={e => { setFilter(e.target.value); setPage(1); }}
          className="h-10 border-0 bg-[#F3F4F6] px-4 text-[10px] font-bold uppercase tracking-wide text-[#BF9B53] outline-none transition focus:ring-2 focus:ring-[#BF9B53]/30"
        >
          {filters.map(item => <option key={item.value} value={item.value}>{item.label}</option>)}
        </CustomDropdown>
      </div>
      {loading ? <PageLoader text="Loading shipments..." fullScreen={false} /> : error ? <div role="alert" className="mt-4 text-center">
        <NoData title="Unable to Load Shipments" description={error} showGoBack={false} showReload={false} />
        <button onClick={() => setRetry(n => n + 1)} className="mb-6 rounded-lg border border-[#BF9B53] px-5 py-2.5 text-sm font-semibold text-[#997C42]">Try Again</button>
      </div> : <>
        <p role="status" className="mt-5 text-xs text-gray-500">{pagination.total} {pagination.total === 1 ? "shipment" : "shipments"}{filter === "all" ? "" : ` · ${filters.find(item => item.value === filter)?.label}`}</p>
        {shipments.length > 0 ? <div className="mt-3 grid grid-cols-1 gap-5 lg:grid-cols-2">{shipments.map(shipment => <div key={shipment._id} className="min-w-0"><div className="mb-2 flex flex-wrap items-center gap-2"><span className="inline-flex rounded-md bg-[#F5EAD4] px-2.5 py-1 text-[11px] font-semibold text-[#735D32]">{labels[shipment.dashboardStatus] || "Shipment"}</span>{shipment.openQuoteCount > 0 && <Link to={`/customer/orders?shipmentId=${shipment._id}`} className="inline-flex rounded-md bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700">{shipment.openQuoteCount} {shipment.openQuoteCount === 1 ? "Quote" : "Quotes"} Available · View</Link>}</div><CustomerShipmentCard shipment={shipment} /></div>)}</div> : <div className="mt-4 text-center">
          <NoData title="No Data Found" description={filter === "all" ? "You have no shipments yet. Create a new shipment to get started." : `No ${filters.find(item => item.value === filter)?.label.toLowerCase()} shipments found. Try another filter.`} showGoBack={false} showReload={false} />
          {filter !== "all" && <button className="mb-6 text-sm font-semibold text-[#997C42] underline" onClick={() => { setFilter("all"); setPage(1); }}>View all shipments</button>}
        </div>}
        {pagination.totalPages > 1 && <nav aria-label="My Shipments pages" className="mt-6 flex items-center justify-between gap-3 border-t border-gray-100 pt-4 text-xs"><button disabled={pagination.page <= 1} onClick={() => setPage(pagination.page - 1)} className="flex items-center gap-1 rounded border border-gray-200 px-3 py-2 disabled:opacity-40"><ChevronLeft size={14} />Previous</button><span className="text-gray-500">{pagination.page} / {pagination.totalPages}</span><button disabled={pagination.page >= pagination.totalPages} onClick={() => setPage(pagination.page + 1)} className="flex items-center gap-1 rounded border border-gray-200 px-3 py-2 disabled:opacity-40">Next<ChevronRight size={14} /></button></nav>}
      </>}
      <Link to="/customer/orders" className="mt-5 inline-flex items-center gap-1 text-xs font-semibold text-[#997C42] hover:underline">Manage all shipments<ChevronRight size={14} /></Link>
    </section>
  );
};
export default MyUpcomingShipments;
