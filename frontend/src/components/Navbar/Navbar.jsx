import { useLocation, useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import Modal from "react-modal";

import ProfileInfo from "../Cards/ProfileInfo";
import SearchBar from "../SearchBar/SearchBar";
import PasswordInput from "../Input/PasswordInput";

import logo from "../../../public/DoAble.svg";
import axiosInstance from "../../utils/axiosInstance";
import { toastError, toastLoading, toastSuccess } from "../../utils/toast";
import toast from "react-hot-toast";

const OTP_STATE_STORAGE_KEY = "otpVerificationState";

const Navbar = ({ userInfo, handleSearchNotes, handleClearSearch }) => {
  const navigate = useNavigate();
  const location = useLocation();

  const [searchValue, setSearchValue] = useState("");
  const [password, setPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [error, setError] = useState("");
  const [verificationToken, setVerificationToken] = useState(
    () => location.state?.verificationToken || "",
  );
  const [loading, setLoading] = useState(false);

  // action: delete | deactivate | reset
  // step: password | confirm | newPassword
  const [modal, setModal] = useState(() => {
    const action = location.state?.otpVerifiedAction;
    const token = location.state?.verificationToken;
    if (action && token && ["delete", "deactivate", "reset"].includes(action)) {
      return {
        isOpen: true,
        action,
        step: action === "reset" ? "newPassword" : "confirm",
      };
    }
    return {
      isOpen: false,
      action: "",
      step: "password",
    };
  });

  useEffect(() => {
    if (location.state?.otpVerifiedAction) {
      navigate(location.pathname, { replace: true, state: null });
    }
  }, [location.pathname, location.state, navigate]);

  const actionConfig = {
    delete: {
      title: "Delete my Account",
      description:"Your account and all associated notes will be permanently deleted.",
      verifyEndpoint: "/verify-delete-password",
      tokenField: "deleteToken",
      confirmTitle: "Are you sure?",
      confirmText:"This action cannot be undone. Your account and notes will be deleted permanently.",
      confirmButton: "Yes, Delete Account",
      loadingText: "Deleting account...",
    },
    deactivate: {
      title: "Deactivate my Account",
      description: "Enter your current password to continue.",
      verifyEndpoint: "/verify-deactivate-password",
      tokenField: "verificationToken",
      confirmTitle: "Deactivate your account?",
      confirmText:"Your account will be disabled, and you will be logged out. Your notes will be retained.",
      confirmButton: "Yes, Deactivate",
      loadingText: "Deactivating account...",
    },
    reset: {
      title: "Reset Password",
      description: "Verify your current password before setting a new one.",
      verifyEndpoint: "/verify-reset-password",
      tokenField: "verificationToken",
    },
  };

  const openModal = (action) => {
    setPassword("");
    setNewPassword("");
    setError("");
    setVerificationToken("");

    setModal({
      isOpen: true,
      action,
      step: "password",
    });
  };

  const closeModal = () => {
    if (loading) return;

    setModal({ isOpen: false, action: "", step: "password" });
    setPassword("");
    setNewPassword("");
    setError("");
    setVerificationToken("");
  };

  // Step 1: Verify current password and send OTP
  const handleVerifyPassword = async (e) => {
    e.preventDefault();
    if (loading) return;
    setError("");

    if (!password) {
      setError("Please enter your current password.");
      return;
    }

    const config = actionConfig[modal.action];

    setLoading(true);

    try {
      const response = await axiosInstance.post(config.verifyEndpoint, {
        password,
      });

      if (!response.data?.requiresOtp || !response.data?.purpose) {
        setError("Unable to initiate OTP verification. Please try again.");
        return;
      }

      const otpState = {
        purpose: response.data.purpose,
        email: response.data.email || userInfo?.email || "",
        resendCooldown: response.data.resendCooldown || 60,
      };

      sessionStorage.setItem(OTP_STATE_STORAGE_KEY, JSON.stringify(otpState));
      setPassword("");
      setModal({ isOpen: false, action: "", step: "password" });
      navigate("/verify-otp", { state: otpState });
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to verify your password.",
      );
    } finally {
      setLoading(false);
    }
  };

  // Step 2: Perform delete or deactivate
  const handleConfirmAction = async () => {
    if (!verificationToken) {
      setError("Please verify your password again.");
      setModal((previous) => ({ ...previous, step: "password" }));
      return;
    }

    setError("");
    setLoading(true);

    const action = modal.action;
    const config = actionConfig[action];
    const toastId = toastLoading(config.loadingText);

    try {
      let response;

      if (action === "delete") {
        response = await axiosInstance.delete("/delete-user", {
          headers: { "x-delete-token": verificationToken },
        });
      } else {
        response = await axiosInstance.patch(
          "/deactivate-account",
          {},
          {
            headers: { "x-verification-token": verificationToken },
          },
        );
      }

      toast.dismiss(toastId);
      toastSuccess(response.data.message || "Action completed successfully");

      localStorage.clear();
      setModal({ isOpen: false, action: "", step: "password" });
      navigate("/login", { replace: true });
    } catch (err) {
      toast.dismiss(toastId);
      toastError(
        err.response?.data?.message || "Unable to complete this action.",
      );
    } finally {
      setLoading(false);
    }
  };

  // Reset password after verifying current password and OTP
  const handleResetPassword = async (e) => {
    e.preventDefault();
    if (loading) return;
    setError("");

    if (!newPassword || newPassword.length < 8) {
      setError("Your new password must contain at least 8 characters.");
      return;
    }

    if (!verificationToken) {
      setError("Please verify your current password again.");
      setModal((previous) => ({ ...previous, step: "password" }));
      return;
    }

    setLoading(true);

    try {
      const response = await axiosInstance.patch(
        "/reset-password",
        { newPassword },
        {
          headers: { "x-verification-token": verificationToken },
        },
      );

      toastSuccess(response.data.message || "Password reset successfully");
      closeModal();
    } catch (err) {
      setError(err.response?.data?.message || "Unable to reset your password.");
    } finally {
      setLoading(false);
    }
  };

  // Logout Route
  const handleLogout = () => {
    localStorage.clear();
    navigate("/login", { replace: true });
  };

  // Search Value 
  const handleSearchValue = () => {
    if (searchValue.trim()) handleSearchNotes(searchValue);
  };

  // Clear Searched Value
  const onClearSearchValue = () => {
    setSearchValue("");
    handleClearSearch();
  };

  const config = actionConfig[modal.action];

  return (
    <div className="flex items-center justify-between bg-white px-6 py-2 drop-shadow">
      <h2 className="flex items-center gap-0.5 py-2 text-xl font-medium text-black">
        <img src={logo} alt="Company Logo" width="18" />
        DoAble
      </h2>

      <SearchBar
        value={searchValue}
        onChange={({ target }) => setSearchValue(target.value)}
        handleSearch={handleSearchValue}
        onClearSearch={onClearSearchValue}
      />

      <ProfileInfo
        userInfo={userInfo}
        onResetPassword={() => openModal("reset")}
        onDeactiveAccount={() => openModal("deactivate")}
        onDeleteAccount={() => openModal("delete")}
        onLogout={handleLogout}
      />

      {/* One reusable modal for all account actions */}
      <Modal
        isOpen={modal.isOpen}
        onRequestClose={closeModal}
        contentLabel={config?.title || "Account action"}
        ariaHideApp={false}
        style={{
          overlay: {
            backgroundColor: "rgba(0, 0, 0, 0.3)",
            backdropFilter: "blur(3px)",
            zIndex: 1000,
          },
        }}
        className="bg-white p-5 rounded lg:w-2/5 min-w-2/5 max-w-4/5 max-h-fit mx-auto my-auto mt-10 md:mt-20"
      >
        {config && (
          <div>
            {modal.step === "password" && (
              <form onSubmit={handleVerifyPassword}>
                <h3 className="text-xl font-semibold text-slate-900">
                  {config.title}
                </h3>

                <p className="mt-2 text-sm text-slate-600">
                  {config.description}
                </p>

                <label className="mb-2 mt-5 block text-sm font-medium text-slate-700">
                  Current Password
                </label>

                <PasswordInput
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your current password"
                />

                {error && (
                  <p role="alert" className="mt-2 text-sm text-red-500">
                    {error}
                  </p>
                )}

                <div className="mt-6 flex justify-end gap-3">
                  <button
                    type="button"
                    onClick={closeModal}
                    disabled={loading}
                    className="btn-white"
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    disabled={loading || !password}
                    className="btn-red"
                  >
                    {loading ? "Verifying..." : "Next"}
                  </button>
                </div>
              </form>
            )}

            {modal.step === "confirm" && (
              <div>
                <h3 className="text-xl font-semibold text-slate-900">
                  {config.confirmTitle}
                </h3>

                <p className="mt-2 text-sm leading-6 text-slate-600">
                  {config.confirmText}
                </p>

                <div className="mt-6 flex justify-end gap-3">
                  <button
                    type="button"
                    onClick={closeModal}
                    disabled={loading}
                    className="btn-white"
                  >
                    No, Cancel
                  </button>

                  <button
                    type="button"
                    onClick={handleConfirmAction}
                    disabled={loading}
                    className="btn-red"
                  >
                    {loading ? "Processing..." : config.confirmButton}
                  </button>
                </div>

                {error && (
                  <p role="alert" className="mt-2 text-sm text-red-500">
                    {error}
                  </p>
                )}
              </div>
            )}

            {modal.step === "newPassword" && (
              <form onSubmit={handleResetPassword}>
                <h3 className="text-xl font-semibold text-slate-900">
                  Set New Password
                </h3>

                <label className="mb-2 mt-5 block text-sm font-medium text-slate-700">
                  New Password
                </label>

                <PasswordInput
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Enter your new password"
                />

                {error && (
                  <p role="alert" className="mt-2 text-sm text-red-500">
                    {error}
                  </p>
                )}

                <div className="mt-6 flex justify-end gap-3">
                  <button
                    type="button"
                    onClick={closeModal}
                    disabled={loading}
                    className="btn-white"
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    disabled={loading || !newPassword}
                    className="btn-primary w-fit text-sm text-white disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {loading ? "Updating..." : "Update Password"}
                  </button>
                </div>
              </form>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
};

export default Navbar;
