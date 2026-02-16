const mongoose = require("mongoose");

const UserSchema = new mongoose.Schema({
  name: String,
  email: { type: String, required: true, unique: true },
  passwordHash: { type: String, required: true },
  role: { type: String, enum: ["user", "club", "admin"], default: "user" },
  bio: String,
  department: String,
  year: String,
});

module.exports = mongoose.model("User", UserSchema);
