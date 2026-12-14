import CustomDropdown from "../../components/common/CustomDropdown";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { HiSearch } from "react-icons/hi";
import { CiMap } from "react-icons/ci";
import { IoList } from "react-icons/io5";
import { MdFilterList } from "react-icons/md";
import { FiChevronLeft, FiChevronRight } from "react-icons/fi";

import { useShipperShipment } from "../../contexts/shipperContext/ShipperShipmentContext";
import { useShipperInvitations } from "../../contexts/shipperContext/ShipperInvitationContext";
import { useShipperPreferredArea } from "../../contexts/shipperContext/ShipperPreferredAreaContext";
import ShipmentCard from "./ShipmentCard";
import ShipmentMap from "./ShipmentMap";
import PageLoader from "../../components/common/PageLoader";
import ClearSearchButton from "../../components/common/ClearSearchButton";

const PAGE_SIZE = 10;

const NewOpportunities = ({ showMapView = true, title = "New Opportunities" }) => {
  const [search, setSearch] = useState("");
  const [activeTab, setActiveTab] = useState("list");
  const [showMobileFilters, setShowMobileFilters] = useState(false);
  const [location, setLocation] = useState(undefined);

  const [filters, setFilters] = useState({
    matchMode: "all",
    pickupDistance: "",
    dropoffDistance: "",
    stallSize: "",
    minHorses: "",
  });
  const [appliedFilters, setAppliedFilters] = useState({});

  const {
    shipments,
    availablePagination,
    availableLoaded,
    getAvailableShipments,
    loading,
  } = useShipperShipment();
  const {
    invitations,
    fetchInvitations,
  } = useShipperInvitations();
  const {
    preferredAreas,
    fetchPreferredAreas,
    hasFetchedPreferredAreas,
  } = useShipperPreferredArea();

  const lastFiltersRef = useRef("");
  const lastSearchRef = useRef("");

  useEffect(() => {
    getAvailableShipments({}, { page: 1, limit: PAGE_SIZE });
  }, [getAvailableShipments]);

  useEffect(() => {
    const timer = setTimeout(() => {
      const term = search.trim();
      if (term === lastSearchRef.current) return;
      lastSearchRef.current = term;
      getAvailableShipments(
        { ...appliedFilters, ...(term ? { search: term } : {}) },
        { page: 1, limit: PAGE_SIZE }
      );
    }, 300);
    return () => clearTimeout(timer);
  }, [search, appliedFilters, getAvailableShipments]);

  useEffect(() => {
    if (!navigator.geolocation) {
      setLocation(null);
      return;
    }

    let cancelled = false;
    const locate = () => navigator.geolocation.getCurrentPosition(
      (pos) => {
        if (!cancelled) setLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude });
      },
      () => { if (!cancelled) setLocation(null); },
      { maximumAge: 5 * 60 * 1000, timeout: 10000 }
    );

    // Avoid prompting again on every navigation/remount. Firefox persists the
    // actual permission; sessionStorage only prevents repeated app prompts.
    if (navigator.permissions?.query) {
      navigator.permissions.query({ name: "geolocation" }).then((permission) => {
        if (cancelled) return;
        if (permission.state === "granted") locate();
        else if (permission.state === "prompt" && !sessionStorage.getItem("horseshipt.locationPrompted")) {
          sessionStorage.setItem("horseshipt.locationPrompted", "1");
          locate();
        } else setLocation(null);
      }).catch(() => {
        if (!sessionStorage.getItem("horseshipt.locationPrompted")) {
          sessionStorage.setItem("horseshipt.locationPrompted", "1");
          locate();
        } else {
          setLocation(null);
        }
      });
    } else if (!sessionStorage.getItem("horseshipt.locationPrompted")) {
      sessionStorage.setItem("horseshipt.locationPrompted", "1");
      locate();
    }
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    fetchInvitations();
  }, [fetchInvitations]);

  // Preferred areas are only needed for the preferred-area filter. Do not
  // block the normal shipment list with this extra request.
  useEffect(() => {
    if (filters.matchMode === "preferred" && !hasFetchedPreferredAreas) {
      fetchPreferredAreas();
    }
  }, [filters.matchMode, hasFetchedPreferredAreas, fetchPreferredAreas]);

  useEffect(() => {
    if (!hasFetchedPreferredAreas) return;
    setFilters((current) => {
      if (preferredAreas.length > 0 || current.matchMode !== "preferred") {
        return current;
      }
      return { ...current, matchMode: "all" };
    });
  }, [hasFetchedPreferredAreas, preferredAreas.length]);

  const invitedShipments = useMemo(
    () =>
      (invitations || [])
        .filter((invite) => invite?.status === "pending")
        .map((invite) => {
          if (invite.shipment && typeof invite.shipment === "object") {
            return {
              ...invite.shipment,
              __invitation: invite,
              __isInvitedShipment: true,
            };
          }

          return {
            _id: invite.shipment,
            shipmentCode: invite.shipmentCode,
            pickupLocation: invite.pickupLocation,
            pickupCoords: invite.pickupCoords,
            deliveryLocation: invite.deliveryLocation,
            deliveryCoords: invite.deliveryCoords,
            status: "open_for_offers",
            horses: [],
            __invitation: invite,
            __isInvitedShipment: true,
          };
        })
        .filter((shipment) => shipment?._id),
    [invitations]
  );

  const combinedShipments = useMemo(() => {
    const seen = new Set();
    return [...invitedShipments, ...(shipments || [])].filter((shipment) => {
      const id = shipment?._id?.toString();
      if (!id || seen.has(id)) return false;
      seen.add(id);
      return true;
    });
  }, [invitedShipments, shipments]);

  const filteredShipments = combinedShipments.filter((s) =>
    `${s.pickupLocation || ""} ${s.deliveryLocation || ""} ${
      s.shipmentCode || ""
    } ${(s.matchedPreferredAreas || [])
      .map((area) => area.locationName)
      .join(" ")}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  const handleFilterChange = (e) =>
    setFilters({ ...filters, [e.target.name]: e.target.value });

  const applyFilters = () => {
    const cleanFilters = Object.fromEntries(
      Object.entries(filters).filter(([, v]) => v !== "")
    );
    const matchMode = cleanFilters.matchMode || "all";
    delete cleanFilters.matchMode;
    const key = JSON.stringify({ ...cleanFilters, matchMode });
    if (lastFiltersRef.current === key) return;
    lastFiltersRef.current = key;
    lastSearchRef.current = search.trim();
    const nextFilters = {
      ...cleanFilters,
      ...(matchMode === "preferred" ? { preferredAreaOnly: true } : {}),
      ...(matchMode === "nearby" && location
        ? { lat: location.lat, lng: location.lng }
        : {}),
    };
    setAppliedFilters(nextFilters);
    getAvailableShipments(
      { ...nextFilters, ...(search.trim() ? { search: search.trim() } : {}) },
      { page: 1, limit: PAGE_SIZE }
    );
    setShowMobileFilters(false);
  };

  const resetFilters = () => {
    setFilters({
      matchMode: "all",
      pickupDistance: "",
      dropoffDistance: "",
      stallSize: "",
      minHorses: "",
    });
    lastFiltersRef.current = "";
    lastSearchRef.current = search.trim();
    setAppliedFilters({});
    getAvailableShipments(
      { ...(search.trim() ? { search: search.trim() } : {}) },
      { page: 1, limit: PAGE_SIZE }
    );
  };

  const changePage = (nextPage) => {
    if (!availablePagination || loading) return;
    const totalPages = availablePagination.totalPages || 1;
    const page = Math.max(1, Math.min(nextPage, totalPages));
    if (page === availablePagination.page) return;
    getAvailableShipments(
      {
        ...appliedFilters,
        ...(search.trim() ? { search: search.trim() } : {}),
      },
      { page, limit: PAGE_SIZE }
    );
  };

  const hasActiveFilters = Object.entries(filters).some(([key, value]) => {
    const defaultMatchMode = "all";
    if (key === "matchMode") return value !== defaultMatchMode;
    return value !== "";
  });
  // Only the paginated shipment request blocks the list. Invitations,
  // preferred areas, and browser location can finish in the background.
  const isLoading = loading || !availableLoaded;
  const noData = !isLoading && filteredShipments.length === 0;

  /* ── shared input class ─────────────────────────────────────── */
  const inputCls =
    "border-0 bg-[#FBFAF7] px-4 py-3 rounded text-[12px] text-[#4B5563] placeholder-[#4B5563] focus:outline-none focus:ring-1 focus:ring-system-primary/30 transition font-montserrat";

  return (
    <div className="flex w-full flex-col gap-5 font-montserrat">
      <div className="bg-white px-3 py-4 sm:px-5 sm:py-5 md:px-6">
        <div className="grid min-w-0 gap-3 sm:gap-4 lg:grid-cols-[minmax(180px,260px)_1fr_auto] lg:items-start">
          {/* ── TITLE ── */}
          <div className="min-w-0">
            <h2 className="text-[20px] font-semibold leading-[28px] text-[#111827] sm:text-[22px]">
              {title}
            </h2>
            <p className="mt-1 text-[9px] font-bold uppercase leading-[14px] tracking-[0.32em] text-[#BF9B53]">
              Browse available horse shipments near you
            </p>
          </div>

          {/* Search */}
          <div className="relative min-w-0">
            <HiSearch
              className="absolute left-4 top-1/2 -translate-y-1/2 text-[#4B5563]"
              size={18}
            />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by pickup or delivery location..."
              className="h-[48px] w-full border-0 bg-[#F3F4F6] pl-12 pr-12 font-montserrat text-[13px] text-[#4B5563] placeholder-[#4B5563] outline-none transition focus:ring-1 focus:ring-system-primary/30"
            />
            <ClearSearchButton value={search} onClear={() => setSearch("")} />
          </div>

          <div className="flex w-full min-w-0 items-center gap-2 lg:justify-end lg:gap-3">
            {/* Mobile filter toggle */}
            <button
              onClick={() => setShowMobileFilters(!showMobileFilters)}
              className={`flex h-[40px] min-w-0 flex-1 items-center justify-center gap-1.5 rounded border px-2 text-xs font-semibold transition sm:h-[44px] sm:gap-2 sm:px-4 sm:text-sm md:hidden
                ${
                  showMobileFilters
                    ? "border-system-primary bg-system-primary text-white"
                    : "border-gray-200 text-gray-700 hover:bg-gray-50"
                }`}
            >
              <MdFilterList size={18} />
              Filters
              {hasActiveFilters && (
                <span className="h-2 w-2 flex-shrink-0 rounded-full bg-amber-400" />
              )}
            </button>

            {/* List / Map tabs */}
            {showMapView && (
              <div className="flex h-[42px] flex-shrink-0 items-center bg-[#F3F4F6] p-1 sm:h-[48px]">
                {[
                  { id: "list", label: "List", Icon: IoList },
                  { id: "map", label: "Map", Icon: CiMap },
                ].map(({ id, label, Icon }) => (
                  <button
                    key={id}
                    onClick={() => setActiveTab(id)}
                    className={`flex h-9 items-center gap-1.5 px-2.5 text-[10px] font-bold uppercase transition-all duration-200 sm:h-10 sm:gap-2 sm:px-4 sm:text-[12px]
                      ${
                        activeTab === id
                          ? "bg-system-primary text-white shadow-sm"
                          : "text-[#4B5563] hover:text-dark"
                      }`}
                  >
                    <Icon size={16} className="sm:h-[18px] sm:w-[18px]" />
                    {label}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* ── DESKTOP FILTERS ── */}
        <div className="mt-7 hidden items-center gap-3 md:flex md:flex-wrap">
          <span className="text-[11px] font-medium text-[#4B5563]">
            Filter By:
          </span>

          <CustomDropdown
            name="matchMode"
            value={filters.matchMode}
            onChange={handleFilterChange}
            className={`${inputCls} h-[40px] w-[175px]`}
          >
            <option value="preferred">Preferred Areas</option>
            <option value="nearby">Near My Location</option>
            <option value="all">All Open Shipments</option>
          </CustomDropdown>

          <input
            type="number"
            name="pickupDistance"
            placeholder="Pickup Distance"
            value={filters.pickupDistance}
            onChange={handleFilterChange}
            className={`${inputCls} h-[40px] w-[170px]`}
          />
          <input
            type="number"
            name="dropoffDistance"
            placeholder="Dropoff Distance"
            value={filters.dropoffDistance}
            onChange={handleFilterChange}
            className={`${inputCls} h-[40px] w-[180px]`}
          />
          <CustomDropdown
            name="stallSize"
            value={filters.stallSize}
            onChange={handleFilterChange}
            className={`${inputCls} h-[40px] w-[130px]`}
          >
            <option value="">Stall Size</option>
            <option value="Box">Box</option>
            <option value="1/2 Box">1/2 Box</option>
            <option value="Single">Single</option>
          </CustomDropdown>

          <button
            onClick={applyFilters}
            className="h-[40px] min-w-[135px] rounded bg-system-primary px-8 text-[13px] font-bold uppercase text-white transition hover:bg-tabActive"
          >
            Apply
          </button>

          {hasActiveFilters && (
            <button
              onClick={resetFilters}
              className="h-[40px] rounded border border-gray-200 bg-white px-5 text-[12px] font-semibold uppercase text-gray-600 transition hover:bg-gray-50 hover:border-gray-300"
            >
              Reset
            </button>
          )}
        </div>
      </div>

      {/* ── MOBILE FILTERS PANEL ── */}
      {showMobileFilters && (
        <div className="md:hidden bg-gray-50 border border-gray-200 rounded-xl p-4 space-y-3">
          <CustomDropdown
            name="matchMode"
            value={filters.matchMode}
            onChange={handleFilterChange}
            className={`${inputCls} w-full`}
          >
            <option value="preferred">Preferred Areas</option>
            <option value="nearby">Near My Location</option>
            <option value="all">All Open Shipments</option>
          </CustomDropdown>
          <input
            type="number"
            name="pickupDistance"
            placeholder="Pickup distance (km)"
            value={filters.pickupDistance}
            onChange={handleFilterChange}
            className={`${inputCls} w-full`}
          />
          <input
            type="number"
            name="dropoffDistance"
            placeholder="Dropoff distance (km)"
            value={filters.dropoffDistance}
            onChange={handleFilterChange}
            className={`${inputCls} w-full`}
          />
          <input
            type="number"
            name="minHorses"
            placeholder="Minimum horses"
            value={filters.minHorses}
            onChange={handleFilterChange}
            className={`${inputCls} w-full`}
          />
          <CustomDropdown
            name="stallSize"
            value={filters.stallSize}
            onChange={handleFilterChange}
            className={`${inputCls} w-full`}
          >
            <option value="">Stall size</option>
            <option value="Box">Box</option>
            <option value="1/2 Box">1/2 Box</option>
            <option value="Single">Single</option>
          </CustomDropdown>

          <div className="flex gap-2 pt-1">
            <button
              onClick={applyFilters}
              className="flex-1 py-2.5 bg-system-primary text-white rounded-lg font-bold text-sm hover:bg-tabActive transition"
            >
              Apply Filters
            </button>
            {hasActiveFilters && (
              <button
                onClick={resetFilters}
                className="px-4 py-2.5 border border-gray-200 bg-white rounded-lg text-sm font-semibold hover:bg-gray-50 transition"
              >
                Reset
              </button>
            )}
          </div>
        </div>
      )}

      {/* ── RESULTS COUNT ── */}
      {!isLoading && !noData && (
        <p className="text-xs sm:text-sm text-gray-500 font-medium -mt-1">
          Showing{" "}
          <span className="font-bold text-dark">
            {filteredShipments.length}
          </span>{" "}
          shipment{filteredShipments.length !== 1 ? "s" : ""}
          {availablePagination && !search.trim() && (
            <> · {availablePagination.total} available total</>
          )}
          {invitedShipments.length > 0 && (
            <>
              {" "}
              including{" "}
              <span className="font-bold text-[#BF9B53]">
                {invitedShipments.length}
              </span>{" "}
              quote request{invitedShipments.length !== 1 ? "s" : ""}
            </>
          )}
          {search && (
            <>
              {" "}
              matching "<span className="text-system-primary">{search}</span>"
            </>
          )}
          {filters.matchMode === "preferred" && preferredAreas.length > 0 && (
            <>
              {" "}
              in your preferred areas
            </>
          )}
        </p>
      )}

      {/* ── CONTENT ── */}
      <div className="w-full min-h-[300px]">
        {/* Loading */}
        {isLoading && (
          <div className="flex items-center justify-center py-16">
            <PageLoader text="Loading opportunities..." />
          </div>
        )}

        {/* Empty */}
        {!isLoading && noData && (
          <div className="flex flex-col items-center justify-center py-20 text-center gap-3">
            <div className="w-16 h-16 rounded-full bg-gray-100 flex items-center justify-center">
              <svg
                width="28"
                height="28"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#9ca3af"
                strokeWidth="1.5"
              >
                <circle cx="11" cy="11" r="8" />
                <path d="m21 21-4.35-4.35" strokeLinecap="round" />
              </svg>
            </div>
            <div>
              <p className="text-base sm:text-lg font-bold text-dark">
                No Shipments Found
              </p>
              <p className="text-sm text-gray-500 mt-1">
                Try adjusting your filters or search term.
              </p>
            </div>
            {hasActiveFilters && (
              <button
                onClick={resetFilters}
                className="mt-2 px-5 py-2 bg-system-primary text-white rounded-lg text-sm font-bold hover:bg-tabActive transition"
              >
                Clear all filters
              </button>
            )}
          </div>
        )}

        {/* List View */}
        {!isLoading && !noData && activeTab === "list" && (
          <div className="flex flex-col gap-3 sm:gap-4">
            {filteredShipments.map((shipment) => (
              <ShipmentCard
                key={shipment._id}
                shipment={shipment}
                invitation={shipment.__invitation}
              />
            ))}
            {availablePagination?.totalPages > 1 && (
              <div className="flex items-center justify-center gap-4 border border-gray-100 bg-white px-4 py-3">
                <button
                  type="button"
                  onClick={() => changePage((availablePagination.page || 1) - 1)}
                  disabled={loading || availablePagination.page <= 1}
                  className="inline-flex items-center gap-1 px-3 py-2 text-sm font-semibold text-gray-700 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <FiChevronLeft /> Previous
                </button>
                <span className="text-sm font-semibold text-gray-600">
                  Page {availablePagination.page} of {availablePagination.totalPages}
                </span>
                <button
                  type="button"
                  onClick={() => changePage((availablePagination.page || 1) + 1)}
                  disabled={loading || availablePagination.page >= availablePagination.totalPages}
                  className="inline-flex items-center gap-1 px-3 py-2 text-sm font-semibold text-gray-700 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Next <FiChevronRight />
                </button>
              </div>
            )}
          </div>
        )}

        {/* Map View */}
        {!isLoading && !noData && activeTab === "map" && (
          <div className="rounded overflow-hidden">
            <ShipmentMap
              shipments={filteredShipments}
              pagination={availablePagination || {}}
              onPageChange={changePage}
            />
          </div>
        )}
      </div>
    </div>
  );
};

export default NewOpportunities;
