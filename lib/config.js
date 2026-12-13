/* settings read from the environment, plus the fixed payment and status lists */
const crypto = require("crypto");
module.exports = {
  SECRET: process.env.SESSION_SECRET || crypto.randomBytes(32).toString("hex"),
  GID: process.env.GOOGLE_CLIENT_ID || "",
  ADMINS: (process.env.ADMIN_EMAILS || "").toLowerCase().split(",").map(s => s.trim()).filter(Boolean),
  PAY: { delivery: ["GCash QR", "Maya", "Cash on Delivery", "Credit/Debit Card"], pickup: ["GCash QR", "Maya", "Pay at Pickup", "Credit/Debit Card"] },
  ST: { delivery: ["Awaiting payment", "Pending", "Packed", "Out for delivery", "Delivered", "Cancelled"], pickup: ["Awaiting payment", "Pending", "Packed", "Ready for pickup", "Picked up", "Cancelled"] },
  AI_KEY: process.env.GROQ_API_KEY || "",
  AI_MODEL: process.env.GROQ_MODEL || "openai/gpt-oss-120b"
};
