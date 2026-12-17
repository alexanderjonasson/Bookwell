import { ImageResponse } from "next/og";

// The home screen icon: the same plum tile and bookmark as icon.svg, as a PNG
export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: "#6d2f6b" }}>
      <svg width="68" height="113" viewBox="0 0 12 20">
        <path d="M0 0h12v20l-6-4.5L0 20Z" fill="#fff" />
      </svg>
    </div>,
    size,
  );
}
