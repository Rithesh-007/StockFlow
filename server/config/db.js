const mongoose = require('mongoose');

const connectDB = async () => {
  const uri = process.env.MONGODB_URI;

  if (!uri || uri.includes('your_mongodb_connection_string')) {
    throw new Error('MONGODB_URI is not configured. Add a MongoDB connection string to .env.');
  }

  mongoose.set('strictQuery', true);

  const connection = await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 5000
  });
  console.log(`MongoDB connected: ${connection.connection.host}`);
};

module.exports = connectDB;
