const jwt = require("jsonwebtoken");
const dotenv = require("dotenv");

dotenv.config();

exports.auth = (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader) return res.status(401).send("No token");

  // Extract token from "Bearer <token>" format
  let token = authHeader;
  if (authHeader.startsWith("Bearer ")) {
    token = authHeader.slice(7); // Remove "Bearer " prefix
  }

  try {
    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET || "SUPER_SECRET_KEY",
    );
    req.user = decoded;
    next();
  } catch (error) {
    console.error(error);
    console.log("Invalid token:", token);
    res.status(401).send("Invalid token");
  }
};

exports.authorize =
  (...roles) =>
  (req, res, next) => {
    if (!roles.includes(req.user.role))
      return res.status(403).send("Forbidden");
    next();
  };
