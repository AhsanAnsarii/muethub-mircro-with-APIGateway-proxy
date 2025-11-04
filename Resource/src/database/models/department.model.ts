import mongoose ,{Document, Schema, Types} from "mongoose";

export interface InterfaceDepartment extends Document {
    dept_name: string;
    dept_image?: string;
    dept_about: string;
    chat_group_id:Types.ObjectId;
    muet_group_id:Types.ObjectId;
}

// teachers can also be get using department_id and user_type as teacher

const departmentSchema=new Schema<InterfaceDepartment>({
    dept_name:{
        type:String,
        unique:true,
        required:true,
        trim:true,
    },
    dept_image:{
        type:String,
        trim:true,
        // required:true
    },
    dept_about:{
        type:String,
        trim:true,
        required:true
    },
    chat_group_id:{
        type:Schema.Types.ObjectId,
        ref:"Chat"
    },
    muet_group_id:{
        type:Schema.Types.ObjectId,
        ref:"Chat"
    },
},{
    toJSON:{
        transform(doc,ret){
            delete ret.__v
        }
    },
    timestamps:false
})

export const Department = mongoose.model<InterfaceDepartment>("Department",departmentSchema)