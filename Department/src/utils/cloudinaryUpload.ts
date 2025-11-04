import { v2 as cloudinary } from 'cloudinary';
import multer from 'multer';
import { nanoid } from 'nanoid';
import { CLOUD_API_KEY, CLOUD_API_SECRET, CLOUD_NAME } from '../config/index.js';


// Configure Cloudinary
cloudinary.config({
  cloud_name: CLOUD_NAME!,
  api_key: CLOUD_API_KEY!,
  api_secret: CLOUD_API_SECRET!,
});

// Memory storage for Multer
const storage = multer.memoryStorage();
const upload = multer({ storage });

// Upload a base64 string to Cloudinary
const handleUploadCloudinary = async (base64Image: string): Promise<string | null> => {
  const customId = nanoid(10);

  try {
    const uploadResult = await cloudinary.uploader.upload(base64Image, {
      public_id: customId,
      resource_type: 'auto',
    });

    // Return optimized URL
    const optimizedUrl = cloudinary.url(customId, {
      fetch_format: 'auto',
      quality: 'auto',
    });

    return optimizedUrl;
  } catch (error) {
    console.error('Cloudinary Upload Error:', error);
    return null;
  }
};
export {
  upload,
  handleUploadCloudinary,
};
