const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });
const mongoose = require('mongoose');
const User = require('../models/User');
const Pet = require('../models/Pet');
const AdoptionRequest = require('../models/AdoptionRequest');
const Post = require('../models/Post');

const MONGODB_URI = process.env.MONGODB_URI;

if (!MONGODB_URI) {
  console.error('ERROR: MONGODB_URI is not defined. Check your .env file and dotenv path.');
  process.exit(1);
}

const connectDB = async () => {
  await mongoose.connect(MONGODB_URI);
  console.log('MongoDB connected');
};

const clearDB = async () => {
  await User.deleteMany();
  await Pet.deleteMany();
  await AdoptionRequest.deleteMany();
  await Post.deleteMany();
  console.log('Database cleared');
};

const seed = async () => {
  await connectDB();
  const args = process.argv.slice(2);
  if (args.includes('--fresh')) await clearDB();

  // Users
  const admin = await User.create({
    name: 'Platform Admin',
    email: 'admin@pawconnect.com',
    passwordHash: 'Admin@1234',
    role: 'admin',
    location: 'Dhaka',
  });

  const shelter1 = await User.create({
    name: 'Dhaka Animal Rescue',
    email: 'shelter1@pawconnect.com',
    passwordHash: 'Shelter@1234',
    role: 'shelter',
    shelterName: 'Dhaka Animal Rescue',
    isApprovedShelter: true,
    location: 'Dhaka',
  });

  const shelter2 = await User.create({
    name: 'Paws & Whiskers NGO',
    email: 'shelter2@pawconnect.com',
    passwordHash: 'Shelter@1234',
    role: 'shelter',
    shelterName: 'Paws & Whiskers NGO',
    isApprovedShelter: true,
    location: 'Chittagong',
  });

  const adopter1 = await User.create({
    name: 'Aryan Hassan',
    email: 'aryan@example.com',
    passwordHash: 'Adopter@1234',
    role: 'adopter',
    location: 'Dhaka',
  });

  const adopter2 = await User.create({
    name: 'Nadia Rahman',
    email: 'nadia@example.com',
    passwordHash: 'Adopter@1234',
    role: 'adopter',
    location: 'Chittagong',
  });

  // Pets
  const pets = await Pet.insertMany([
    {
      name: 'Bruno',
      type: 'dog',
      breed: 'Labrador',
      ageMonths: 24,
      ageLabel: '2 years',
      sex: 'male',
      status: 'available',
      urgent: false,
      description: 'Bruno is a playful and affectionate Labrador who loves long walks and cuddles. He is great with children and other dogs. Fully house-trained.',
      location: 'Dhaka',
      healthInfo: { vaccinated: true, neutered: true, dewormed: true, microchipped: true },
      tags: ['Friendly', 'Active', 'Good with kids'],
      owner: shelter1._id,
    },
    {
      name: 'Luna',
      type: 'cat',
      breed: 'Persian',
      ageMonths: 12,
      ageLabel: '1 year',
      sex: 'female',
      status: 'available',
      urgent: false,
      description: 'Luna is a gentle Persian who enjoys quiet environments. She loves to be brushed and will curl up in your lap for hours. Perfect for apartment living.',
      location: 'Chittagong',
      healthInfo: { vaccinated: true, neutered: true, dewormed: true },
      tags: ['Calm', 'Lap cat', 'Indoor'],
      owner: shelter2._id,
    },
    {
      name: 'Coco',
      type: 'rabbit',
      breed: 'Holland Lop',
      ageMonths: 8,
      ageLabel: '8 months',
      sex: 'female',
      status: 'available',
      urgent: true,
      description: 'Coco is a sweet Holland Lop who needs a home urgently. She is litter-trained and loves fresh greens. Very social and curious.',
      location: 'Dhaka',
      healthInfo: { vaccinated: true },
      tags: ['Litter trained', 'Social', 'Quiet'],
      owner: shelter1._id,
    },
    {
      name: 'Max',
      type: 'dog',
      breed: 'Golden Retriever',
      ageMonths: 36,
      ageLabel: '3 years',
      sex: 'male',
      status: 'available',
      urgent: false,
      description: 'Max is a gentle giant — a classic Golden Retriever who gets along with everyone. He has basic training and loves open spaces.',
      location: 'Sylhet',
      healthInfo: { vaccinated: true, neutered: true, microchipped: true },
      tags: ['Trained', 'Family dog', 'Outdoorsy'],
      owner: shelter2._id,
    },
  ]);

  // Adoption Request
  await AdoptionRequest.create({
    pet: pets[0]._id,
    applicant: adopter1._id,
    owner: shelter1._id,
    status: 'reviewing',
    fullName: 'Aryan Hassan',
    phone: '+880 1700 000001',
    livingSituation: 'House with garden',
    petExperience: 'Had pets before',
    reason: 'I have always wanted a Labrador and Bruno seems like the perfect fit for my family.',
    statusHistory: [
      { status: 'pending', note: 'Application submitted' },
      { status: 'reviewing', note: 'Under review by shelter' },
    ],
  });

  // Posts
  await Post.insertMany([
    {
      author: shelter1._id,
      text: '🎉 Big news! Cooper just found his forever home! This sweet boy waited 8 months and today he walked out with his new family. This is why we do what we do. Thank you PawConnect community! 🐾 #ForeverHome #AdoptDontShop',
      tags: ['ForeverHome', 'AdoptDontShop'],
      likes: [adopter1._id, adopter2._id],
    },
    {
      author: adopter2._id,
      text: 'One year ago I adopted Whiskers from Paws & Whiskers NGO. Best decision of my life! 🐱 #AdoptDontShop #ForeverHome',
      tags: ['AdoptDontShop', 'ForeverHome'],
      likes: [adopter1._id],
    },
  ]);

  console.log('\n✅ Seed complete! Test credentials:\n');
  console.log('  Admin:    admin@pawconnect.com  /  Admin@1234');
  console.log('  Shelter1: shelter1@pawconnect.com  /  Shelter@1234');
  console.log('  Shelter2: shelter2@pawconnect.com  /  Shelter@1234');
  console.log('  Adopter1: aryan@example.com  /  Adopter@1234');
  console.log('  Adopter2: nadia@example.com  /  Adopter@1234\n');

  await mongoose.disconnect();
};

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
