import { APIError, STATUS_CODES } from "../utils/app_error.js";
import { handleUploadCloudinary } from "../utils/cloudinaryUpload.js";



class UploadService {

    constructor() {

    }

    async uploadImage(base64Image:string) {
        try {

            const result = await handleUploadCloudinary(base64Image);

            if (!result) {
                throw new APIError("API Error",STATUS_CODES.INTERNAL_ERROR,"Failed to upload the image")
            }
            
            return result

        } catch (error) {
            if (error instanceof Error) {
                const err = error as APIError
                throw new APIError("API Error", err.statusCode, err.message);
            }
            else {
                throw new APIError("API Error", STATUS_CODES.INTERNAL_ERROR, "An unknown error occurred");
            }
        }
    }

}

export {
    UploadService
}