import React from "react";
import Navbar from "../components/Navbar";
import { Sidebar } from "../components/Sidebar";
import Footer from "../components/Footer";

interface MainLayoutProps {
  children: React.ReactNode;
}

export const MainLayout: React.FC<MainLayoutProps> = ({ children }) => {
  return (
    <div className="flex flex-col min-h-screen">
      <Navbar />
      <div className="flex flex-1">
        <Sidebar />
        <main className="flex-1 bg-gray-50">
          <div className="max-w-7xl mx-auto p-6">{children}</div>
        </main>
      </div>
      <Footer />
    </div>
  );
};
