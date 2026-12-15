import React from "react";
import AuthBackground from "./AuthBackground";
import loginLogo from "../../assets/images/HorseShipt_White.svg";
import "./AuthLayout.css";

const AuthLayout = ({ children }) => (
  <AuthBackground className="auth-screen">
    <div className="auth-layout">
      <section className="auth-intro" aria-label="HorseShipt">
        <img src={loginLogo} alt="HorseShipt" className="auth-logo" />
        <h2>Safe, reliable horse transport — <span>made simple.</span></h2>
        <p>Book trusted shippers, track every mile and keep your horse comfortable from stall to stall.</p>
        <div className="auth-stats">
          <div><strong>10k+</strong><span>Miles tracked</span></div>
          <div><strong>Verified</strong><span>Shippers</span></div>
          <div><strong>24/7</strong><span>Support</span></div>
        </div>
      </section>
      {children}
    </div>
  </AuthBackground>
);

export default AuthLayout;
