import mongoose, { Schema, Document, Model } from "mongoose";
import { ComportamientoStatus } from "../types";

export interface IComportamiento extends Document {
  organizacion: mongoose.Types.ObjectId;
  nombre: string;
  descripcion: string;
  iconoUrl: string; // URL de Cloudinary
  status: ComportamientoStatus;
  createdAt: Date;
  updatedAt: Date;
}

const ComportamientoSchema = new Schema<IComportamiento>(
  {
    organizacion: {
      type: Schema.Types.ObjectId,
      ref: "Organizacion",
      required: true,
    },
    nombre: {
      type: String,
      required: true,
      trim: true,
    },
    descripcion: {
      type: String,
      required: true,
    },
    iconoUrl: {
      type: String,
      required: true,
    },
    status: {
      type: String,
      enum: ["Creado", "Anulado"],
      default: "Creado",
    },
  },
  {
    timestamps: true,
  }
);

// Índice para búsquedas rápidas
ComportamientoSchema.index({ organizacion: 1, status: 1 });

const Comportamiento: Model<IComportamiento> =
  mongoose.models.Comportamiento ||
  mongoose.model<IComportamiento>("Comportamiento", ComportamientoSchema);

export default Comportamiento;


