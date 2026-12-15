import React from "react";
import authBackground from "../../assets/images/authPage.jpg";

const AuthBackground = ({ children, className = "" }) => (
  <div className={`relative isolate min-h-screen overflow-hidden flex items-center justify-center font-montserrat p-4 ${className}`}>
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 -z-20 scale-[1.02] bg-cover bg-center blur-[3px]"
      style={{ backgroundImage: `url(${authBackground})` }}
    />
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 -z-10 bg-black/20"
    />
    {children}
  </div>
);

export default AuthBackground;
