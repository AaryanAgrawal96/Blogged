import { Schema, model } from "mongoose";

const blogSchema = new Schema(
  {
    title: {
      type: String,
      required: true,
    },
    category: {
      type: String,
      default: "Articles",
    },
    preview: {
      type: String,
      default: "",
    },
    body: {
      type: String,
      required: true,
    },
    coverUrl: {
      type: String,
      default: "/images/defaultCover.png",
    },
    likes: { type: [Schema.Types.ObjectId], ref: "user", default: [] },
    createdBy: {
      type: Schema.Types.ObjectId,
      ref: "user",
      required: true,
    },
  },
  { timestamps: true }
);

const Blog = model("blog", blogSchema);

export { Blog };
