import { useId } from "react";
import Box from "@mui/material/Box";

interface BinkoLogoProps {
  size?: number;
}

export default function BinkoLogo({ size = 32 }: BinkoLogoProps) {
  const uid = useId();
  const borderId = `binkoLogoBorder-${uid}`;
  const lineId = `binkoLogoLine-${uid}`;

  return (
    <Box
      component="svg"
      viewBox="0 0 36 36"
      sx={{ width: size, height: size, flexShrink: 0 }}
      fill="none"
      aria-hidden="true"
    >
      <rect
        x="2"
        y="2"
        width="32"
        height="32"
        rx="9"
        fill="#111827"
        stroke={`url(#${borderId})`}
        strokeWidth="1.8"
      />
      <path
        d="M10.5 25.5L18 18L25.5 10.5"
        stroke={`url(#${lineId})`}
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <circle cx="10.5" cy="10.5" r="2.1" fill="#475569" />
      <circle cx="18" cy="10.5" r="2.1" fill="#475569" />
      <circle cx="10.5" cy="18" r="2.1" fill="#475569" />
      <circle cx="25.5" cy="18" r="2.1" fill="#475569" />
      <circle cx="18" cy="25.5" r="2.1" fill="#475569" />
      <circle cx="25.5" cy="25.5" r="2.1" fill="#475569" />

      <circle cx="10.5" cy="25.5" r="2.6" fill="#38BDF8" />
      <circle
        cx="18"
        cy="18"
        r="3.2"
        fill="#090D16"
        stroke={`url(#${lineId})`}
        strokeWidth="1.6"
      />
      <circle cx="18" cy="18" r="1.3" fill="#F8FAFC" />
      <circle cx="25.5" cy="10.5" r="2.6" fill="#6366F1" />

      <defs>
        <linearGradient
          id={borderId}
          x1="2"
          y1="2"
          x2="34"
          y2="34"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="#38BDF8" stopOpacity="0.8" />
          <stop offset="1" stopColor="#6366F1" stopOpacity="0.8" />
        </linearGradient>
        <linearGradient
          id={lineId}
          x1="10.5"
          y1="25.5"
          x2="25.5"
          y2="10.5"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="#38BDF8" />
          <stop offset="1" stopColor="#6366F1" />
        </linearGradient>
      </defs>
    </Box>
  );
}
