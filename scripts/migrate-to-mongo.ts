/**
 * Migration Script: PostgreSQL to MongoDB
 * 
 * This script migrates data from PostgreSQL (Prisma) to MongoDB (Mongoose)
 * for the collections that will now be stored in MongoDB:
 * - Listings (RentHeavenUnit)
 * - Categories
 * - Locations
 * - Chats
 * - Messages
 * - Notifications
 * - Favorites
 * - Applications
 * - UserEngagements
 * - LandlordApplications
 * 
 * Run with: npx ts-node --compiler-options '{"module":"CommonJS"}' scripts/migrate-to-mongo.ts
 * Or: npx tsx scripts/migrate-to-mongo.ts
 */

import { PrismaClient } from "@prisma/client";
import mongoose from "mongoose";
import {
  Listing,
  Category,
  Location,
  Chat,
  Message,
  Notification,
  Favorite,
  Application,
  UserEngagement,
  LandlordApplication,
} from "../lib/models/mongo";

const prisma = new PrismaClient();

const MONGO_URL = process.env.MONGO_URL || process.env.MONGODB_URI;

if (!MONGO_URL) {
  console.error("❌ MONGO_URL or MONGODB_URI environment variable is required");
  process.exit(1);
}

async function migrateCategories() {
  console.log("📦 Migrating Categories...");
  const categories = await prisma.category.findMany();
  
  if (categories.length === 0) {
    console.log("  No categories to migrate");
    return 0;
  }

  const docs = categories.map((c) => ({
    _id: c.id,
    name: c.name,
    description: c.description,
    image: c.image,
    order: c.order,
    createdAt: c.createdAt,
  }));

  await Category.insertMany(docs, { ordered: false }).catch((err) => {
    if (err.code !== 11000) throw err; // Ignore duplicate key errors
  });

  console.log(`  ✅ Migrated ${categories.length} categories`);
  return categories.length;
}

async function migrateLocations() {
  console.log("📦 Migrating Locations...");
  const locations = await prisma.location.findMany();
  
  if (locations.length === 0) {
    console.log("  No locations to migrate");
    return 0;
  }

  const docs = locations.map((l) => ({
    _id: l.id,
    country: l.country,
    city: l.city,
    town: l.town,
  }));

  await Location.insertMany(docs, { ordered: false }).catch((err) => {
    if (err.code !== 11000) throw err;
  });

  console.log(`  ✅ Migrated ${locations.length} locations`);
  return locations.length;
}

async function migrateListings() {
  console.log("📦 Migrating Listings...");
  const listings = await prisma.rentHeavenUnit.findMany();
  
  if (listings.length === 0) {
    console.log("  No listings to migrate");
    return 0;
  }

  const docs = listings.map((l) => ({
    _id: l.id,
    title: l.title,
    price: l.price,
    pricePeriod: l.pricePeriod,
    availabilityCount: l.availabilityCount,
    availability: l.availability,
    mapUrl: l.mapUrl,
    locationId: l.locationId,
    image: l.image,
    isPopular: l.isPopular,
    amenities: l.amenities,
    images: l.images,
    workingDays: l.workingDays,
    workingHours: l.workingHours,
    categoryId: l.categoryId,
    description: l.description,
    status: l.status,
    userId: l.userId,
    createdAt: l.createdAt,
  }));

  await Listing.insertMany(docs, { ordered: false }).catch((err) => {
    if (err.code !== 11000) throw err;
  });

  console.log(`  ✅ Migrated ${listings.length} listings`);
  return listings.length;
}

async function migrateChats() {
  console.log("📦 Migrating Chats...");
  const chats = await prisma.chat.findMany();
  
  if (chats.length === 0) {
    console.log("  No chats to migrate");
    return 0;
  }

  const docs = chats.map((c) => ({
    _id: c.id,
    listingId: c.listingId,
    landlordId: c.landlordId,
    clientId: c.clientId,
    createdAt: c.createdAt,
    updatedAt: c.updatedAt,
  }));

  await Chat.insertMany(docs, { ordered: false }).catch((err) => {
    if (err.code !== 11000) throw err;
  });

  console.log(`  ✅ Migrated ${chats.length} chats`);
  return chats.length;
}

async function migrateMessages() {
  console.log("📦 Migrating Messages...");
  const messages = await prisma.message.findMany();
  
  if (messages.length === 0) {
    console.log("  No messages to migrate");
    return 0;
  }

  const docs = messages.map((m) => ({
    _id: m.id,
    chatId: m.chatId,
    senderId: m.senderId,
    content: m.content,
    read: m.read,
    createdAt: m.createdAt,
  }));

  await Message.insertMany(docs, { ordered: false }).catch((err) => {
    if (err.code !== 11000) throw err;
  });

  console.log(`  ✅ Migrated ${messages.length} messages`);
  return messages.length;
}

async function migrateNotifications() {
  console.log("📦 Migrating Notifications...");
  const notifications = await prisma.notification.findMany();
  
  if (notifications.length === 0) {
    console.log("  No notifications to migrate");
    return 0;
  }

  const docs = notifications.map((n) => ({
    _id: n.id,
    userId: n.userId,
    type: n.type,
    message: n.message,
    read: n.read,
    createdAt: n.createdAt,
  }));

  await Notification.insertMany(docs, { ordered: false }).catch((err) => {
    if (err.code !== 11000) throw err;
  });

  console.log(`  ✅ Migrated ${notifications.length} notifications`);
  return notifications.length;
}

async function migrateFavorites() {
  console.log("📦 Migrating Favorites...");
  const favorites = await prisma.favorite.findMany();
  
  if (favorites.length === 0) {
    console.log("  No favorites to migrate");
    return 0;
  }

  const docs = favorites.map((f) => ({
    _id: f.id,
    userId: f.userId,
    unitId: f.unitId,
    createdAt: f.createdAt,
  }));

  await Favorite.insertMany(docs, { ordered: false }).catch((err) => {
    if (err.code !== 11000) throw err;
  });

  console.log(`  ✅ Migrated ${favorites.length} favorites`);
  return favorites.length;
}

async function migrateApplications() {
  console.log("📦 Migrating Applications...");
  const applications = await prisma.application.findMany();
  
  if (applications.length === 0) {
    console.log("  No applications to migrate");
    return 0;
  }

  const docs = applications.map((a) => ({
    _id: a.id,
    userId: a.userId,
    unitId: a.unitId,
    message: a.message,
    createdAt: a.createdAt,
  }));

  await Application.insertMany(docs, { ordered: false }).catch((err) => {
    if (err.code !== 11000) throw err;
  });

  console.log(`  ✅ Migrated ${applications.length} applications`);
  return applications.length;
}

async function migrateUserEngagements() {
  console.log("📦 Migrating User Engagements...");
  const engagements = await prisma.userEngagement.findMany();
  
  if (engagements.length === 0) {
    console.log("  No user engagements to migrate");
    return 0;
  }

  const docs = engagements.map((e) => ({
    _id: e.id,
    userId: e.userId,
    actionType: e.actionType,
    createdAt: e.createdAt,
  }));

  await UserEngagement.insertMany(docs, { ordered: false }).catch((err) => {
    if (err.code !== 11000) throw err;
  });

  console.log(`  ✅ Migrated ${engagements.length} user engagements`);
  return engagements.length;
}

async function migrateLandlordApplications() {
  console.log("📦 Migrating Landlord Applications...");
  const apps = await prisma.landlordApplication.findMany();
  
  if (apps.length === 0) {
    console.log("  No landlord applications to migrate");
    return 0;
  }

  const docs = apps.map((a) => ({
    _id: a.id,
    userId: a.userId,
    status: a.status,
    responses: a.responses,
    adminId: a.adminId,
    createdAt: a.createdAt,
    updatedAt: a.updatedAt,
  }));

  await LandlordApplication.insertMany(docs, { ordered: false }).catch((err) => {
    if (err.code !== 11000) throw err;
  });

  console.log(`  ✅ Migrated ${apps.length} landlord applications`);
  return apps.length;
}

async function main() {
  console.log("🚀 Starting PostgreSQL to MongoDB Migration...\n");
  console.log(`📍 MongoDB: ${MONGO_URL?.substring(0, 50)}...`);
  
  // Connect to MongoDB
  await mongoose.connect(MONGO_URL!);
  console.log("✅ Connected to MongoDB\n");

  const results = {
    categories: 0,
    locations: 0,
    listings: 0,
    chats: 0,
    messages: 0,
    notifications: 0,
    favorites: 0,
    applications: 0,
    userEngagements: 0,
    landlordApplications: 0,
  };

  try {
    results.categories = await migrateCategories();
    results.locations = await migrateLocations();
    results.listings = await migrateListings();
    results.chats = await migrateChats();
    results.messages = await migrateMessages();
    results.notifications = await migrateNotifications();
    results.favorites = await migrateFavorites();
    results.applications = await migrateApplications();
    results.userEngagements = await migrateUserEngagements();
    results.landlordApplications = await migrateLandlordApplications();

    console.log("\n📊 Migration Summary:");
    console.log("─".repeat(40));
    Object.entries(results).forEach(([key, value]) => {
      console.log(`  ${key}: ${value} records`);
    });
    console.log("─".repeat(40));
    console.log(`  Total: ${Object.values(results).reduce((a, b) => a + b, 0)} records`);
    console.log("\n✅ Migration completed successfully!");
  } catch (error) {
    console.error("\n❌ Migration failed:", error);
    process.exit(1);
  } finally {
    await mongoose.disconnect();
    await prisma.$disconnect();
  }
}

main();
