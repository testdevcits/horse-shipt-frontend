import CustomDropdown from "../../components/common/CustomDropdown";
import React, { useState, useEffect } from "react";
import { FiPlus, FiX } from "react-icons/fi";
import { MdEditSquare } from "react-icons/md";
import { FaTrashCan } from "react-icons/fa6";
import { RiImageAddLine } from "react-icons/ri";
import { Formik, Form, Field, ErrorMessage } from "formik";
import * as Yup from "yup";

import { useVehicle } from "../../contexts/shipperContext/VehicleContext";
import { useDriver } from "../../contexts/shipperContext/DriverContext";
import { useAuth } from "../../contexts/AuthContext";
import { useShipperProfile } from "../../contexts/ShipperProfileContext";

import ConfirmModal from "../../components/common/ConfirmModal";
import PageLoader from "../../components/common/PageLoader";
import ImageSwiper from "../../components/common/ImageSwiper";
import { MAX_IMAGE_UPLOAD_SIZE_LABEL, validateImageUpload } from "../../utils/uploadValidation";

const VehiclePage = () => {
  // --------- Vehicle Context ---------
  const {
    vehicles = [],
    addVehicle,
    updateVehicle,
    deleteVehicle,
    fetchVehicles,
    assignDriverToVehicle,
    loading = false,
  } = useVehicle() || {};

  // --------- Driver Context ---------
  const { drivers = [] } = useDriver();
  const { user } = useAuth();
  const { profile } = useShipperProfile();
  // Only the authenticated profile controls Driver Mode. Do not use the
  // browser cache here, because it can keep showing "Me" after disablement.
  const selfDriverEnabled = (profile?.selfDriverEnabled ?? user?.selfDriverEnabled) === true &&
    localStorage.getItem("selfDriverEnabled") !== "false";

  // --------- State ---------
  const [showModal, setShowModal] = useState(false);
  const [drawerVisible, setDrawerVisible] = useState(false);
  const [editingVehicle, setEditingVehicle] = useState(null);
  const [confirmData, setConfirmData] = useState({ show: false, id: null });
  const [fetched, setFetched] = useState(false);
  const [selectedDriver, setSelectedDriver] = useState({});
  const getVehicleDisplayImageUrl = (url = "") =>
    url.replace(/\/(c_pad[^/]*\/)/, (transformSegment) =>
      transformSegment
        .replace("c_pad", "c_limit")
        .replace(/,b_rgb:[^,/]+/, "")
    );
  const activeDrivers = [
    ...drivers.filter((driver) => driver.isActive),
    ...(selfDriverEnabled ? [{ ...user, _id: user?._id || user?.id || "self-driver", name: `${user?.name || "Me"} (Me)` }] : []),
  ];

  // --------- Fetch vehicles on mount ---------
  useEffect(() => {
    if (!fetched) {
      if (vehicles.length > 0) {
        setFetched(true);
        return;
      }
      if (fetchVehicles) fetchVehicles();
      setFetched(true);
    }
  }, [fetched, fetchVehicles, vehicles.length]);

  // --------- Assign Driver ---------
  const handleAssignDriver = async (vehicleId) => {
    const vehicle = vehicles.find((item) => item._id === vehicleId);
    const driverId = selectedDriver[vehicleId] ?? vehicle?.driver?._id;

    if (!driverId) {
      alert("Please select a driver");
      return;
    }

    const result = await assignDriverToVehicle(vehicleId, driverId);

    if (result?.success) {
      setSelectedDriver((prev) => ({
        ...prev,
        [vehicleId]: "",
      }));
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  // --------- Modal handlers ---------
  const openModal = (vehicle = null) => {
    setEditingVehicle(vehicle);
    setDrawerVisible(false);
    setShowModal(true);
    window.requestAnimationFrame(() => setDrawerVisible(true));
  };

  const closeModal = () => {
    setDrawerVisible(false);
    window.setTimeout(() => {
      setShowModal(false);
      setEditingVehicle(null);
    }, 220);
  };

  // --------- Delete handlers ---------
  const confirmDelete = async () => {
    if (confirmData.id && deleteVehicle) {
      const result = await deleteVehicle(confirmData.id);
      setConfirmData({ show: false, id: null });

      if (result?.success) {
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    }
  };

  const cancelDelete = () => setConfirmData({ show: false, id: null });

  // --------- Form validation schema ---------
  const validationSchema = Yup.object({
    vehicleType: Yup.string().trim().required("Vehicle type is required"),

    vehicleNumber: Yup.string()
      .trim()
      .required("Vehicle number is required")
      .max(20, "Vehicle number is too long"),

    vinNumber: Yup.string().trim().nullable(),

    trailerType: Yup.string().trim().required("Stall type is required"),

    numberOfStalls: Yup.number()
      .transform((value, originalValue) =>
        originalValue === "" ? undefined : value
      )
      .typeError("Number of stalls must be a number")
      .required("Number of stalls is required")
      .positive("Must be positive")
      .integer("Must be an integer")
      .max(99, "Maximum 99 stalls allowed"),

    stallSize: Yup.string().trim().required("Stall size is required"),
  });

  const getInitialValues = (vehicle) => ({
    transportType: "Trucking",
    vehicleType: vehicle?.vehicleType || "",
    vehicleNumber: vehicle?.vehicleNumber || "",
    vinNumber: vehicle?.vinNumber || "",
    trailerType: vehicle?.trailerType || "",
    numberOfStalls: vehicle?.numberOfStalls || "",
    stallSize: vehicle?.stallSize || "",
    notes: vehicle?.notes || "",
    images: vehicle?.images || [],
  });

  const getVerificationStyle = (status = "PENDING") => {
    const normalized = status.toUpperCase();

    if (normalized === "VERIFIED") {
      return "border-emerald-300 bg-emerald-50 text-emerald-700";
    }

    if (normalized === "REJECTED") {
      return "border-red-300 bg-red-50 text-red-600";
    }

    return "border-[#D9AF57] bg-[#FFF9EC] text-[#BF9B53]";
  };

  // --------- Form submit handler ---------
  const handleSubmit = async (values, { setSubmitting, resetForm, setFieldError }) => {
    const oversizedImage = values.images.find((img) => img instanceof File && validateImageUpload(img));
    if (oversizedImage) {
      setFieldError("images", validateImageUpload(oversizedImage));
      setSubmitting(false);
      return;
    }

    const formData = new FormData();

    Object.keys(values).forEach((key) => {
      if (key === "images") {
        values.images.forEach((img) => {
          if (img instanceof File) formData.append("images", img);
        });
      } else {
        formData.append(key, values[key]);
      }
    });

    let result = { success: false };

    if (editingVehicle && updateVehicle) {
      result = await updateVehicle(editingVehicle._id, formData);
    } else if (addVehicle) {
      result = await addVehicle(formData);
    }

    if (result?.success) {
      resetForm();
      closeModal();
      window.scrollTo({ top: 0, behavior: "smooth" });
    }

    setSubmitting(false);
  };

  // --------- Render ---------
  return (
    <div className="relative min-h-[calc(100vh-120px)] font-montserrat">
      {/* Delete Confirmation Modal */}
      <ConfirmModal
        show={confirmData.show}
        title="Delete Vehicle"
        message="Are you sure you want to delete this vehicle? This action cannot be undone."
        confirmText="Delete"
        cancelText="Cancel"
        onConfirm={confirmDelete}
        onCancel={cancelDelete}
        confirmColor="bg-red-500 hover:bg-red-600"
      />

      {/* Header */}
      <div className="mb-5 flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="page-title">
            My Registered Vehicles
          </h1>
          <p className="mt-1 font-montserrat text-[12px] font-medium leading-[18px] text-[#718096]">
            {vehicles.length} vehicle{vehicles.length === 1 ? "" : "s"} added
            to your carrier profile
          </p>
        </div>
        <button
          onClick={() => openModal()}
          className="flex h-[38px] w-full items-center justify-center gap-2 rounded-[5px] bg-[#BF9B53] px-4 font-montserrat text-[12px] font-bold leading-[20px] text-[#211b10] transition hover:bg-opacity-90 sm:w-[132px]"
        >
          <FiPlus size={16} />
          <span>Add Vehicle</span>
        </button>
      </div>

      {/* Vehicle List */}
      {loading ? (
        <PageLoader
          text="Loading vehicles..."
          fullScreen={false}
          color="#BF9B53"
        />
      ) : vehicles.length === 0 ? (
        <div className="flex items-center justify-center min-h-[360px] border border-dashed border-[#BF9B53] bg-white">
          <div className="text-center text-sm text-gray-600 w-fit px-4">
            <RiImageAddLine className="mx-auto text-4xl text-[#BF9B53] mb-3" />
            <p className="font-semibold text-slate-900">No vehicles added yet</p>
            <p className="mt-1">Add your first vehicle to start assigning it to shipments.</p>
          </div>
        </div>
      ) : (
        <div
          className={`grid w-full grid-cols-1 justify-items-start gap-4 md:grid-cols-2 xl:gap-7 ${
            vehicles.length === 2
              ? "max-w-[900px] xl:grid-cols-2"
              : "xl:grid-cols-3"
          }`}
        >
          {vehicles.map((vehicle, index) => (
            <article
              key={vehicle._id}
              className="relative z-0 w-full max-w-[360px] overflow-visible rounded-[8px] border border-[#eee8dd] bg-white shadow-sm transition hover:z-20 hover:shadow-md"
            >
              <div className="relative w-full overflow-hidden rounded-t-[8px] bg-[#e9e3d7]">
                {vehicle.images?.length ? (
                  <ImageSwiper
                    images={vehicle.images.map((image) => ({
                      ...image,
                      url: getVehicleDisplayImageUrl(image.url),
                    }))}
                    altPrefix="vehicle"
                    fallbackText="No image"
                    className="w-full"
                    imageFit="contain"
                    imageClassName="object-contain"
                    dynamicAspectRatio
                  />
                ) : (
                  <div className="flex aspect-[4/3] w-full flex-col items-center justify-center text-[#9b8050]">
                    <RiImageAddLine className="text-2xl" />
                    <span className="mt-2 text-[12px]">Vehicle {index + 1} photo</span>
                  </div>
                )}
                <span
                  className={`absolute left-3 top-3 z-10 inline-flex items-center gap-1.5 rounded-full border bg-white px-3 py-1.5 text-[11px] font-bold uppercase tracking-wide shadow-sm ${getVerificationStyle(vehicle.verificationStatus)}`}
                >
                  <span className="h-1.5 w-1.5 rounded-full bg-current" />
                  {vehicle.verificationStatus || "PENDING"}
                </span>
              </div>

              <div className="p-3.5 sm:p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h2 className="truncate font-montserrat text-[17px] font-bold leading-6 text-[#111827]">
                      {vehicle.vehicleNumber || "Vehicle number N/A"}
                    </h2>
                    <p className="mt-0.5 font-montserrat text-[12px] leading-[18px] text-[#718096]">
                      {vehicle.vehicleType || "N/A"} | {vehicle.transportType || "N/A"}
                    </p>
                    {vehicle.driver?.name && String(vehicle.driver?._id) !== String(user?._id) ? (
                      <p className="mt-1 text-[12px] font-semibold text-emerald-700">
                        Assigned driver: {vehicle.driver.name}
                      </p>
                    ) : selfDriverEnabled ? (
                      <p className="mt-1 text-[12px] font-semibold text-emerald-700">
                        You are the driver for this vehicle
                      </p>
                    ) : null}
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      onClick={() => openModal(vehicle)}
                      className="flex h-8 w-8 items-center justify-center rounded-full border border-[#eee4d2] text-[#b1883c] transition hover:bg-[#fbf7ef]"
                      title="Edit vehicle"
                    >
                      <MdEditSquare size={15} />
                    </button>
                    <button
                      onClick={() => setConfirmData({ show: true, id: vehicle._id })}
                      className="flex h-8 w-8 items-center justify-center rounded-full border border-red-100 text-red-500 transition hover:bg-red-50"
                      title="Delete vehicle"
                    >
                      <FaTrashCan size={13} />
                    </button>
                  </div>
                </div>

                <div className="mt-3 grid grid-cols-2 gap-2">
                  {[
                    ["VIN", vehicle.vinNumber || "N/A"],
                    ["Stalls", vehicle.numberOfStalls || "N/A"],
                    ["Stall Type", vehicle.trailerType || "N/A"],
                    ["Size", vehicle.stallSize || "N/A"],
                  ].map(([label, value]) => (
                    <div key={label} className="min-w-0 rounded-[5px] bg-[#f7f4ee] px-2.5 py-2">
                      <span className="block text-[11px] leading-4 text-[#8791a0]">{label}</span>
                      <span className="mt-0.5 block truncate text-[12px] font-bold leading-[18px] text-[#273244]">{value}</span>
                    </div>
                  ))}
                </div>

                <p className="mt-2.5 line-clamp-2 min-h-[36px] text-[12px] leading-[18px] text-[#788397]">
                  {vehicle.notes || "Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua."}
                </p>

                <div className="mt-2 border-t border-[#f0ede7] pt-2.5">
                  <label className="mb-1.5 block text-[11px] font-bold uppercase tracking-wide text-[#687386]">
                    Assign Driver
                  </label>
                  <div className="flex items-center gap-2">
                    {(() => {
                      const currentDriverId = vehicle.driver?._id ? String(vehicle.driver._id) : "";
                      const availableDrivers = activeDrivers.filter((driver) => String(driver._id) !== currentDriverId);
                      return (<>
                    <CustomDropdown
                      value={selectedDriver[vehicle._id] ?? ""}
                      onChange={(e) => setSelectedDriver((prev) => ({ ...prev, [vehicle._id]: e.target.value }))}
                      className="h-[40px] min-w-0 flex-1 rounded-[5px] border border-[#e6e1d8] bg-white px-3 text-[12px] text-[#536071] outline-none focus:border-[#BF9B53]"
                      disabled={availableDrivers.length === 0}
                    >
                      <option value="">
                        {availableDrivers.length === 0 ? "No other driver available" : vehicle.driver?.name ? "Select new driver" : "Select Driver"}
                      </option>
                      {availableDrivers.map((driver) => (
                        <option key={driver._id} value={driver._id}>{driver.name}</option>
                      ))}
                    </CustomDropdown>
                    <button
                      type="button"
                      onClick={() => handleAssignDriver(vehicle._id)}
                      disabled={availableDrivers.length === 0 || !selectedDriver[vehicle._id] || loading}
                      className={`h-[40px] shrink-0 rounded-[5px] px-4 text-[12px] font-semibold transition disabled:cursor-not-allowed disabled:opacity-60 ${
                        availableDrivers.length > 0 && selectedDriver[vehicle._id] && !loading
                          ? "bg-[#BF9B53] text-white hover:bg-[#a9853f]"
                          : "bg-[#e5e7eb] text-[#394150] hover:bg-[#d9dce1]"
                      }`}
                      title="Save selected driver"
                    >
                      {vehicle.driver ? "Change Driver" : "Save Driver"}
                    </button>
                      </>);
                    })()}
                  </div>
                  {activeDrivers.length === 0 && (
                    <p className="mt-1.5 text-[12px] font-medium text-red-500">Driver not available. Please add new driver.</p>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Form Modal */}
      {showModal && (
        <div
          className={`fixed inset-0 z-[80] bg-slate-900/35 transition-opacity duration-200 ${drawerVisible ? "opacity-100" : "opacity-0"}`}
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeModal();
          }}
        >
          <div className={`absolute inset-y-0 right-0 flex w-full max-w-[1000px] flex-col overflow-y-auto border-l border-slate-200 bg-white shadow-2xl transition-transform duration-200 ease-out vehicle-scroll ${drawerVisible ? "translate-x-0" : "translate-x-full"}`}>
          <div className="sticky top-0 z-20 border-b border-slate-200 bg-white px-5 py-3 sm:px-8">
            <div className="mx-auto flex w-full max-w-[1152px] items-center justify-between">
              <div>
                <h2 className="text-[22px] font-semibold text-[#263648] sm:text-[24px]">
                  {editingVehicle ? "Edit Vehicle" : "Add a New Vehicle"}
                </h2>
                <p className="mt-1 text-[13px] text-slate-500">Enter the vehicle details and upload clear photos.</p>
              </div>
              <button
                onClick={closeModal}
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:border-[#BF9B53] hover:text-[#BF9B53]"
                aria-label="Close vehicle form"
              >
                <FiX size={23} />
              </button>
            </div>
          </div>

          <div className="mx-auto w-full max-w-[1152px] px-5 pb-28 pt-4 sm:px-8 sm:pt-5">

            <Formik
              initialValues={getInitialValues(editingVehicle)}
              validationSchema={validationSchema}
              onSubmit={handleSubmit}
              enableReinitialize
            >
              {({
                values,
                errors,
                touched,
                submitCount,
                setFieldValue,
                setFieldError,
                isSubmitting,
              }) => (
                <Form
                  className="grid grid-cols-1 gap-x-6 gap-y-3 pb-1 sm:grid-cols-2"
                  noValidate
                >
                  {/* Transport Type */}
                  <div>
                    <label className="mb-1.5 block text-[14px] font-medium text-[#27364a]">
                      Transport Type
                    </label>
                    <Field
                      type="text"
                      name="transportType"
                      readOnly
                      className="h-[40px] w-full cursor-not-allowed rounded-md border border-slate-300 bg-[#f1f2f4] px-3 text-[15px] text-[#253348]"
                    />
                  </div>

                  {/* Vehicle Type */}
                  <div>
                    <label className="mb-1.5 block text-[14px] font-medium text-[#27364a]">
                      Vehicle Type
                    </label>
                    <Field
                      as="select"
                      name="vehicleType"
                      className={`w-full rounded-sm px-2.5 py-1.5 ${(touched.vehicleType || submitCount > 0) &&
                        errors.vehicleType
                        ? "border border-red-400"
                        : "border border-slate-300"
                        }`}
                      style={{ height: 40, borderRadius: 6, padding: "0 12px", fontSize: 15, color: "#253348" }}
                    >
                      <option value="">Select Vehicle Type</option>
                      <option value="Truck">Truck</option>
                      <option value="Trailer">Trailer</option>
                      <option value="Other">Other</option>
                    </Field>
                    <ErrorMessage
                      name="vehicleType"
                      component="p"
                      className="text-red-500 text-sm mt-1"
                    />
                  </div>

                  {/* Vehicle Number */}
                  <div>
                    <label className="mb-1.5 block text-[14px] font-medium text-[#27364a]">
                      Vehicle Number
                    </label>
                    <Field
                      type="text"
                      name="vehicleNumber"
                      placeholder="Enter vehicle number"
                      className={`w-full rounded-sm px-2.5 py-1.5 uppercase ${(touched.vehicleNumber || submitCount > 0) &&
                        errors.vehicleNumber
                        ? "border border-red-400"
                        : "border border-slate-300"
                        }`}
                      style={{ height: 40, borderRadius: 6, padding: "0 12px", fontSize: 15, color: "#253348" }}
                      onChange={(e) =>
                        setFieldValue(
                          "vehicleNumber",
                          e.target.value.toUpperCase()
                        )
                      }
                    />
                    <ErrorMessage
                      name="vehicleNumber"
                      component="p"
                      className="text-red-500 text-sm mt-1"
                    />
                  </div>

                  {/* VIN Number (Optional Field) */}
                  <div>
                    <label className="mb-1.5 block text-[14px] font-medium text-[#27364a]">
                      VIN Number (Optional)
                    </label>

                    <Field
                      type="text"
                      name="vinNumber"
                      placeholder="Enter VIN number"
                      className={`w-full rounded-sm px-2.5 py-1.5 uppercase ${(touched.vinNumber || submitCount > 0) &&
                        errors.vinNumber
                        ? "border border-red-400"
                        : "border border-slate-300"
                        }`}
                      style={{ height: 40, borderRadius: 6, padding: "0 12px", fontSize: 15, color: "#253348" }}
                      onChange={(e) =>
                        setFieldValue("vinNumber", e.target.value.toUpperCase())
                      }
                    />

                    <ErrorMessage
                      name="vinNumber"
                      component="p"
                      className="text-red-500 text-sm mt-1"
                    />
                  </div>

                  {/* Number of Stalls */}
                  <div>
                    <label className="mb-1.5 block text-[14px] font-medium text-[#27364a]">
                      Number of Stalls
                    </label>
                    <Field
                      type="text"
                      inputMode="numeric"
                      maxLength={2}
                      name="numberOfStalls"
                      onInput={(e) => {
                        e.currentTarget.value = e.currentTarget.value.replace(/[^0-9]/g, "").slice(0, 2);
                      }}
                      className={`w-full rounded-sm px-2.5 py-1.5 ${(touched.numberOfStalls || submitCount > 0) &&
                        errors.numberOfStalls
                        ? "border border-red-400"
                        : "border border-slate-300"
                        }`}
                      style={{ height: 40, borderRadius: 6, padding: "0 12px", fontSize: 15, color: "#253348" }}
                    />
                    <ErrorMessage
                      name="numberOfStalls"
                      component="p"
                      className="text-red-500 text-sm mt-1"
                    />
                  </div>

                  {/* Trailer Type */}
                  <div>
                    <label className="mb-1.5 block text-[14px] font-medium text-[#27364a]">
                      Stall Type
                    </label>
                    <Field
                      as="select"
                      name="trailerType"
                      className={`w-full rounded-sm px-2.5 py-1.5 ${(touched.trailerType || submitCount > 0) &&
                        errors.trailerType
                        ? "border border-red-400"
                        : "border border-slate-300"
                        }`}
                      style={{ height: 40, borderRadius: 6, padding: "0 12px", fontSize: 15, color: "#253348" }}
                    >
                      <option value="">Select Stall Type</option>
                      {[
                        "Stock Trailer",
                        "Slant Load",
                        "Head to Head",
                        "Semi",
                        "Other",
                      ].map((opt) => (
                        <option key={opt}>{opt}</option>
                      ))}
                    </Field>
                    <ErrorMessage
                      name="trailerType"
                      component="p"
                      className="text-red-500 text-sm mt-1"
                    />
                  </div>

                  {/* Stall Size */}
                  <div className="sm:col-span-2">
                    <label className="mb-1.5 block text-[14px] font-medium text-[#27364a]">
                      Stall Size
                    </label>
                    <Field
                      as="select"
                      name="stallSize"
                      className={`w-full rounded-sm px-2.5 py-1.5 ${(touched.stallSize || submitCount > 0) &&
                        errors.stallSize
                        ? "border border-red-400"
                        : "border border-slate-300"
                        }`}
                      style={{ height: 39, borderRadius: 2, padding: "0 12px", fontSize: 15, color: "#253348" }}
                    >
                      <option value="">Select Stall Size</option>
                      {[
                        "Single Stall",
                        "Stall and a Half",
                        "Box Stall",
                        "Other",
                      ].map((opt) => (
                        <option key={opt}>{opt}</option>
                      ))}
                    </Field>
                    <ErrorMessage
                      name="stallSize"
                      component="p"
                      className="text-red-500 text-sm mt-1"
                    />
                  </div>

                  {/* Images */}
                  <div className="sm:col-span-2">
                    <label className="mb-1.5 block text-[14px] font-medium text-[#27364a]">
                      Upload Vehicle Images
                    </label>
                    <p className="mb-2.5 text-[12px] text-[#718096]">
                      Images must be {MAX_IMAGE_UPLOAD_SIZE_LABEL} or less.
                    </p>
                    <div className="flex min-h-[112px] flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-[#fbfaf8] p-3">
                      {[...Array(5)].map((_, i) => (
                        <div
                          key={i}
                          className="relative flex h-[88px] w-[88px] items-center justify-center overflow-hidden rounded-xl border border-dashed border-slate-300 bg-white transition hover:border-[#BF9B53]"
                        >
                          <input
                            type="file"
                            accept="image/*"
                            className="absolute inset-0 opacity-0 cursor-pointer"
                            onChange={(e) => {
                              const file = e.target.files[0];
                              if (!file) return;
                              const validationError = validateImageUpload(file);
                              if (validationError) {
                                setFieldError("images", validationError);
                                e.target.value = "";
                                return;
                              }
                              const updated = [...values.images];
                              updated[i] = file;
                              setFieldValue("images", updated);
                              setFieldError("images", "");
                              e.target.value = "";
                            }}
                          />
                          {values.images[i] ? (
                            <img
                              src={
                                values.images[i]?.url ||
                                URL.createObjectURL(values.images[i])
                              }
                              alt="preview"
                              className="h-full w-full rounded-[14px] bg-[#f3ecdd] object-contain"
                            />
                          ) : (
                            <RiImageAddLine className="text-2xl text-gray-400" />
                          )}
                        </div>
                      ))}
                    </div>
                    <ErrorMessage
                      name="images"
                      component="p"
                      className="text-red-500 text-sm mt-1"
                    />
                  </div>

                  {/* Notes */}
                  <div className="sm:col-span-2">
                    <label className="mb-1.5 block text-[14px] font-medium text-[#27364a]">
                      Notes
                    </label>
                    <Field
                      as="textarea"
                      name="notes"
                      rows="3"
                      placeholder="Add any additional notes about this vehicle"
                      className="min-h-[82px] w-full rounded-md border border-slate-300 px-3 py-2.5 text-[15px] text-[#253348] placeholder:text-slate-400"
                    />
                  </div>

                  {/* Buttons */}
                  <div className="absolute bottom-0 left-0 right-0 z-20 flex justify-end gap-3 border-t border-slate-200 bg-white px-5 py-2.5 shadow-[0_-8px_20px_rgba(15,23,42,0.04)] sm:px-8">
                    <button
                      type="button"
                      onClick={closeModal}
                      className="h-[40px] rounded-lg border border-slate-400 px-6 text-[15px] text-slate-700 transition hover:bg-slate-50"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className="h-[40px] rounded-lg bg-[#bf9b53] px-7 text-[15px] font-semibold text-white transition hover:opacity-90 disabled:opacity-50"
                    >
                      {editingVehicle ? "Update" : "Save"}
                    </button>
                  </div>
                </Form>
              )}
            </Formik>
          </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default VehiclePage;
