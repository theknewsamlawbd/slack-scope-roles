export const metadata = {
  title: "Hanson Bridgett · Slack Implementation Scope Review",
  description:
    "Working copy of the Slack implementation scope and firm-side team plan. Prepared by HIKE2 for Hanson Bridgett LLP.",
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body style={{ margin: 0 }}>{children}</body>
    </html>
  );
}
