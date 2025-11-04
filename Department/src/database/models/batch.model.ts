import mongoose, { Document, Schema } from "mongoose";

export interface InterfaceBatch extends Document {
    batch_name: string;
    students: string[];
    batch_resources:string[];
    department_id?:string
}

const batchSchema = new Schema<InterfaceBatch>({

    batch_name: {
        type: String,
        required: true,
        unique: true,
        trim: true
    },
    students: [
        {
            type:String
        }
    ],
    batch_resources: [
        {
            type:String
        }
    ],
    department_id: {
        type:String,
        required:true
    },
}, {
    toJSON: {
        transform(doc, ret) {
            delete ret.__v;
        }
    },
    timestamps: false
})

export const Batch = mongoose.model<InterfaceBatch>("Batch", batchSchema)