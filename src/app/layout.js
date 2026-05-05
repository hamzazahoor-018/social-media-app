import Navbar from "./components/Navbar";
import "./globals.css";

export const metadata = {
  title: "Social Media App",
  description: "A social media application built with Next.js and Supabase",
};

export default function RootLayout({ children }) {
  return (
    <html
      lang="en"
      className={`h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-gray-50">
        <Navbar />
        <main className="flex-1">{children}</main>
      </body>
    </html>
  );
}
