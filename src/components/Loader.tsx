import React from "react";
import "./Loader.css";

const Loader: React.FC = () => {
  return (
    <main
      className="campus-loader-screen"
      role="status"
      aria-live="polite"
      aria-label="CampusFlow is loading"
    >
      <div className="campus-loader-content">
        <div className="campus-loader-animation">
          <div className="campus-loader" />
        </div>

        <p className="campus-loader-text">
          CampusFlow
        </p>

        <p className="campus-loader-subtext">
          Preparing your campus experience...
        </p>
      </div>
    </main>
  );
};

export default Loader;