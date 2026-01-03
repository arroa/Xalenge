import mongoose, { Schema, Document, Model } from "mongoose";

export interface IUser extends Document {
  email: string;
  nombre: string;
  role?: "superadmin"; // Solo para SuperAdmin, opcional. Los demás roles se determinan por relaciones
  createdAt: Date;
  updatedAt: Date;
}

const UserSchema = new Schema<IUser>(
  {
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    nombre: {
      type: String,
      required: true,
      trim: true,
    },
    role: {
      type: String,
      enum: ["superadmin"],
      required: false, // Solo necesario para SuperAdmin
    },
    // organizaciones ya no se usa - el rol de OrgAdmin se determina por Organizacion.orgAdmin
  },
  {
    timestamps: true,
  }
);

// No necesita índice explícito: el campo email ya tiene unique: true que crea el índice automáticamente

const User: Model<IUser> =
  mongoose.models.User || mongoose.model<IUser>("User", UserSchema);

export default User;


