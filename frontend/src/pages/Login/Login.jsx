import { Link, useLocation, useNavigate } from "react-router-dom";
import PasswordInput from "../../components/Input/PasswordInput";
import { useState } from "react";
import { validateEmail } from "../../utils/helper";
import axiosInstance from "../../utils/axiosInstance";
import logo from "../../../public/DoAble.svg";

const Login = () => {
  const location = useLocation();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const infoMessage = location.state?.message || "";

  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    if (loading) return;
    setError("");

    if (!validateEmail(email)) {
      setError("Please enter a valid email address.");
      return;
    }
    if (!password) {
      setError("Please enter your password.");
      return;
    }
    setLoading(true);

    // Login API call logic here
    try {
      const response = await axiosInstance.post("/login", {
        email: email,
        password: password,
      });

      if (response.data && response.data.accessToken) {
        localStorage.setItem("token", response.data.accessToken);
        navigate("/dashboard");
      }
    } catch (error) {
      if (
        error.response &&
        error.response.data &&
        error.response.data.message
      ) {
        setError(error.response.data.message);
        setLoading(false);
      } else {
        setError("An Unexpected Error Occured. Please try again");
        setLoading(false);
      }
    }
  };

  return (
    <>
      <div className="flex flex-col gap-10 items-center justify-center mt-20">
        <div className="w-full flex flex-col items-center justify-center">
          <h2 className="text-4xl font-medium flex items-center justify-center gap-0.5 text-black py-2">
            <img src={logo} alt="Company Logo" width="27" />
            DoAble
          </h2>
          <p className="">Your tasks, organized and ready to get done.</p>
        </div>
        <div className="w-96 border rounded bg-white px-7 py-10">
          <form onSubmit={handleLogin}>
            <h4 className="text-2xl mb-7">Login</h4>
            {/* Email Input Field */}
            <input
              type="text"
              placeholder="Email"
              className="input-box"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            {/* Password Input Field */}
            <PasswordInput
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Password"
            />

            {/* Success Info Message */}
            {infoMessage && (
              <p className="text-green-600 text-xs pb-1">{infoMessage}</p>
            )}

            {/* Error Message */}
            {error && <p className="text-red-500 text-xs pb-1">{error}</p>}

            {/* Login Button */}
            <button
              type="submit"
              disabled={loading}
              className="btn-primary disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading ? "Logging..." : "Login"}
            </button>

            <p className="text-sm text-center mt-4">
              Not registered yet?{" "}
              <Link to="/signup" className="font-medium text-primary underline">
                Create an Account
              </Link>
            </p>
          </form>
        </div>
      </div>
    </>
  );
};

export default Login;
