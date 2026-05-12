import React from "react";
import { motion } from "framer-motion";

interface LoaderProps {
  size?: "small" | "medium" | "large";
  fullScreen?: boolean;
  text?: string;
}

const sizeMap = {
  small: "w-6 h-6",
  medium: "w-10 h-10",
  large: "w-16 h-16",
};

export const Loader: React.FC<LoaderProps> = ({
  size = "medium",
  fullScreen = false,
  text = "Loading...",
}) => {
  const spinnerVariants = {
    animate: {
      rotate: 360,
      transition: {
        duration: 1,
        repeat: Infinity,
        ease: "linear" as any,
      },
    },
  };

  const loaderContent = (
    <div className="flex flex-row items-center justify-center gap-3">
      <motion.div
        className={`${sizeMap[size]} border-4 border-gray-200 border-t-[#613AF5] rounded-full`}
        variants={spinnerVariants}
        animate="animate"
      />
      {text && <p className="text-white text-sm font-medium">{text}</p>}
    </div>
  );

  if (fullScreen) {
    return (
      <div className="fixed inset-0 bg-white bg-opacity-30 flex items-center justify-center z-50">
        {loaderContent}
      </div>
    );
  }

  return loaderContent;
};

export const InlineLoader: React.FC<{ size?: "small" | "medium" }> = ({
  size = "small",
}) => (
  <motion.div
    className={`${sizeMap[size]} border-3 border-gray-300 border-t-[#613AF5] rounded-full`}
    animate={{ rotate: 360 }}
    transition={{
      duration: 1,
      repeat: Infinity,
      ease: "linear",
    }}
  />
);
