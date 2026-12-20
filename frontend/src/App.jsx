import Home from "./pages/Home/Home";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import Signup from "./pages/Signup/Signup";
import Login from "./pages/Login/Login";
import NotFound from "./pages/404/404NotFound";
import VerifyOTP from "./pages/Verify OTP/Verify-OTP";

const routes = (
  <BrowserRouter>
    <Routes>
      <Route path="/login" exact element={<Login />} />
      <Route path="/signup" exact element={<Signup />} />
      <Route path="/verify-otp" exact element={<VerifyOTP />} />
      <Route path="/dashboard" exact element={<Home />} />
      <Route path="/" exact element={<Login />} />
      <Route path="*" element={<NotFound />} />
    </Routes>
  </BrowserRouter>
);

const App = () => {
  return <div>{routes}</div>;
};

export default App;
