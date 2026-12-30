import { Blog } from "../models/blog.js";
import { isValidObjectId } from "mongoose";
import { isRichStoryBody, cleanStoryBody } from "../services/storyBody.js";
import { Comment } from "../models/comment.js";

async function handleViewBlogById(req, res) {
  if (!isValidObjectId(req.params.id)) return res.status(404).send("Story not found");
  const blog = await Blog.findById(req.params.id).populate("createdBy");
  if (!blog) return res.status(404).send("Story not found");
  const comments = await Comment.find({ blogId: req.params.id }).populate(
    "createdBy"
  );
  return res.render("blog", {
    user: req.user,
    blog,
    comments,
    isRichBody: isRichStoryBody(blog.body),
    safeBody: cleanStoryBody(blog.body),
  });
}

async function handleComment(req, res) {
  await Comment.create({
    content: req.body.content,
    blogId: req.params.blogId,
    createdBy: req.user._id,
  });
  return res.redirect("/blog/" + req.params.blogId);
}

export { handleViewBlogById, handleComment };
