const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },

    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      index: true,
    },

    password: {
      type: String,
      required: true,
      minlength: 6,
      select: false, // 🔥 important security
    },

    role: {
      type: String,
      enum: ["ADMIN", "OPERATOR", "DOCTOR"],
      default: "OPERATOR",
    },

    profilePic: {
      type: String,
      default: "https://cdn-icons-png.flaticon.com/512/149/149071.png",
    },
    isActive: { type: Boolean, default: true },

    assignedVillage: {
      type: String,
      index: true,
    },

    lastLogin: Date,
  },
  { timestamps: true },
);

module.exports = mongoose.model("User", userSchema);
