import { useState } from "react";
import PasswordInput from "../../components/Input/PasswordInput";
import { Link, useNavigate } from "react-router-dom";
import { validateEmail } from "../../utils/helper";
import axiosInstance from "../../utils/axiosInstance";
import logo from "../../../public/DoAble.svg";

const OTP_STATE_STORAGE_KEY = "otpVerificationState";

const Signup = () => {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [gender, setGender] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const navigate = useNavigate();

  const handleSignup = async (e) => {
    e.preventDefault();
    if (loading) return;
    setError("");

    if (!name.trim()) {
      setError("Please enter your name.");
      return;
    }

    if (!validateEmail(email)) {
      setError("Please enter a valid email address.");
      return;
    }

    if (!password) {
      setError("Please enter your password.");
      return;
    }
    if (password.length < 8) {
      setError("Your password must contain at least 8 characters.");
      return;
    }
    if (!gender) {
      setError("Please select your gender.");
      return;
    }

    setLoading(true);

    try {
      const response = await axiosInstance.post("/create-account", {
        fullName: name,
        email,
        password,
        gender,
      });

      if (response.data && response.data.error) {
        setError(response.data.message);
        return;
      }

      const otpState = {
        purpose: response.data?.purpose || "signup",
        email: response.data?.email || email.trim().toLowerCase(),
        resendCooldown: response.data?.resendCooldown || 60,
      };

      sessionStorage.setItem(OTP_STATE_STORAGE_KEY, JSON.stringify(otpState));
      navigate("/verify-otp", { state: otpState });
    } catch (err) {
      if (err.response?.data?.message) {
        setError(err.response.data.message);
      } else {
        setError("An unexpected error occurred. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  };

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
        <form onSubmit={handleSignup}>
          <h4 className="mb-7 text-2xl">Signup</h4>

          {/* Name */}
          <input
            type="text"
            placeholder="Name"
            className="input-box"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />

          {/* Email */}
          <input
            type="email"
            placeholder="Email"
            className="input-box"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />

          {/* Password */}
          <PasswordInput
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Password"
          />

          {/* Gender Selection */}
          <select
            className="input-box cursor-pointer"
            value={gender}
            onChange={(e) => setGender(e.target.value)}
            required
          >
            <option value="" disabled>
              Select Gender
            </option>
            <option value="male">Male</option>
            <option value="female">Female</option>
          </select>

          {/* Error Message */}
          {error && <p className="pb-1 text-xs text-red-500">{error}</p>}

          {/* Signup Button */}
          <button
            type="submit"
            disabled={loading}
            className="btn-primary disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? "Sending OTP..." : "Next"}
          </button>

          <p className="mt-4 text-center text-sm">
            Already have an Account?{" "}
            <Link to="/login" className="font-medium text-primary underline">
              Login
            </Link>
          </p>
        </form>
      </div>
    </div>
  );
};

export default Signup;
