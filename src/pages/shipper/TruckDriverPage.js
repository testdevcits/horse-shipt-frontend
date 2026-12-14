import CustomDropdown from "../../components/common/CustomDropdown";
import React, { useEffect, useState } from "react";
import axios from "axios";
import { useAuth } from "../../contexts/AuthContext";
import { SHIPPER_API_BASE_URL } from "../../config/api";
import { useDriver } from "../../contexts/shipperContext/DriverContext";
import { useVehicle } from "../../contexts/shipperContext/VehicleContext";
import { Formik } from "formik";
import * as Yup from "yup";
import Button from "../../components/common/Button";
import ConfirmModal from "../../components/common/ConfirmModal";
import PageLoader from "../../components/common/PageLoader";
import ClearSearchButton from "../../components/common/ClearSearchButton";
import {
  FiEye,
  FiEyeOff,
  FiFileText,
  FiPhone,
  FiPlus,
  FiPower,
  FiUser,
  FiX,
  FiTrash2,
} from "react-icons/fi";
import { MdEditSquare } from "react-icons/md";
import { TfiEmail } from "react-icons/tfi";
import { FaRegAddressCard } from "react-icons/fa";
import useDebouncedValue from "../../hooks/useDebouncedValue";

const DetailItem = ({ icon, label, value }) => (
  <div className="flex min-w-0 items-center gap-3 px-0 py-3 sm:px-6">

    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded border border-gray-100 bg-white text-[#735D32] shadow-sm">
      {icon}
    </div>

    <div className="min-w-0">
      <p className="font-montserrat text-[12px] font-medium leading-[20px] tracking-[0%] text-[#4B5563]">
        {label}:
      </p>

      <p className="truncate font-montserrat text-[16px] font-semibold leading-[30px] tracking-[0%] text-[#BF9B53]">
        {value || "N/A"}
      </p>
    </div>
  </div>
);

const DriverActionButton = ({ children, icon, tone = "gold", ...props }) => {
  const toneClasses = {
    gold: "border-[#BF9B53] text-gray-700 hover:bg-[#BF9B53]/10",
    red: "border-red-500 text-gray-700 hover:bg-red-50",
  };

  return (
    <button
      type="button"
      className={`inline-flex h-[34px] items-center justify-center gap-2 rounded border bg-white px-4 text-[12px] font-semibold uppercase leading-none transition ${toneClasses[tone]}`}
      {...props}
    >
      <span className={tone === "red" ? "text-red-500" : "text-[#735D32]"}>
        {icon}
      </span>
      {children}
    </button>
  );
};

const TruckDriverPage = () => {
  const { token } = useAuth();
  const [selfDriverEnabled, setSelfDriverEnabled] = useState(() => localStorage.getItem("selfDriverEnabled") === "true");
  const [selfDriverLoading, setSelfDriverLoading] = useState(true);
  const [confirmSelfDriver, setConfirmSelfDriver] = useState(false);
  useEffect(() => {
    if (!token) return;
    setSelfDriverLoading(true);
    axios.get(`${SHIPPER_API_BASE_URL}/profile`, { headers: { Authorization: `Bearer ${token}` } })
      .then((res) => { const enabled = Boolean(res.data?.shipper?.selfDriverEnabled || res.data?.data?.selfDriverEnabled || res.data?.user?.selfDriverEnabled); setSelfDriverEnabled(enabled); localStorage.setItem("selfDriverEnabled", String(enabled)); })
      .catch(() => {})
      .finally(() => setSelfDriverLoading(false));
  }, [token]);
  const toggleSelfDriver = async () => {
    const next = !selfDriverEnabled;
    setSelfDriverLoading(true);
    try {
      await axios.post(`${SHIPPER_API_BASE_URL}/driver-mode`, { enabled: next }, { headers: { Authorization: `Bearer ${token}` } });
      setSelfDriverEnabled(next);
      localStorage.setItem("selfDriverEnabled", String(next));
      window.dispatchEvent(new CustomEvent("selfDriverModeChanged", { detail: next }));
    } finally {
      setSelfDriverLoading(false);
    }
  };
  const {
    drivers = [],
    addDriver,
    updateDriver,
    deleteDriver,
    assignVehicles,
    toggleDriverStatus,
    fetchDrivers,
    pagination,
    loading,
    hasFetchedDrivers,
  } = useDriver() || {};

  const { vehicles = [] } = useVehicle() || {};

  const [showForm, setShowForm] = useState(false);
  const [editingDriver, setEditingDriver] = useState(null);
  const [showPassword, setShowPassword] = useState(false);
  const [selectedDriver, setSelectedDriver] = useState(null);
  const [selectedVehicles, setSelectedVehicles] = useState([]);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const debouncedSearch = useDebouncedValue(search, 350);
  const [confirmDelete, setConfirmDelete] = useState({
    show: false,
    id: null,
  });
  const [confirmDeactivate, setConfirmDeactivate] = useState(null);

  useEffect(() => {
    fetchDrivers?.({
      page,
      limit: 10,
      search: debouncedSearch,
      status,
    });
  }, [debouncedSearch, fetchDrivers, page, status]);

  /* ================= VALIDATION ================= */

  const validationSchema = Yup.object({
    name: Yup.string().trim().required("Driver name is required"),
    email: Yup.string()
      .trim()
      .email("Enter a valid email address")
      .required("Email is required"),
    phone: Yup.string()
      .trim()
      .matches(/^[0-9+\-\s()]{10,15}$/, "Enter a valid phone number")
      .required("Phone number is required"),
    licenseNumber: Yup.string().trim().required("License number is required"),
    password: editingDriver
      ? Yup.string()
      : Yup.string()
        .min(8, "Password must be at least 8 characters")
        .required("Password is required"),
    notes: Yup.string().trim(),
  });

  const initialValues = {
    name: editingDriver?.name || "",
    email: editingDriver?.email || "",
    phone: editingDriver?.phone || "",
    licenseNumber: editingDriver?.licenseNumber || "",
    password: "",
    notes: editingDriver?.notes || "",
  };

  /* ================= SUBMIT ================= */

  const handleSubmit = async (values, { resetForm }) => {
    let result = { success: false };

    if (editingDriver) {
      result = await updateDriver(editingDriver._id, values);
    } else {
      result = await addDriver(values);
    }

    if (result?.success) {
      resetForm();
      setEditingDriver(null);
      setShowForm(false);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  /* ================= DELETE ================= */

  const confirmDeleteDriver = async () => {
    const result = await deleteDriver(confirmDelete.id);
    setConfirmDelete({ show: false, id: null });

    if (result?.success) {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  /* ================= ASSIGN ================= */

  const handleAssignVehicles = async () => {
    if (!selectedDriver || !selectedVehicles.length) return;

    const result = await assignVehicles(selectedDriver._id, {
      vehicleIds: selectedVehicles,
    });

    if (result?.success) {
      setSelectedDriver(null);
      setSelectedVehicles([]);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  /* ================= STATUS ================= */

  const handleToggleStatus = async (driver) => {
    if (driver.isActive) {
      setConfirmDeactivate(driver);
      return;
    }

    await updateDriverStatus(driver, true);
  };

  const updateDriverStatus = async (driver, isActive) => {
    const result = await toggleDriverStatus(driver._id, isActive);

    if (result?.success) {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
    setConfirmDeactivate(null);
  };

  if (loading && !hasFetchedDrivers) {
    return (
      <div className="min-h-[520px] w-full">
        <PageLoader text="Loading drivers..." fullScreen={false} />
      </div>
    );
  }

  return (
    <div className="w-full mx-auto font-montserrat">
      {/* HEADER */}
      <div className="mb-4 rounded-xl bg-[#24211d] p-4 text-white shadow-sm">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="page-title !text-white">
          Truck Drivers
        </h1>

        <Button
          className="h-[34px] min-h-0 self-start rounded px-4 text-[11px] font-bold uppercase sm:self-auto"
          disabled={loading}
	          onClick={() => {
	            setShowForm(!showForm);
	            setEditingDriver(null);
	            setShowPassword(false);
	          }}
        >
          {showForm ? (
            <span className="flex gap-1 items-center">
              <FiX /> Close
            </span>
          ) : (
            <span className="flex items-center gap-2">
              <FiPlus size={16} />
              Add New Driver
            </span>
          )}
        </Button>
        </div>
        <p className="page-subtitle !text-slate-300">Manage who drives your shipments</p>
        <div className="mt-3 grid grid-cols-3 gap-2">
          {[['Total drivers', drivers?.length || 0], ['Active', (drivers || []).filter((d) => d.isActive).length], ['Inactive', (drivers || []).filter((d) => !d.isActive).length]].map(([label, value]) => <div key={label} className="rounded-lg bg-[#37332e] p-3"><p className="text-[10px] text-slate-300">{label}</p><strong className="text-xl text-white">{value}</strong></div>)}
        </div>
      </div>
      <div className="mb-4 flex items-center justify-between rounded border border-[#BF9B53]/40 bg-[#BF9B53]/10 p-3">
        <div><p className="font-semibold text-slate-900">Are you also the driver?</p><p className="text-sm text-slate-600">Enable driver tools on this shipper account.</p></div>
        <Button disabled={selfDriverLoading} onClick={() => setConfirmSelfDriver(true)}>{selfDriverLoading ? "Loading..." : selfDriverEnabled ? "Disable Driver Mode" : "Make Me Driver"}</Button>
      </div>
      <ConfirmModal
        show={confirmSelfDriver}
        title={selfDriverEnabled ? "Disable Driver Mode" : "Make Me Driver"}
        message={selfDriverEnabled ? "Driver tools will be disabled for this shipper account." : "This will enable driver tools on your shipper account. You can switch back later."}
        confirmText={selfDriverLoading ? "Saving..." : selfDriverEnabled ? "Disable" : "Enable Driver Mode"}
        confirmDisabled={selfDriverLoading}
        onConfirm={async () => { await toggleSelfDriver(); setConfirmSelfDriver(false); }}
        onCancel={() => setConfirmSelfDriver(false)}
      />

      {/* LOADER */}
      {loading && hasFetchedDrivers && (
        <div className="mb-4 border border-[#F1DEB2] bg-[#FFF9EC] px-4 py-3 text-sm font-semibold text-[#735D32]">
          Refreshing driver list...
        </div>
      )}

      {!showForm && (
        <div className="mb-4 grid grid-cols-1 gap-2 sm:grid-cols-[1fr_180px]">
          <div className="relative">
            <input
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
              placeholder="Search by name, license, email or phone"
              className="h-10 w-full border border-gray-300 bg-white px-3 pr-10 text-sm font-semibold text-[#111827] outline-none transition focus:border-[#BF9B53]"
            />
            <ClearSearchButton value={search} onClear={() => { setSearch(""); setPage(1); }} />
          </div>
          <CustomDropdown
            value={status}
            onChange={(event) => {
              setStatus(event.target.value);
              setPage(1);
            }}
            className="h-10 border border-gray-300 bg-white px-3 text-sm font-semibold text-[#111827] outline-none transition focus:border-[#BF9B53]"
          >
            <option value="">All statuses</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </CustomDropdown>
        </div>
      )}

      {/* FORM */}
      {showForm && (
        <div className="mb-8 border border-gray-200 bg-white px-5 py-6 shadow-sm sm:px-7 lg:px-8">
          <div className="mb-6 border-b border-gray-200 pb-4">
            <h2 className="font-montserrat text-[20px] font-semibold leading-7 text-[#111827]">
              {editingDriver ? "Edit Driver" : "Add Driver"}
            </h2>
            <p className="mt-1 text-[13px] font-medium leading-5 text-[#6B7280]">
              Enter the driver's contact details and license information.
            </p>
          </div>

          <Formik
            initialValues={initialValues}
            validationSchema={validationSchema}
            enableReinitialize
            onSubmit={handleSubmit}
          >
            {({
              values,
              errors,
              touched,
              submitCount,
              isSubmitting,
              handleChange,
              handleBlur,
              handleSubmit,
            }) => (
              <form
                onSubmit={handleSubmit}
                className="grid grid-cols-1 gap-6"
                noValidate
              >
                <div>
                  <p className="mb-3 text-[12px] font-bold uppercase tracking-wide text-[#735D32]">
                    Contact Information
                  </p>
                  <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
                  {[
                    {
                      name: "name",
                      label: "Driver Name",
                      helper: "Full legal or display name.",
                      required: true,
                    },
                    {
                      name: "email",
                      label: "Email Address",
                      helper: "Used for driver login and notifications.",
                      type: "email",
                      required: true,
                    },
                    {
                      name: "phone",
                      label: "Phone Number",
                      helper: "Include country code if needed.",
                      required: true,
                    },
                  ].map((field) => (
                    <div key={field.name}>
                      <label
                        htmlFor={`driver-${field.name}`}
                        className="mb-2 block font-montserrat text-[13px] font-semibold leading-5 text-[#111827]"
                      >
                        {field.label}
                        {field.required && (
                          <span className="ml-1 text-red-500">*</span>
                        )}
                      </label>
                      <div className="relative">
                        <input
                          id={`driver-${field.name}`}
                          type={
                            field.name === "password"
                              ? showPassword
                                ? "text"
                                : "password"
                              : field.type || "text"
                          }
                          name={field.name}
                          placeholder=""
                          value={values[field.name]}
                          onChange={handleChange(field.name)}
                          onBlur={handleBlur(field.name)}
                          className={`h-[46px] w-full border bg-white px-4 font-montserrat text-[14px] font-semibold text-[#111827] outline-none transition focus:border-[#BF9B53] focus:bg-[#FFFDF8] ${
                            field.name === "password" ? "pr-12" : ""
                          } ${
                            (touched[field.name] || submitCount > 0) &&
                            errors[field.name]
                              ? "border-red-300 bg-red-50"
                              : "border-gray-300"
                          }`}
                        />
                        {field.name === "password" && (
                          <button
                            type="button"
                            onClick={() => setShowPassword((prev) => !prev)}
                            className="absolute right-3 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center text-[#6B7280] transition hover:text-[#735D32]"
                            aria-label={
                              showPassword ? "Hide password" : "Show password"
                            }
                            title={showPassword ? "Hide password" : "Show password"}
                          >
                            {showPassword ? (
                              <FiEyeOff size={18} />
                            ) : (
                              <FiEye size={18} />
                            )}
                          </button>
                        )}
                      </div>
                      <p className="mt-1.5 min-h-[16px] text-[11px] font-medium leading-4 text-[#6B7280]">
                        {field.helper}
                      </p>
                      {(touched[field.name] || submitCount > 0) &&
                        errors[field.name] && (
                          <p className="mt-1 text-[11px] font-semibold text-red-500">
                            {errors[field.name]}
                          </p>
                        )}
                    </div>
                  ))}
                  </div>
                </div>

                <div>
                  <p className="mb-3 text-[12px] font-bold uppercase tracking-wide text-[#735D32]">
                    License & Access
                  </p>
                  <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
                  {[
                    {
                      name: "licenseNumber",
                      label: "License Number",
                      helper: "Driver license or transport permit number.",
                      required: true,
                    },
                    {
                      name: "password",
                      label: editingDriver ? "New Password" : "Password",
                      helper: editingDriver
                        ? "Leave blank to keep current password"
                        : "Create login password",
                      type: "password",
                      required: !editingDriver,
                    },
                  ].map((field) => (
                    <div key={field.name}>
                      <label
                        htmlFor={`driver-${field.name}`}
                        className="mb-2 block font-montserrat text-[13px] font-semibold leading-5 text-[#111827]"
                      >
                        {field.label}
                        {field.required && (
                          <span className="ml-1 text-red-500">*</span>
                        )}
                      </label>
                      <div className="relative">
                        <input
                          id={`driver-${field.name}`}
                          type={
                            field.name === "password"
                              ? showPassword
                                ? "text"
                                : "password"
                              : field.type || "text"
                          }
                          name={field.name}
                          placeholder=""
                          value={values[field.name]}
                          onChange={handleChange(field.name)}
                          onBlur={handleBlur(field.name)}
                          className={`h-[46px] w-full border bg-white px-4 font-montserrat text-[14px] font-semibold text-[#111827] outline-none transition focus:border-[#BF9B53] focus:bg-[#FFFDF8] ${
                            field.name === "password" ? "pr-12" : ""
                          } ${
                            (touched[field.name] || submitCount > 0) &&
                            errors[field.name]
                              ? "border-red-300 bg-red-50"
                              : "border-gray-300"
                          }`}
                        />
                        {field.name === "password" && (
                          <button
                            type="button"
                            onClick={() => setShowPassword((prev) => !prev)}
                            className="absolute right-3 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center text-[#6B7280] transition hover:text-[#735D32]"
                            aria-label={
                              showPassword ? "Hide password" : "Show password"
                            }
                            title={showPassword ? "Hide password" : "Show password"}
                          >
                            {showPassword ? (
                              <FiEyeOff size={18} />
                            ) : (
                              <FiEye size={18} />
                            )}
                          </button>
                        )}
                      </div>
                      <p className="mt-1.5 min-h-[16px] text-[11px] font-medium leading-4 text-[#6B7280]">
                        {field.helper}
                      </p>
                      {(touched[field.name] || submitCount > 0) &&
                        errors[field.name] && (
                          <p className="mt-1 text-[11px] font-semibold text-red-500">
                            {errors[field.name]}
                          </p>
                        )}
                    </div>
                  ))}
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="driver-notes"
                    className="mb-2 block font-montserrat text-[13px] font-semibold leading-5 text-[#111827]"
                  >
                    Notes
                  </label>
                  <textarea
                    id="driver-notes"
                    name="notes"
                    placeholder=""
                    value={values.notes}
                    onChange={handleChange("notes")}
                    onBlur={handleBlur("notes")}
                    className="h-[96px] w-full resize-none border border-gray-300 bg-white px-4 py-3 font-montserrat text-[14px] font-semibold text-[#111827] outline-none transition focus:border-[#BF9B53] focus:bg-[#FFFDF8]"
                  />
                  <p className="mt-1.5 text-[11px] font-medium leading-4 text-[#6B7280]">
                    Add shift details, availability, or internal notes.
                  </p>
                </div>

                <div className="flex justify-end gap-3 border-t border-gray-200 pt-5">
                  <button
                    type="button"
                    onClick={() => setShowForm(false)}
                    disabled={isSubmitting || loading}
                    className="h-[38px] min-w-[96px] border border-[#BF9B53] bg-white px-5 font-montserrat text-[11px] font-bold uppercase text-[#4B5563] transition hover:bg-[#BF9B53]/5"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting || loading}
                    className="h-[38px] min-w-[96px] bg-[#BF9B53] px-5 font-montserrat text-[11px] font-bold uppercase text-white transition hover:bg-[#a8863f] disabled:opacity-60"
                  >
                    {isSubmitting || loading ? "Saving..." : editingDriver ? "Update" : "Save"}
                  </button>
                </div>
              </form>
            )}
          </Formik>
        </div>
      )}

      {/* DRIVER LIST */}
      {!showForm &&
        !loading &&
        (drivers.length === 0 ? (
          <div className="flex items-center justify-center min-h-[600px]  border border-dashed border-[#BF9B53] rounded-md">
            <div className="text-center text-sm text-gray-600">
              Driver not available. Please add new driver.
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5">
            {drivers.map((driver) => (
              <div
                key={driver._id}
                className="w-full bg-white px-4 py-5 shadow-sm transition-all hover:shadow-md sm:px-5 lg:px-6"
              >
                <div className="mb-5 flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                  <div className="flex items-center gap-3 sm:gap-4">
                    {driver.profileImage?.url ? (
                      <img
                        src={driver.profileImage.url}
                        alt={driver.name}
                        className="h-[58px] w-[58px] rounded-full border border-[#F8EAC8] object-cover sm:h-[60px] sm:w-[60px]"
                      />
                    ) : (
                      <div className="flex h-[56px] w-[56px] shrink-0 items-center justify-center rounded-full bg-[#FFF1D5] text-[26px] font-bold leading-none text-gray-950 sm:h-[60px] sm:w-[60px] sm:text-[28px]">
                        {driver.name?.charAt(0)?.toUpperCase() || "D"}
                      </div>
                    )}

                    <div className="min-w-0">
                      <h2 className="truncate font-montserrat text-[16px] font-semibold leading-[26px] text-[#4B5563] sm:text-[18px] sm:leading-[30px]">
                        {driver.name || "N/A"}
                      </h2>
                      <span
                        className={`mt-1 inline-flex h-[24px] items-center gap-2 rounded-full border px-3 text-[12px] font-medium ${driver.isActive
                            ? "border-emerald-600 bg-emerald-50 text-emerald-700"
                            : "border-red-500 bg-red-50 text-red-600"
                          }`}
                      >
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${driver.isActive ? "bg-emerald-600" : "bg-red-500"
                            }`}
                        />
                        {driver.isActive ? "Active" : "Inactive"}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2 lg:justify-end">
                    <DriverActionButton
                      icon={<MdEditSquare size={16} />}
                      onClick={() => {
                        setEditingDriver(driver);
                        setShowForm(true);
                      }}
                    >
                      Edit
                    </DriverActionButton>

                    <DriverActionButton
                      icon={<FiPower size={16} />}
                      onClick={() => handleToggleStatus(driver)}
                    >
                      {driver.isActive ? "Deactivate" : "Activate"}
                    </DriverActionButton>
                    <DriverActionButton
                      icon={<FiTrash2 size={16} />}
                      onClick={() => setConfirmDelete({ show: true, id: driver._id })}
                      tone="red"
                    >
                      Delete Driver
                    </DriverActionButton>
                  </div>
                </div>

                <div className="relative isolate grid grid-cols-1 bg-[#F7F7F7] px-4 sm:grid-cols-2 lg:grid-cols-4">
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute left-1/4 top-1/2 z-10 hidden h-[42px] w-px -translate-x-1/2 -translate-y-1/2 bg-[#E5E7EB] lg:block"
                  />
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute left-1/2 top-1/2 z-10 hidden h-[42px] w-px -translate-x-1/2 -translate-y-1/2 bg-[#E5E7EB] lg:block"
                  />
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute left-3/4 top-1/2 z-10 hidden h-[42px] w-px -translate-x-1/2 -translate-y-1/2 bg-[#E5E7EB] lg:block"
                  />
                  <DetailItem
                    icon={<FiUser size={18} />}
                    label="Name"
                    value={driver.name}
                  />
                  <DetailItem
                    icon={<FaRegAddressCard size={18} />}
                    label="License"
                    value={driver.licenseNumber}
                  />
                  <DetailItem
                    icon={<TfiEmail size={17} />}
                    label="Email"
                    value={driver.email}
                  />
                  <DetailItem
                    icon={<FiPhone size={17} />}
                    label="Phone"
                    value={driver.phone}
                  />
                </div>

                <div className="mt-5 flex min-w-0 items-start gap-2 text-sm">
                  <FiFileText
                    size={20}
                    className="mt-0.5 shrink-0 text-[#735D32]"
                  />
                  <p className="min-w-0 break-words text-gray-600">
                    <span className="font-montserrat text-[14px] font-semibold leading-[24px] tracking-[0%] text-[#BF9B53]">
                      Notes:
                    </span>{" "}
                    <span className="font-montserrat text-[14px] font-semibold leading-[24px] tracking-[0%] text-[#4B5563]">
                      {driver.notes || "N/A"}
                    </span>
                  </p>
                </div>
              </div>
            ))}
          </div>
        ))}

      {!showForm && !loading && (pagination?.totalPages || 1) > 1 && (
        <div className="mt-5 flex flex-col items-center justify-between gap-3 border border-gray-200 bg-white px-4 py-3 sm:flex-row">
          <p className="text-sm font-semibold text-gray-600">
            Page {pagination?.page || page} of {pagination?.totalPages || 1}
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={(pagination?.page || page) <= 1 || loading}
              onClick={() => setPage((prev) => Math.max(prev - 1, 1))}
              className="h-9 border border-[#BF9B53] px-4 text-xs font-bold uppercase text-[#735D32] disabled:cursor-not-allowed disabled:opacity-50"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={
                (pagination?.page || page) >= (pagination?.totalPages || 1) ||
                loading
              }
              onClick={() =>
                setPage((prev) =>
                  Math.min(prev + 1, pagination?.totalPages || prev + 1)
                )
              }
              className="h-9 bg-[#BF9B53] px-4 text-xs font-bold uppercase text-white disabled:cursor-not-allowed disabled:opacity-50"
            >
              Next
            </button>
          </div>
        </div>
      )}

      {/* ASSIGN VEHICLE MODAL */}
      {selectedDriver && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
          <div className="bg-white p-5 rounded-xl w-full max-w-md">
            <h3 className="font-semibold mb-3">
              Assign Vehicles – {selectedDriver.name}
            </h3>

            {vehicles.map((v) => (
              <label key={v._id} className="flex gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={selectedVehicles.includes(v._id)}
                  onChange={(e) =>
                    setSelectedVehicles((prev) =>
                      e.target.checked
                        ? [...prev, v._id]
                        : prev.filter((id) => id !== v._id)
                    )
                  }
                />
                {v.vehicleNumber}
              </label>
            ))}

            <div className="flex justify-end gap-2 mt-4">
              <Button onClick={handleAssignVehicles} disabled={loading}>
                {loading ? "Assigning..." : "Assign"}
              </Button>
              <Button
                variant="secondary"
                onClick={() => setSelectedDriver(null)}
              >
                Cancel
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* DELETE MODAL */}
      <ConfirmModal
        show={confirmDelete.show}
        title="Delete Driver"
        message={
          <div className="space-y-3 text-sm text-gray-700">
            <p>Are you sure you want to delete this driver?</p>

            <div className="bg-red-50 border border-red-200 rounded-lg p-3 space-y-2">
              <p className="text-red-600 font-semibold">Important Notice</p>

              <ul className="list-disc pl-4 text-xs space-y-1">
                <li>Driver will be permanently removed</li>
                <li>Any assigned shipments may be affected</li>
              </ul>
            </div>

            <div className="bg-gradient-to-r from-[#BF9B53]/10 to-transparent border-l-4 border-[#BF9B53] text-xs p-4">
              Please make sure this driver is not assigned to any active
              shipment before deleting.
            </div>
          </div>
        }
        onConfirm={confirmDeleteDriver}
        onCancel={() => setConfirmDelete({ show: false, id: null })}
      />
      <ConfirmModal
        show={Boolean(confirmDeactivate)}
        title="Deactivate Driver"
        message={`Are you sure you want to deactivate ${confirmDeactivate?.name || "this driver"}?`}
        confirmText="Deactivate"
        onConfirm={() =>
          confirmDeactivate && updateDriverStatus(confirmDeactivate, false)
        }
        onCancel={() => setConfirmDeactivate(null)}
      />
    </div>
  );
};

export default TruckDriverPage;
