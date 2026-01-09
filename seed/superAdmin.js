const mongoose = require("mongoose");
require("dotenv").config({ path: "../.env" });
const User = require("../models/User");

(async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log("MongoDB connected");

    const exists = await User.findOne({ email: "superadmin@gmail.com" });
    if (exists) {
      console.log("Superadmin already exists");
      process.exit();
    }

    const superAdmin = new User({
      email: "superadmin@gmail.com",
      password: "superadmin",
      username: "aryan",
      role: "superadmin",
      isActive: true,
    });

    await superAdmin.save();
    console.log("Superadmin created successfully");

    process.exit();
  } catch (err) {
    console.error(err);
    process.exit(1);
  }
})();
