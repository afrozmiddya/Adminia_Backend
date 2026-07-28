import { createClient } from '@supabase/supabase-js';
import fs from 'fs/promises';
import path from 'path';
import crypto from 'crypto';

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_KEY || process.env.SUPABASE_KEY;
const supabase = supabaseUrl && supabaseKey ? createClient(supabaseUrl, supabaseKey) : null;
const bucketName = process.env.SUPABASE_BUCKET || 'documents';

class SupabaseStorage {
    async upload(file) {
        if (!supabase) throw new Error("Supabase credentials not configured in environment");

        // Read the file saved locally by multer
        const fileBuffer = await fs.readFile(file.path);
        const fileExt = path.extname(file.originalname);
        const fileName = `${crypto.randomUUID()}${fileExt}`;
        const filePath = `uploads/${fileName}`;

        const { data, error } = await supabase
            .storage
            .from(bucketName)
            .upload(filePath, fileBuffer, {
                contentType: file.mimetype,
                upsert: false
            });

        if (error) {
            throw new Error(`Supabase Upload Error: ${error.message}`);
        }

        // Clean up the local file created by multer
        try {
            await fs.unlink(file.path);
        } catch (err) {
            console.error("Error deleting local file after Supabase upload:", err.message);
        }

        const { data: { publicUrl } } = supabase.storage.from(bucketName).getPublicUrl(filePath);

        return {
            url: publicUrl,
            fileName: file.originalname,
            mimeType: file.mimetype,
            size: file.size,
            storagePath: filePath // Internal path for deletion if needed
        };
    }

    async delete(fileUrl) {
        if (!supabase) {
            console.warn("Supabase credentials missing, cannot delete from Supabase");
            return;
        }

        try {
            const urlObj = new URL(fileUrl);
            const pathParts = urlObj.pathname.split(`/${bucketName}/`);
            if (pathParts.length > 1) {
                const filePath = pathParts[1];
                const { error } = await supabase.storage.from(bucketName).remove([filePath]);
                if (error) {
                    console.error("Supabase Delete Error:", error.message);
                }
            }
        } catch (err) {
            console.error("Error parsing file URL for deletion:", err.message);
        }
    }

    getPublicUrl(filePath) {
        return filePath;
    }
}

export default new SupabaseStorage();