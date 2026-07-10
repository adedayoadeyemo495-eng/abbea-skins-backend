// Run once to create the first admin login:
//   node scripts/createAdmin.js
// Reads ADMIN_EMAIL and ADMIN_PASSWORD from .env
// Delete or change the password after first login for security.

require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const Admin = require('../models/Admin');

async function run() {
  await mongoose.connect(process.env.MONGO_URI);

  const email = process.env.ADMIN_EMAIL;
  const password = process.env.ADMIN_PASSWORD;

  if (!email || !password) {
    console.error('Set ADMIN_EMAIL and ADMIN_PASSWORD in your .env file first.');
    process.exit(1);
  }

  const existing = await Admin.findOne({ email: email.toLowerCase() });
  if (existing) {
    console.log('An admin with this email already exists. Nothing to do.');
    process.exit(0);
  }

  const passwordHash = await bcrypt.hash(password, 10);
  await Admin.create({ email: email.toLowerCase(), passwordHash, name: 'Abbéa Admin' });

  console.log(`Admin account created for ${email}. You can now log in at /admin/login.html`);
  process.exit(0);
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
