import mongoose, { Mongoose } from "mongoose";

declare global {
  var __db_con: Promise<Mongoose>;
}

global.__db_con ??= (async () => {
  const MONGODB_URI = import.meta.env.MONGODB_URI;
  if (!MONGODB_URI) throw new Error("MONGODB_URI is not defined");

  console.log("Connecting to MongoDB");
  const con =  mongoose.connect(MONGODB_URI, { dbName: "hotel-pos-rfh" });
  console.log("Connected to MongoDB");

  return con;
})();

export const connectDb = async () => {
  await global.__db_con
};
