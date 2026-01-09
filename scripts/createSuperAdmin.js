const mongoose = require('mongoose');
const dotenv = require('dotenv');
const User = require('../models/User');

dotenv.config();

const createSuperAdmin = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('Connected to MongoDB');

    // Check if super admin already exists
    const existingAdmin = await User.findOne({ role: 'superadmin' });
    if (existingAdmin) {
      console.log('Super Admin already exists');
      process.exit(0);
    }

    // Create super admin
    const superAdmin = new User({
      email: 'admin@taskmanager.com',
      password: 'admin123',
      role: 'superadmin'
    });

    await superAdmin.save();
    console.log('Super Admin created successfully!');
    console.log('Email: admin@taskmanager.com');
    console.log('Password: admin123');
    process.exit(0);
  } catch (error) {
    console.error('Error creating super admin:', error);
    process.exit(1);
  }
};

createSuperAdmin();

