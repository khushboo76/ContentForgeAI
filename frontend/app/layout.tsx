import "./globals.css";

export const metadata = {
  title: "ContentForge | Content Regeneration Platform",
  description: "Content Regeneration Platform",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="bg-[var(--background)] antialiased">{children}</body>
    </html>
  );
}
