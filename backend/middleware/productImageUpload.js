import multer from "multer";

const imageUpload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024,
    files: 1,
  },
  fileFilter: (req, file, callback) => {
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.mimetype)) {
      const error = new Error("Upload a JPG, PNG, or WebP image.");
      error.statusCode = 400;
      callback(error);
      return;
    }

    callback(null, true);
  },
});

const parseProductImage = (req, res, next) => {
  imageUpload.single("image")(req, res, (error) => {
    if (error instanceof multer.MulterError) {
      error.statusCode = error.code === "LIMIT_FILE_SIZE" ? 413 : 400;
      error.message =
        error.code === "LIMIT_FILE_SIZE"
          ? "Image must be 5 MB or smaller."
          : "Unable to process uploaded image.";
    }

    next(error);
  });
};

export default parseProductImage;
