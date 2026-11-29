
import type { ReactNode } from "react";
import TopNavbar from "./TopNavbar";
import Navbar from "./Navbar";
import Footer from "./Footer";

interface MainLayoutProps {
  children: ReactNode;
}

function MainLayout({ children }: MainLayoutProps) {
  return (
    <div className="flex min-h-screen flex-col overflow-x-clip bg-white">
      <TopNavbar />
      <Navbar />

      <main className="w-full flex-1">
        {children}
      </main>

      <Footer />
    </div>
  );
}

export default MainLayout;
