// src/pages/customer/ShipperProfile.js
import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Circle, GoogleMap, Marker } from "@react-google-maps/api";
import { useReview } from "../../contexts/customerContext/ReviewContext";
import PageLoader from "../../components/common/PageLoader";
import { GoStar } from "react-icons/go";
import { IoArrowBack, IoLocationOutline } from "react-icons/io5";
import { MdEmail } from "react-icons/md";
import { FaCheckCircle } from "react-icons/fa";
import { FiEye, FiX } from "react-icons/fi";
import { MdChevronLeft, MdChevronRight } from "react-icons/md";
import defaultAvatar from "../../assets/images/default-avatar.jpg";

const ShipperProfile = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const { shipperProfile, shipperProfileLoading, fetchShipperProfile } =
    useReview();

  const [currentPage, setCurrentPage] = useState(1);
  const [selectedAreaIndex, setSelectedAreaIndex] = useState(null);
  const reviewsPerPage = 5;

  useEffect(() => {
    if (id) {
      fetchShipperProfile(id);
    }
  }, [id, fetchShipperProfile]);

  useEffect(() => {
    if (selectedAreaIndex === null) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === "Escape") setSelectedAreaIndex(null);
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [selectedAreaIndex]);

  if (shipperProfileLoading) {
    return <PageLoader text="Loading Shipper Profile..." />;
  }

  const profile = shipperProfile?.data || shipperProfile;

  if (!profile) {
    return (
      <div className="text-center py-10 text-gray-500">Shipper not found</div>
    );
  }

  const renderStars = (rating = 0) => {
    const stars = [];
    const full = Math.floor(rating);

    for (let i = 0; i < full; i++) {
      stars.push(<GoStar key={i} className="text-yellow-500 w-4 h-4" />);
    }

    while (stars.length < 5) {
      stars.push(
        <GoStar key={`e-${stars.length}`} className="text-gray-300 w-4 h-4" />
      );
    }

    return stars;
  };

  // Pagination
  const reviews = profile.reviews || [];
  const preferredAreas = Array.isArray(profile.preferredAreas)
    ? profile.preferredAreas.filter((area) => area?.locationName)
    : [];
  const selectedArea =
    selectedAreaIndex === null ? null : preferredAreas[selectedAreaIndex];
  const selectedAreaPosition = (() => {
    const coordinates = selectedArea?.coordinates;
    if (Array.isArray(coordinates?.coordinates) && coordinates.coordinates.length >= 2) {
      const [longitude, latitude] = coordinates.coordinates;
      if (latitude != null && longitude != null && Number.isFinite(Number(latitude)) && Number.isFinite(Number(longitude))) {
        return { lat: Number(latitude), lng: Number(longitude) };
      }
    }
    if (
      coordinates?.latitude != null &&
      coordinates?.longitude != null &&
      Number.isFinite(Number(coordinates.latitude)) &&
      Number.isFinite(Number(coordinates.longitude))
    ) {
      return { lat: Number(coordinates.latitude), lng: Number(coordinates.longitude) };
    }
    return null;
  })();
  const indexOfLast = currentPage * reviewsPerPage;
  const indexOfFirst = indexOfLast - reviewsPerPage;
  const currentReviews = reviews.slice(indexOfFirst, indexOfLast);
  const totalPages = Math.ceil(reviews.length / reviewsPerPage);

  return (
    <div className="w-full max-w-full mx-auto flex flex-col gap-6 font-montserrat">
      {/* Banner */}
      {profile.bannerImage && (
        <div className="w-full h-[180px] rounded-xl overflow-hidden">
          <img
            src={profile.bannerImage}
            alt="banner"
            className="w-full h-full object-cover"
          />
        </div>
      )}

      {/* Profile Card */}
      <div className="bg-white shadow-md rounded-xl p-5 flex flex-col sm:flex-row gap-4 items-center sm:items-start">
        <div className="w-[90px] h-[90px] rounded-full overflow-hidden border">
          <img
            src={profile.profileImage || defaultAvatar}
            alt={profile.name}
            className="w-full h-full object-cover"
            onError={(e) => {
              e.currentTarget.src = defaultAvatar;
            }}
          />
        </div>

        <div className="flex-1 flex flex-col gap-2 text-center sm:text-left">
          <div className="flex items-center gap-2 justify-center sm:justify-start">
            <h2 className="text-xl font-semibold">{profile.name}</h2>
            {profile.isActive && <FaCheckCircle className="text-green-500" />}
          </div>

          <div className="flex items-center gap-2 justify-center sm:justify-start">
            <div className="flex">{renderStars(profile.rating)}</div>
            <span className="text-yellow-500 font-medium">
              {profile.rating || 0}/5
            </span>
            <span className="text-gray-500 text-sm">
              ({profile.totalReviews || 0} Reviews)
            </span>
          </div>

          <div className="flex items-start gap-1 text-gray-600 text-sm justify-center sm:justify-start">
            <IoLocationOutline />
            <span>{profile.region || preferredAreas[0]?.locationName || "Location not provided"}</span>
          </div>

          <div className="flex items-center gap-1 text-gray-600 text-sm justify-center sm:justify-start">
            <MdEmail />
            {profile.email}
          </div>

          <div className="text-gray-400 text-xs">
            Joined:{" "}
            {profile.createdAt
              ? new Date(profile.createdAt).toLocaleDateString()
              : "N/A"}
          </div>
        </div>
      </div>

      {preferredAreas.length > 0 && (
        <section className="rounded-xl bg-white p-5 shadow">
          <h3 className="mb-3 text-lg font-semibold">Coverage Areas</h3>
          <ul className="grid gap-2 sm:grid-cols-2">
            {preferredAreas.map((area) => (
              <li
                key={area.id || area._id || area.locationName}
                className="flex items-start gap-2 rounded-lg bg-[#F8F5EF] px-3 py-2 text-sm text-gray-700"
              >
                <IoLocationOutline className="mt-0.5 shrink-0 text-[#9A7635]" />
                <span>
                  {area.locationName}
                  {area.radiusKm ? ` (${area.radiusKm} km)` : ""}
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedAreaIndex(preferredAreas.indexOf(area))}
                  aria-label={`View map for ${area.locationName}`}
                  title="View location on map"
                  className="ml-auto inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-[#735D32] transition hover:bg-[#EFE6D4] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#BF9B53]"
                >
                  <FiEye size={17} />
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      {selectedArea && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/55 p-4"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setSelectedAreaIndex(null);
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="coverage-map-title"
            className="w-full max-w-3xl overflow-hidden rounded-xl bg-white shadow-2xl"
          >
            <header className="flex items-start justify-between gap-4 border-b border-gray-100 p-5">
              <div className="min-w-0">
                <p className="text-xs font-semibold uppercase tracking-wide text-[#9A7635]">
                  Coverage location {selectedAreaIndex + 1} of {preferredAreas.length}
                </p>
                <h2 id="coverage-map-title" className="mt-1 break-words text-lg font-semibold text-gray-900">
                  {selectedArea.locationName}
                </h2>
                {selectedArea.radiusKm > 0 && (
                  <p className="mt-1 text-sm text-gray-500">Coverage radius: {selectedArea.radiusKm} km</p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setSelectedAreaIndex(null)}
                aria-label="Close map"
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-gray-500 hover:bg-gray-100 hover:text-gray-900"
              >
                <FiX size={20} />
              </button>
            </header>

            <div className="p-5">
              {selectedAreaPosition ? (
                <GoogleMap
                  key={`coverage-map-${selectedAreaIndex}`}
                  mapContainerStyle={{ width: "100%", height: "min(52vh, 420px)" }}
                  center={selectedAreaPosition}
                  zoom={selectedArea.radiusKm ? 8 : 12}
                  options={{
                    mapId: process.env.REACT_APP_GOOGLE_MAP_ID || "",
                    streetViewControl: false,
                    mapTypeControl: true,
                    fullscreenControl: true,
                  }}
                >
                  <Marker position={selectedAreaPosition} title={selectedArea.locationName} />
                  {selectedArea.radiusKm > 0 && (
                    <Circle
                      center={selectedAreaPosition}
                      radius={Number(selectedArea.radiusKm) * 1000}
                      options={{
                        fillColor: "#BF9B53",
                        fillOpacity: 0.16,
                        strokeColor: "#9A7635",
                        strokeOpacity: 0.8,
                        strokeWeight: 2,
                      }}
                    />
                  )}
                </GoogleMap>
              ) : (
                <div className="flex h-64 items-center justify-center rounded-lg bg-gray-50 px-6 text-center text-sm text-gray-500">
                  Map coordinates are not available for this coverage location.
                </div>
              )}

              <div className="mt-4 flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => setSelectedAreaIndex((index) => (index - 1 + preferredAreas.length) % preferredAreas.length)}
                  disabled={preferredAreas.length < 2}
                  className="inline-flex items-center gap-1 rounded-lg border border-gray-200 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <MdChevronLeft size={19} /> Previous
                </button>
                <span className="text-xs text-gray-500">{selectedAreaIndex + 1} / {preferredAreas.length}</span>
                <button
                  type="button"
                  onClick={() => setSelectedAreaIndex((index) => (index + 1) % preferredAreas.length)}
                  disabled={preferredAreas.length < 2}
                  className="inline-flex items-center gap-1 rounded-lg border border-gray-200 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Next <MdChevronRight size={19} />
                </button>
              </div>
            </div>
          </section>
        </div>
      )}

      {/* Stats */}
      <div className="grid grid-cols-2 gap-4">
        <div className="bg-white p-4 rounded-xl shadow text-center">
          <p className="text-gray-500 text-sm">Completed Shipments</p>
          <h3 className="text-lg font-semibold">
            {profile.completedShipments || 0}
          </h3>
        </div>

        <div className="bg-white p-4 rounded-xl shadow text-center">
          <p className="text-gray-500 text-sm">Total Reviews</p>
          <h3 className="text-lg font-semibold">{profile.totalReviews || 0}</h3>
        </div>
      </div>

      {/* Reviews */}
      <div className="bg-white p-5 rounded-xl shadow flex flex-col gap-4">
        <h3 className="text-lg font-semibold">Customer Reviews</h3>

        {currentReviews.length === 0 ? (
          <p className="text-gray-500 text-sm">No reviews available</p>
        ) : (
          currentReviews.map((review) => (
            <div key={review._id} className="border-b pb-3 flex flex-col gap-1">
              <div className="flex justify-between items-center">
                <p className="font-medium">{review.customerName}</p>
                <div className="flex">{renderStars(review.rating)}</div>
              </div>

              <p className="text-gray-600 text-sm">
                {review.reviewText || "No comment"}
              </p>

              <p className="text-gray-400 text-xs">
                {new Date(review.createdAt).toLocaleDateString()}
              </p>
            </div>
          ))
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex justify-between items-center pt-3">
            <button
              onClick={() => setCurrentPage((p) => p - 1)}
              disabled={currentPage === 1}
              className="px-3 py-1 bg-gray-200 rounded disabled:opacity-50"
            >
              Prev
            </button>

            <span className="text-sm text-gray-600">
              Page {currentPage} of {totalPages}
            </span>

            <button
              onClick={() => setCurrentPage((p) => p + 1)}
              disabled={currentPage === totalPages}
              className="px-3 py-1 bg-gray-200 rounded disabled:opacity-50"
            >
              Next
            </button>
          </div>
        )}
      </div>

      {/* Google Reviews */}
      {profile.googleReviewLink && (
        <a
          href={profile.googleReviewLink}
          target="_blank"
          rel="noopener noreferrer"
          className="text-center font-medium text-gray-600  "
        >
          <span className="hover:text-[#BF9B53] transition duration-200 ease-in-out ">
            View Google Reviews
          </span>
        </a>
      )}

      <button
        onClick={() => navigate(-1)}
        className="fixed bottom-16 right-4 z-40 bg-gray-600 text-white p-3 rounded-full shadow-lg hover:bg-[#BF9B53] transition sm:bottom-20 sm:right-6"
        title="Back"
        aria-label="Back"
      >
        <IoArrowBack className="w-5 h-5" />
      </button>
    </div>
  );
};

export default ShipperProfile;
