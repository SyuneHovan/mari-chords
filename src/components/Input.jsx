import React from "react";
export const Input = ({ className = "", ...props }) => (
    <input className={`p-2 border rounded w-full ${className}`} {...props} />
);
