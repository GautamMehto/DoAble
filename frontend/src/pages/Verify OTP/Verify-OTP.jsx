import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import OtpInput from "react-otp-input";
import axiosInstance from "../../utils/axiosInstance";
import logo from "../../../public/DoAble.svg";

const OTP_STATE_STORAGE_KEY = "otpVerificationState";

const PURPOSE_CONFIG = {
  signup: {
    title: "Verify Email",
    subtitle: "Enter the 6-digit verification code sent to",
    verifyEndpoint: "/verify-signup-otp",
    dashboardAction: null,
  },
  "reset-password": {
    title: "Verify Password Reset",
    subtitle: "Enter the 6-digit verification code sent to",
    verifyEndpoint: "/verify-reset-otp",
    tokenField: "verificationToken",
    dashboardAction: "reset",
  },
  "deactivate-account": {
    title: "Verify Account Deactivation",
    subtitle: "Enter the 6-digit verification code sent to",
    verifyEndpoint: "/verify-deactivate-otp",
    tokenField: "verificationToken",
    dashboardAction: "deactivate",
  },
  "delete-account": {
    title: "Verify Account Deletion",
    subtitle: "Enter the 6-digit verification code sent to",
    verifyEndpoint: "/verify-delete-otp",
    tokenField: "deleteToken",
    dashboardAction: "delete",
  },
};

function getInitialVerificationContext(locationState) {
  if (locationState?.purpose && PURPOSE_CONFIG[locationState.purpose]) {
    return locationState;
  }

  try {
    const saved = sessionStorage.getItem(OTP_STATE_STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (parsed?.purpose && PURPOSE_CONFIG[parsed.purpose]) {
        return parsed;
      }
    }
  } catch {
    // ignore invalid sessionStorage state
  }

  return null;
}

const VerifyOTP = () => {
  const location = useLocation();
  const navigate = useNavigate();

  const context = getInitialVerificationContext(location.state);
  const [otp, setOtp] = useState("");
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [isVerifying, setIsVerifying] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [countdown, setCountdown] = useState(() =>
    context?.resendCooldown ? Number(context.resendCooldown) : 60,
  );

  const purpose = context?.purpose || "";
  const email = context?.email || "";
  const config = PURPOSE_CONFIG[purpose];

  useEffect(() => {
    if (countdown <= 0) return undefined;

    const timer = setInterval(() => {
      setCountdown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);

    return () => clearInterval(timer);
  }, [countdown]);

  const clearStoredContext = () => {
    sessionStorage.removeItem(OTP_STATE_STORAGE_KEY);
  };

  const handleVerifyOTP = async (e) => {
    e.preventDefault();
    if (!config || otp.length !== 6 || isVerifying || isResending) return;

    setError("");
    setSuccessMessage("");
    setIsVerifying(true);

    try {
      const payload = purpose === "signup" ? { email, otp } : { otp };
      const response = await axiosInstance.post(config.verifyEndpoint, payload);

      clearStoredContext();

      if (purpose === "signup") {
        setSuccessMessage(
          response.data?.message || "Email verified successfully!",
        );
        navigate("/login", {
          replace: true,
          state: {
            message:
              response.data?.message ||
              "Email verified successfully. Please log in.",
          },
        });
        return;
      }

      const token = response.data?.[config.tokenField];
      if (!token) {
        setError("Verification succeeded, but authorization token is missing.");
        return;
      }

      navigate("/dashboard", {
        replace: true,
        state: {
          otpVerifiedAction: config.dashboardAction,
          verificationToken: token,
        },
      });
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to verify OTP. Please try again.",
      );
    } finally {
      setIsVerifying(false);
    }
  };

  const handleResendOTP = async () => {
    if (!config || countdown > 0 || isResending || isVerifying) return;

    setError("");
    setSuccessMessage("");
    setIsResending(true);

    try {
      const payload =
        purpose === "signup" ? { purpose, email } : { purpose };

      const response = await axiosInstance.post("/resend-otp", payload);
      setOtp("");
      setCountdown(response.data?.resendCooldown || 60);
      setSuccessMessage(
        response.data?.message || "A new OTP has been sent to your email.",
      );
    } catch (err) {
      const retryAfter = err.response?.data?.retryAfter;
      if (retryAfter) {
        setCountdown(Number(retryAfter));
      }
      setError(
        err.response?.data?.message ||
          "Unable to resend OTP. Please try again.",
      );
    } finally {
      setIsResending(false);
    }
  };

  const isContextValid =
    Boolean(config) && (purpose !== "signup" || Boolean(email));

  return (
    <div className="mt-20 flex flex-col items-center justify-center gap-10">
      <div className="flex w-full flex-col items-center justify-center">
        <h2 className="flex items-center justify-center gap-0.5 py-2 text-4xl font-medium text-black">
          <img src={logo} alt="Company Logo" width="27" />
          DoAble
        </h2>

        <p className="text-center">
          Capture your tasks, organize your day, and turn your plans into
          progress.
        </p>
      </div>

      <div className="w-96 max-w-[calc(100%-2rem)] rounded border bg-white px-7 py-10">
        {!isContextValid ? (
          <div className="text-center">
            <h4 className="mb-3 text-2xl">Verification Session Expired</h4>
            <p className="mb-6 text-sm text-slate-600">
              Please start the verification process again.
            </p>
            <Link to="/login" className="btn-primary inline-block text-center">
              Go to Login
            </Link>
          </div>
        ) : (
          <form onSubmit={handleVerifyOTP}>
            <h4 className="mb-2 text-2xl">{config.title}</h4>
            <p className="mb-2 text-sm text-slate-600">
              {config.subtitle}{" "}
              {email ? (
                <span className="font-medium text-slate-900">{email}</span>
              ) : (
                "your registered email address"
              )}
              .
            </p>
            <p className="mb-6 text-xs text-slate-500">
              Can&apos;t find the email? Check your Spam or Updates folder.
            </p>

            {/* Six-digit OTP Input */}
            <div className="mb-4 flex justify-center">
              <OtpInput
                value={otp}
                onChange={(val) => setOtp(val.replace(/\D/g, ""))}
                numInputs={6}
                inputType="tel"
                renderSeparator={<span>-</span>}
                renderInput={(props) => <input {...props} />}
                inputStyle={{
                  width: "40px",
                  height: "40px",
                  margin: "0 3.5px",
                  fontSize: "20px",
                  borderRadius: "4px",
                  border: "1px solid rgba(0,0,0,0.3)",
                }}
              />
            </div>

            {/* Error Message */}
            {error && <p className="pb-2 text-xs text-red-500">{error}</p>}

            {/* Success Message */}
            {successMessage && (
              <p className="pb-2 text-xs text-green-600">{successMessage}</p>
            )}

            {/* Verify Button */}
            <button
              type="submit"
              className="btn-primary mt-2 disabled:cursor-not-allowed disabled:opacity-50"
              disabled={otp.length !== 6 || isVerifying || isResending}
            >
              {isVerifying ? "Verifying..." : "Verify OTP"}
            </button>

            {/* Resend OTP */}
            <div className="mt-4 flex items-center justify-between text-sm">
              <span className="text-slate-600">Didn&apos;t receive code?</span>
              <button
                type="button"
                onClick={handleResendOTP}
                disabled={countdown > 0 || isResending || isVerifying}
                className="cursor-pointer font-medium text-primary underline disabled:cursor-not-allowed disabled:text-slate-400 disabled:no-underline"
              >
                {isResending
                  ? "Sending..."
                  : countdown > 0
                    ? `Resend in ${countdown}s`
                    : "Resend OTP"}
              </button>
            </div>

            {purpose === "signup" ? (
              <p className="mt-4 text-center text-sm">
                Already have an Account?{" "}
                <Link
                  to="/login"
                  onClick={clearStoredContext}
                  className="font-medium text-primary underline"
                >
                  Login
                </Link>
              </p>
            ) : (
              <p className="mt-4 text-center text-sm">
                <Link
                  to="/dashboard"
                  onClick={clearStoredContext}
                  className="font-medium text-primary underline"
                >
                  Back to Dashboard
                </Link>
              </p>
            )}
          </form>
        )}
      </div>
    </div>
  );
};

export default VerifyOTP;
