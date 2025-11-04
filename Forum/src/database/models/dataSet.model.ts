import mongoose, { Document, Schema } from "mongoose";

export interface InterfaceDataSet extends Document {
    content: string;
    vectorId: string;
}

const dataSetSchema = new Schema<InterfaceDataSet>({
    content: {
        type: String,
        required: true,
    },
    vectorId: {
        type: String,
        required: true,
        unique: true,
    }
}, {
    toJSON: {
        transform(doc, ret) {
            delete ret.__v;
        }
    },
    timestamps: true
});

export const DataSet = mongoose.model<InterfaceDataSet>("DataSet", dataSetSchema);
