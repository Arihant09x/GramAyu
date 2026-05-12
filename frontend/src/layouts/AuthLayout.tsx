import React from "react";
import Footer from "../components/Footer";

interface AuthLayoutProps {
  children: React.ReactNode;
}

export const AuthLayout: React.FC<AuthLayoutProps> = ({ children }) => {
  return (
    <div className="flex flex-col min-h-screen">
      <nav className="bg-white border-b border-gray-200 shadow-sm">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
              <span className="text-white font-bold text-sm">GA</span>
            </div>
            <span className="text-xl font-bold text-gray-900">GramAyu</span>
          </div>
        </div>
      </nav>

      <main className="flex-1 flex items-center justify-center bg-gray-50 py-12 px-4">
        {children}
      </main>

      <Footer />
    </div>
  );
};
