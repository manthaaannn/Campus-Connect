const express = require("express");
const cors = require("cors");
const connectDB = require("./config/db");
const User = require("./models/User");
const bcrypt = require("bcryptjs");
const path = require("path");
const complaintRoutes = require("./routes/complaints");



const app = express();
connectDB();

app.use(cors());
app.use(express.json());

// ✅ Serve uploaded files (make sure /uploads exists)
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

app.use("/api/auth", require("./routes/auth"));
app.use("/api/posts", require("./routes/posts"));
app.use("/api/events", require("./routes/events"));
app.use("/api/users", require("./routes/users"));
app.use("/api/complaints", complaintRoutes);

// ✅ Auto-create default admin
async function createDefaultAdmin() {
  try {
    const adminExists = await User.findOne({ role: "admin" });
    if (!adminExists) {
      const passwordHash = await bcrypt.hash("admin123", 10);
      await User.create({
        email: "admin@apsit.edu.in",
        role: "admin",
        passwordHash
      });
      console.log("✅ Default admin created: admin@apsit.edu.in / admin123");
    } else {
      console.log("ℹ️ Admin already exists, skipping auto-create.");
    }
  } catch (err) {
    console.error("❌ Error creating default admin:", err);
  }
}

app.listen(5000, async () => {
  console.log("🚀 Server running on http://localhost:5000");
  await createDefaultAdmin();
});
