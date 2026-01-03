import mongoose, { Schema, Document, Model } from "mongoose";
import { VisibilityMode } from "../types";

export interface IOrganizacion extends Document {
  nombre: string;
  colorPalette: {
    primary: string;
    secondary: string;
    accent: string;
  };
  visibilityMode: VisibilityMode;
  orgAdmin: mongoose.Types.ObjectId; // User ID del OrgAdmin
  createdAt: Date;
  updatedAt: Date;
}

const OrganizacionSchema = new Schema<IOrganizacion>(
  {
    nombre: {
      type: String,
      required: true,
      trim: true,
    },
    colorPalette: {
      primary: { type: String, default: "#3B82F6" },
      secondary: { type: String, default: "#8B5CF6" },
      accent: { type: String, default: "#10B981" },
    },
    visibilityMode: {
      type: String,
      enum: ["ModoInter", "ModoIntra", "ModoSilence"],
      default: "ModoIntra",
    },
    orgAdmin: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

const Organizacion: Model<IOrganizacion> =
  mongoose.models.Organizacion ||
  mongoose.model<IOrganizacion>("Organizacion", OrganizacionSchema);

export default Organizacion;


