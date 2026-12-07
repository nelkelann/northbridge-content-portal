export const metadata = { title: "Northbridge API layer (mock)" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body style={{ fontFamily: "system-ui", margin: 40 }}>{children}</body>
    </html>
  );
}
