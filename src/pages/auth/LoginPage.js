import AuthLayout from "../../components/auth/AuthLayout";
import React, { useEffect, useState } from "react";
import { useAuth } from "../../contexts/AuthContext";
import { useNavigate, useLocation, Link } from "react-router-dom";
import { Formik, Form, Field, ErrorMessage } from "formik";
import * as Yup from "yup";
import Button from "../../components/common/Button";
import Toast from "../../components/common/Toast";
import { FcGoogle } from "react-icons/fc";
import { FiEye, FiEyeOff } from "react-icons/fi";
import { API_BASE_URL } from "../../config/api";

const LoginPage = () => {
  const { login, oauthLogin } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const initialValues = { email: "", password: "", role: "" };

  const validationSchema = Yup.object({
    email: Yup.string().email("Invalid email").required("Required"),
    password: Yup.string().required("Required"),
    role: Yup.string()
      .oneOf(["shipper", "customer"], "Select a role")
      .required("Required"),
  });

  // ----------------- Handle OAuth redirect -----------------
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const error = params.get("error");

    if (error) {
      Toast.error(decodeURIComponent(error));
      return;
    }

    const token = params.get("token");
    if (token) {
      const oauthUser = {
        _id: params.get("id"),
        role: params.get("role") || "customer",
        name: params.get("name"),
        email: params.get("email"),
        photo: params.get("photo") || "",
        provider: params.get("provider"),
        providerId: params.get("providerId"),
      };

      oauthLogin({ token, ...oauthUser });

      navigate(
        oauthUser.role === "shipper"
          ? "/shipper/dashboard"
          : "/customer/dashboard",
        { replace: true }
      );
    }
  }, [location.search, oauthLogin, navigate]);

  // ----------------- Handle normal login -----------------
  const handleLogin = async (values, { setSubmitting, setFieldError }) => {
    setLoading(true);

    try {
      const result = await login(values);

      if (result.success) {
        navigate(
          values.role === "shipper"
            ? "/shipper/dashboard"
            : "/customer/dashboard",
          { replace: true }
        );
      } else if (result.requiresOtp) {
        const pendingOtp = {
          email: result.data?.email || values.email,
          role: result.data?.role || values.role,
        };
        localStorage.setItem("pendingSignupOtp", JSON.stringify(pendingOtp));
        Toast.success(result.message || "OTP sent to your email");
        navigate("/signup", {
          replace: true,
          state: {
            otpStep: pendingOtp,
            message: result.message,
          },
        });
      } else {
        if (result.errors?.length > 0) {
          const emailError = result.errors.find((e) =>
            e.toLowerCase().includes("email")
          );
          if (emailError) setFieldError("email", emailError);

          Toast.error(result.errors.join(", "));
        } else {
          Toast.error("Login failed");
        }
      }
    } catch (err) {
      
      Toast.error("Login error");
    } finally {
      setSubmitting(false);
      setLoading(false);
    }
  };

  // ----------------- Google OAuth login -----------------
  const handleGoogleLogin = (role) => {
    if (!role) {
      Toast.error("Please select a role before Google login");
      return;
    }

    window.location.href = `${API_BASE_URL}/auth/google?role=${encodeURIComponent(
      role
    )}&intent=login`;
  };

  return (
    <AuthLayout>
        <div className="auth-card">
          <h1 className="text-xl sm:text-2xl font-semibold text-start text-gray-800">
            Welcome Back
          </h1>

          <p className="text-xs text-gray-600">
            Don't have an account?{" "}
            <Link
              to="/signup"
              className="text-[#BF9B53] font-medium cursor-pointer hover:underline"
            >
              Create an account
            </Link>
          </p>

          <Formik
            initialValues={initialValues}
            validationSchema={validationSchema}
            onSubmit={handleLogin}
            validateOnMount
          >
            {({ values, setFieldValue, isValid, isSubmitting, dirty }) => {
              const canSubmit =
                isValid && dirty && values.role && !isSubmitting && !loading;

              return (
                <Form className="flex flex-col gap-3">
                  {/* Email */}
                  <div>
                    <label className="text-xs font-medium text-gray-700">
                      Email
                    </label>
                    <Field
                      name="email"
                      type="email"
                      placeholder="you@example.com"
                      className="w-full border rounded p-2 text-xs mt-1"
                    />
                    <ErrorMessage
                      name="email"
                      component="div"
                      className="text-xs text-red-500"
                    />
                  </div>

                  {/* Password */}
                  <div>
                    <label className="text-xs font-medium text-gray-700">
                      Password
                    </label>
                    <div className="relative">
                      <Field
                        name="password"
                        type={showPassword ? "text" : "password"}
                        placeholder="Enter your password"
                        className="w-full border rounded p-2 text-xs mt-1 pr-8"
                      />

                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        aria-label={showPassword ? "Hide password" : "Show password"}
                        className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-500"
                      >
                        {showPassword ? (
                          <FiEyeOff size={16} />
                        ) : (
                          <FiEye size={16} />
                        )}
                      </button>
                    </div>
                    <ErrorMessage
                      name="password"
                      component="div"
                      className="text-xs text-red-500"
                    />
                  </div>

                  {/* Role selection */}
                  <fieldset className="auth-role-group">
                    <legend>Select your role</legend>
                  <div className="flex gap-2">
                    {["shipper", "customer"].map((r) => (
                      <button
                        key={r}
                        type="button"
                        aria-pressed={values.role === r}
                        className={`auth-role flex-1 py-1  text-xs font-medium  ${
                          values.role === r
                            ? "bg-[#BF9B53] text-white"
                            : "bg-gray-200 text-gray-700 hover:bg-gray-300 border border-gray-500"
                        }`}
                        onClick={() => setFieldValue("role", r)}
                      >
                        {r.charAt(0).toUpperCase() + r.slice(1)}
                      </button>
                    ))}
                  </div>
                  </fieldset>

                  <ErrorMessage
                    name="role"
                    component="div"
                    className="text-xs text-red-500"
                  />

                  <div className="auth-actions flex flex-col">
                    <Button
                      type="submit"
                      disabled={!canSubmit}
                      className={`w-full px-4 py-2 text-sm rounded-lg transition ${
                        canSubmit
                          ? "bg-[#BF9B53] text-white hover:bg-[#a6813f]"
                          : "bg-gray-300 text-gray-500 cursor-not-allowed"
                      }`}
                    >
                      {loading ? "Logging in..." : "Login"}
                    </Button>

                    {/* OR Divider */}
                    <div className="flex items-center gap-2">
                      <div className="flex-1 h-px bg-gray-300" />
                      <span className="text-xs text-gray-500 font-medium">
                        OR
                      </span>
                      <div className="flex-1 h-px bg-gray-300" />
                    </div>

                    <Button
                      type="button"
                      variant="google"
                      onClick={() => handleGoogleLogin(values.role)}
                      disabled={!values.role}
                      className="auth-google w-full flex items-center justify-center gap-2 px-4 py-2 text-sm rounded-lg border border-gray-300 transition disabled:opacity-50"
                    >
                      <FcGoogle size={18} />
                      Continue with Google
                    </Button>
                  </div>

                  <div className="auth-footer">
                    <Link
                      to="/forgot-password"
                      className="text-[#BF9B53] cursor-pointer hover:text-black mr-4"
                    >
                      Forgot Password?
                    </Link>
                    <Link
                      to="/"
                      className="text-[#BF9B53] cursor-pointer hover:text-black"
                    >
                      Back to Home
                    </Link>
                  </div>
                </Form>
              );
            }}
          </Formik>
        </div>
    </AuthLayout>
  );
};

export default LoginPage;
