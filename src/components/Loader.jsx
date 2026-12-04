import React from "react";
import { GuitarLine } from "./ornaments";

// The logo's guitar, drawing itself over and over.
export const Loader = () => (
  <div className="loader" role="status" aria-label="Բեռնուում է">
    <GuitarLine color="#FEF1DE" width={14} />
  </div>
);
