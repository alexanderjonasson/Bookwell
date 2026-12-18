import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

// The picture shown when a link to Bookwell is shared: the pitch beside a
// page from an appointment book. Built at build time, so it never changes
// with the demo data.
export const alt = "Bookwell: booking for small businesses. A page of free and booked times.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const [youngSerif, alegreya, alegreyaBold] = await Promise.all([
  readFile(join(process.cwd(), "assets/fonts/YoungSerif-Regular.ttf")),
  readFile(join(process.cwd(), "assets/fonts/AlegreyaSans-400-latin.woff")),
  readFile(join(process.cwd(), "assets/fonts/AlegreyaSans-700-latin.woff")),
]);

const plum = "#6d2f6b";
const ink = "#1f1a17";
const muted = "#5d554c";
const line = "#e4d8c7";
const paper = "#f6f0e7";
const surface = "#fffcf6";
const brandSoft = "#f4eaf3";

const times: [string, string, boolean][] = [
  ["09:00", "Intro call", false],
  ["10:00", "CV review", true],
  ["13:00", "Interview practice", false],
  ["15:00", "Career plan", true],
];

export default function OpenGraphImage() {
  return new ImageResponse(
    <div style={{ width: "100%", height: "100%", display: "flex", background: paper, fontFamily: "Alegreya Sans", color: ink }}>
      {/* The logo's ribbon, hanging from the top edge */}
      <svg width="40" height="70" viewBox="0 0 20 35" style={{ position: "absolute", left: 80, top: 0 }}>
        <path d="M0 0h20v35l-10-7.5L0 35Z" fill={plum} />
      </svg>

      <div style={{ display: "flex", flexDirection: "column", justifyContent: "center", width: 560, paddingLeft: 80 }}>
        <div style={{ fontSize: 34, fontFamily: "Young Serif", color: plum }}>Bookwell</div>
        <div style={{ fontSize: 76, fontFamily: "Young Serif", lineHeight: 1.05, marginTop: 20 }}>Booking for small businesses</div>
        <div style={{ fontSize: 28, color: muted, marginTop: 28 }}>Live demo, no sign-up needed</div>
      </div>

      <div style={{ display: "flex", alignItems: "center", paddingLeft: 40 }}>
        <div style={{ display: "flex", flexDirection: "column", width: 500, background: surface, border: `1px solid ${line}`, borderRadius: 20, padding: "36px 40px", boxShadow: "0 30px 60px -30px rgba(60,40,20,0.35)" }}>
          <div style={{ fontSize: 30, fontFamily: "Young Serif", paddingBottom: 18, borderBottom: `2px solid ${ink}` }}>Thursday 17 December</div>
          {times.map(([time, service, booked]) => (
            <div key={time} style={{ display: "flex", alignItems: "center", height: 74, borderBottom: `1px solid ${line}` }}>
              <div style={{ width: 96, fontSize: 26, color: muted }}>{time}</div>
              <div style={{ display: "flex", flex: 1, justifyContent: "space-between", alignItems: "center", gap: 16, fontSize: 26, borderRadius: 10, padding: "10px 16px", background: booked ? plum : brandSoft, color: booked ? "#fff" : plum }}>
                <span>{service}</span>
                <span style={{ fontSize: 21, fontWeight: 700 }}>{booked ? "Booked" : "Free"}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>,
    {
      ...size,
      fonts: [
        { name: "Young Serif", data: youngSerif, style: "normal", weight: 400 },
        { name: "Alegreya Sans", data: alegreya, style: "normal", weight: 400 },
        { name: "Alegreya Sans", data: alegreyaBold, style: "normal", weight: 700 },
      ],
    },
  );
}
