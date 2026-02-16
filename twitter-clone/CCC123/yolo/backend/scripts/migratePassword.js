// backend/scripts/migratePasswords.js
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const User = require("../models/User");

const MONGO_URI = "mongodb://127.0.0.1:27017/campusconnect"; // change if needed

async function migratePasswords() {
  try {
    await mongoose.connect(MONGO_URI);
    console.log("✅ Connected to MongoDB");

    const users = await User.find({
      password: { $exists: true, $ne: null },
      passwordHash: { $exists: false },
    });

    if (users.length === 0) {
      console.log("✅ All passwords already migrated!");
      process.exit(0);
    }

    console.log(`🔍 Found ${users.length} users to migrate...`);

    for (const user of users) {
      if (!user.password) continue;

      const hashed = await bcrypt.hash(user.password, 10);
      user.passwordHash = hashed;
      user.password = undefined; // remove plain password
      await user.save();

      console.log(`✅ Migrated password for ${user.email}`);
    }

    console.log("🎉 Migration complete!");
    process.exit(0);
  } catch (err) {
    console.error("❌ Migration failed:", err);
    process.exit(1);
  }
}

migratePasswords();
