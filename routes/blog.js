import { Router } from "express";
import { isValidObjectId } from "mongoose";
import { randomUUID } from "node:crypto";
import { isRichStoryBody, cleanStoryBody } from "../services/storyBody.js";
import { Blog } from "../models/blog.js";
import { handleViewBlogById, handleComment } from "../controllers/blog.js";
import multer from "multer";
import path from "path";
const blogRouter = Router();

const blogCategories = {
  article: "Articles",
  freestyle: "Freestyles",
  haiku: "Haikus",
  poem: "Poems",
  prose: "Prose",
  "short-story": "Short-stories",
};

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, path.resolve(`./public/uploads/`));
  },
  filename: function (req, file, cb) {
    const fileName = `${Date.now()}-${file.originalname}`;
    cb(null, fileName);
  },
});

const upload = multer({ storage: storage });
// Only ordinary raster images are allowed for replacement covers.
const coverExtensions = { "image/jpeg": ".jpg", "image/png": ".png", "image/webp": ".webp", "image/gif": ".gif" };
const editUpload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, path.resolve("./public/uploads")),
    filename: (_req, file, cb) => cb(null, randomUUID() + coverExtensions[file.mimetype])
  }),
  limits: { fileSize: 8 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (!coverExtensions[file.mimetype]) return cb(new Error("Please choose a JPEG, PNG, WebP or GIF cover."));
    cb(null, true);
  }
});


blogRouter.route("/create").get((req, res) => {
  if (!req.user) {
    return res.redirect("/user/signin");
  }
  // Render create page where user selects type/genre after clicking
  return res.render("addBlog", {
    user: req.user,
    selectedType: null,
    categoryKey: null,
  });
});

blogRouter.route("/create/:type").get((req, res) => {
  if (!req.user) {
    return res.redirect("/user/signin");
  }
  const selectedType = blogCategories[req.params.type];
  if (!selectedType) {
    return res.status(404).send("Blog type not found");
  }
  return res.render("addBlog", {
    user: req.user,
    selectedType,
    categoryKey: req.params.type,
  });
});

blogRouter.route("/").post(upload.single("coverImg"), async (req, res) => {
  if (!req.user) return res.redirect("/user/signin");
  const { title, body } = req.body;
  const category = req.body.category?.trim() || "Articles";
  const preview = req.body.preview?.trim() || "";
  const coverUrl = req.file
    ? `/uploads/${req.file.filename}`
    : "/images/defaultCover.png";
  const blog = await Blog.create({
    body: cleanStoryBody(body),
    title,
    category,
    preview,
    createdBy: req.user._id,
    coverUrl,
  });
  return res.redirect("/blog/" + blog._id);
});

// An editor is only available to the author, even if someone manually opens its URL.
async function requireStoryOwner(req, res, next) {
  if (!req.user?._id) return res.redirect("/user/signin");
  if (!isValidObjectId(req.params.id)) return res.status(404).send("Story not found");
  const story = await Blog.findById(req.params.id);
  if (!story) return res.status(404).send("Story not found");
  if (String(story.createdBy) !== String(req.user._id)) {
    return res.status(403).send("You can only edit your own stories.");
  }
  req.editingStory = story;
  return next();
}

// Author check runs before multer, so non-owners cannot upload replacement files.
blogRouter.route("/:id/edit")
  .get(requireStoryOwner, (req, res) => res.render("addBlog", {
    user: req.user, selectedType: req.editingStory.category,
    categoryKey: null, editingStory: req.editingStory, isRichBody: isRichStoryBody(req.editingStory.body)
  }))
  .post(requireStoryOwner, editUpload.single("coverImg"), async (req, res) => {
    const { title, category, preview, body } = req.body;
    const allowed = Object.values(blogCategories);
    const cleanedBody = typeof body === "string" ? cleanStoryBody(body) : "";
    if (typeof title !== "string" || !title.trim() ||
        !allowed.includes(category) || !cleanedBody.trim() ||
        (!cleanedBody.replace(/<[^>]*>/g, "").trim() && !/<img\b/i.test(cleanedBody))) {
      return res.status(400).render("addBlog", {
        user: req.user, selectedType: req.editingStory.category, categoryKey: null,
        editingStory: req.editingStory, isRichBody: isRichStoryBody(req.editingStory.body),
        error: "A title, valid genre and story body are required."
      });
    }
    const updates = {
      title: title.trim(), category,
      preview: typeof preview === "string" ? preview.trim().slice(0, 200) : "",
      body: cleanedBody
    };
    if (req.file) updates.coverUrl = "/uploads/" + req.file.filename;
    const saved = await Blog.findOneAndUpdate(
      { _id: req.editingStory._id, createdBy: req.user._id },
      { $set: updates }, { new: true, runValidators: true }
    );
    if (!saved) return res.status(403).send("Story no longer belongs to you.");
    return res.redirect("/blog/" + saved._id);
  });


// Likes are idempotent: set the desired state, rather than blindly flip it.
blogRouter.post("/:id/like", async (req, res) => {
  const wantsJson = req.get("accept")?.includes("application/json");
  if (!req.user?._id) return wantsJson ? res.status(401).json({ error:"Sign in to appreciate a story." }) : res.redirect("/user/signin");
  if (!isValidObjectId(req.params.id)) return res.status(404).json({ error:"Story not found." });
  const desired = req.body.liked;
  if (desired !== "true" && desired !== "false") return res.status(400).json({ error:"Invalid appreciation state." });
  const change = desired === "true" ? { $addToSet:{ likes:req.user._id } } : { $pull:{ likes:req.user._id } };
  const story = await Blog.findByIdAndUpdate(req.params.id, change, { new:true, timestamps:false }).select("likes");
  if (!story) return res.status(404).json({ error:"Story not found." });
  const liked=(story.likes||[]).some(id=>String(id)===String(req.user._id));
  return wantsJson ? res.json({ liked, count:story.likes?.length||0 }) : res.redirect("/blog/"+story._id);
});

blogRouter.route("/:id").get(handleViewBlogById);

blogRouter.route("/comment/:blogId").post(handleComment);

export { blogRouter };
