const mongoose = require("mongoose");

const complaintSchema = new mongoose.Schema({
  email: { type: String, required: true },
  name: { type: String }, 
  role: { type: String, enum: ["user", "club", "admin"], required: true },
  category: { type: String, required: true },
  priority: { type: String, enum: ["Low", "Medium", "High", "Urgent"], required: true },
  subject: { type: String, required: true },
  description: { type: String, required: true },
  location: { type: String },
  status: { type: String, enum: ["Submitted", "In Progress", "Resolved"], default: "Submitted" },
}, { timestamps: true });

module.exports = mongoose.model("Complaint", complaintSchema);
