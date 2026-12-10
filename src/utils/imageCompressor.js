import imageCompression from "browser-image-compression";

export async function compressProofImages(files) {
    if (files.some((file) => !file.type.startsWith("image/"))) {
        throw new Error("Semua file harus berupa gambar.");
    }

    if (files.length > 4) {
        throw new Error("Maksimal 4 foto dapat diunggah.");
    }

    const options = {
        maxSizeMB: 0.5,
        maxWidthOrHeight: 1600,
        useWebWorker: true,
        fileType: "image/jpeg"
    };

    return Promise.all(files.map((file) => imageCompression(file, options)));
}
