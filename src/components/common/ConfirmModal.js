import React from "react";
import { FiX } from "react-icons/fi";

const ConfirmModal = ({
  show,
  title,
  message,
  onConfirm,
  onCancel,
  confirmText = "Confirm",
  confirmDisabled = false,
}) => {
  if (!show) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-40 flex items-center  font-montserrat justify-center z-50 px-4">
      <div className="bg-white rounded-md shadow-lg w-full max-w-xl p-6 relative">
        {/* Close button */}
        <button
          onClick={onCancel}
          className="absolute top-3 right-3 text-gray-500 hover:text-gray-700"
        >
          <FiX size={20} />
        </button>

        {/* Title */}
        <h2 className="text-lg font-semibold text-gray-800 mb-2">{title}</h2>

        {/* Message */}
        <p className="text-sm text-gray-600 mb-6">{message}</p>

        {/* Buttons */}
        <div className="flex justify-end gap-3">
          <button
            onClick={onCancel}
            className="px-4 py-2 rounded-sm border border-gray-400 text-gray-700 bg-gray-100 hover:bg-gray-200 transition text-sm"
          >
            Cancel
          </button>
          <button
            onClick={onConfirm}
            disabled={confirmDisabled}
            className="px-4 py-2 rounded-sm bg-red-500 text-white hover:bg-red-600 transition text-sm disabled:opacity-60 disabled:cursor-wait"
          >
            {confirmText}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ConfirmModal;
