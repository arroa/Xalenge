import mongoose, { Schema, Document, Model } from "mongoose";
import { DestaqueStatus } from "../types";

export interface IDestaque extends Document {
  xalenge: mongoose.Types.ObjectId;
  destacadoPor: mongoose.Types.ObjectId; // TeamMember ID que hace el destaque
  destacadoA: mongoose.Types.ObjectId; // TeamMember ID que recibe el destaque
  comportamientos: mongoose.Types.ObjectId[]; // Array de Comportamientos seleccionados
  descripcion: string; // Por qué lo destaca
  status: DestaqueStatus;
  moderadoPor?: mongoose.Types.ObjectId; // User ID (TeamAdmin) que modera
  moderadoAt?: Date;
  motivoModeracion?: string; // Si fue moderado, el motivo
  createdAt: Date;
  updatedAt: Date;
}

const DestaqueSchema = new Schema<IDestaque>(
  {
    xalenge: {
      type: Schema.Types.ObjectId,
      ref: "Xalenge",
      required: true,
    },
    destacadoPor: {
      type: Schema.Types.ObjectId,
      ref: "TeamMember",
      required: true,
    },
    destacadoA: {
      type: Schema.Types.ObjectId,
      ref: "TeamMember",
      required: true,
    },
    comportamientos: [
      {
        type: Schema.Types.ObjectId,
        ref: "Comportamiento",
        required: true,
      },
    ],
    descripcion: {
      type: String,
      required: true,
      trim: true,
    },
    status: {
      type: String,
      enum: ["Propuesto", "Aprobado", "Moderado", "Anulado", "Eliminado"],
      default: "Propuesto",
    },
    moderadoPor: {
      type: Schema.Types.ObjectId,
      ref: "User",
    },
    moderadoAt: {
      type: Date,
    },
    motivoModeracion: {
      type: String,
    },
  },
  {
    timestamps: true,
  }
);

// Validación: no puede destacarse a sí mismo
DestaqueSchema.pre("save", function (next) {
  if (this.destacadoPor.toString() === this.destacadoA.toString()) {
    return next(new Error("No puedes destacarte a ti mismo"));
  }
  next();
});

// Índices
DestaqueSchema.index({ xalenge: 1, status: 1 });
DestaqueSchema.index({ destacadoA: 1 });
DestaqueSchema.index({ destacadoPor: 1 });
DestaqueSchema.index({ createdAt: -1 });

const Destaque: Model<IDestaque> =
  mongoose.models.Destaque ||
  mongoose.model<IDestaque>("Destaque", DestaqueSchema);

export default Destaque;


