import fs from "fs/promises";
import path from "path";

class LocalStorage {

    async upload(file) {

        return {

            url:
                `/uploads/documents/${file.filename}`,

            fileName:
                file.originalname,

            mimeType:
                file.mimetype,

            size:
                file.size

        };

    }

    async delete(filePath) {

        try {

            const fullPath =
                path.join(
                    process.cwd(),
                    filePath.replace(/^\/+/, "")
                );

            await fs.unlink(fullPath);

        }
        catch (err) {

            console.log(err.message);

        }

    }

    getPublicUrl(filePath) {

        return filePath;

    }

}

export default new LocalStorage();
