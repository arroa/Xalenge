import mongoose, { Schema, Document, Model } from "mongoose";

export interface IXalenge extends Document {
  nombre: string;
  organizacion: mongoose.Types.ObjectId;
  teamAdmins: mongoose.Types.ObjectId[]; // Array de User IDs
  comportamientos: mongoose.Types.ObjectId[]; // Comportamientos heredados (fijos)
  createdAt: Date;
  updatedAt: Date;
}

const XalengeSchema = new Schema<IXalenge>(
  {
    nombre: {
      type: String,
      required: true,
      trim: true,
    },
    organizacion: {
      type: Schema.Types.ObjectId,
      ref: "Organizacion",
      required: true,
    },
    teamAdmins: [
      {
        type: Schema.Types.ObjectId,
        ref: "User",
      },
    ],
    comportamientos: [
      {
        type: Schema.Types.ObjectId,
        ref: "Comportamiento",
      },
    ],
  },
  {
    timestamps: true,
  }
);

// Índices
XalengeSchema.index({ organizacion: 1 });
XalengeSchema.index({ teamAdmins: 1 });

const Xalenge: Model<IXalenge> =
  mongoose.models.Xalenge ||
  mongoose.model<IXalenge>("Xalenge", XalengeSchema);

export default Xalenge;


