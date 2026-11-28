import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import Education from "./Education";
import "../styles.css";
import "./education.css";

createRoot(document.getElementById("root")!).render(<StrictMode><Education /></StrictMode>);
