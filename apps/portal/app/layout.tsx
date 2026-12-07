import "./globals.css";

export const metadata = {
  title: "Northbridge Content Portal — Compliance pre-check",
  description: "Prototype: AI compliance pre-check across the Vercel / customer-cloud boundary",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="bg-slate-50 text-slate-900 antialiased">{children}</body>
    </html>
  );
}
