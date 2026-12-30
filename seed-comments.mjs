import "./config/env.js";
import mongoose from "mongoose";
import { User } from "./models/user.js";
import { Blog } from "./models/blog.js";
import { Comment } from "./models/comment.js";
const uri=process.env.MONGO_URL;
if(uri!=="mongodb://127.0.0.1:27017/blogged_dev") throw new Error("Local demo database only");
const rows=[
  [
    "The Last Train to Elsewhere",
    "leena.roy",
    "mira.sethi",
    "The mango in her suitcase is such a lovely detail. It makes the whole farewell feel lived-in rather than romanticized."
  ],
  [
    "The Last Train to Elsewhere",
    "leena.roy",
    "dev.malik",
    "I liked that the photograph never gets a dramatic resolution. Sometimes the promise itself is the ending."
  ],
  [
    "After the Rain",
    "noor.verma",
    "ira.das",
    "That last image of light filling the jar is beautiful. Three lines, and the garden feels completely awake."
  ],
  [
    "No One Told the Evening",
    "aman.sen",
    "noor.verma",
    "The child in the towel cape is my favourite part. It reminds us how easily we forget that time can be spent without being accounted for."
  ],
  [
    "No One Told the Evening",
    "aman.sen",
    "mira.sethi",
    "The list lying face down is such a simple act of defiance. I needed this today."
  ],
  [
    "Reading Slowly in an Age of Hurry",
    "mira.sethi",
    "leena.roy",
    "Returning to a book at a different age is such a strange experience. I used to think I had outgrown novels, when really I had outgrown the questions I asked of them."
  ],
  [
    "Reading Slowly in an Age of Hurry",
    "mira.sethi",
    "dev.malik",
    "I like reading goals, but I agree that a number should never become the whole point. Sometimes a page is more than enough."
  ],
  [
    "The House We Carry",
    "ira.das",
    "aman.sen",
    "The phrase about learning new ways to watch the morning rise is what stayed with me. It gives the poem a little hope without denying the homesickness."
  ],
  [
    "The House We Carry",
    "ira.das",
    "noor.verma",
    "I read this twice. The kitchen clock and the crooked chair made me think of my grandparents' house."
  ],
  [
    "A Cup of Tea Before the World Wakes",
    "dev.malik",
    "mira.sethi",
    "The two men exchanging nothing more than a nod is so quietly human. You have captured familiarity beautifully."
  ],
  [
    "A Cup of Tea Before the World Wakes",
    "dev.malik",
    "ira.das",
    "I especially loved the last sentence. An ordinary morning shouldn't need to justify itself by becoming something bigger."
  ],
  [
    "A Postcard from the Future",
    "dev.malik",
    "leena.roy",
    "The science-fiction premise is almost a distraction from the real story, in the best way. I am glad you didn't explain the mechanism."
  ],
  [
    "A Postcard from the Future",
    "dev.malik",
    "aman.sen",
    "Leaving the postcard in his father's book was such a tender ending. It made the impossible feel strangely ordinary."
  ],
  [
    "Winter Library",
    "ira.das",
    "noor.verma",
    "A whole afternoon distilled into the movement of the sun. I can almost hear the silence."
  ],
  [
    "Inventory of Ordinary Wonders",
    "noor.verma",
    "ira.das",
    "The bouquet on the bus is my favourite image. It makes me wonder about the small unseen stories unfolding around everyone."
  ],
  [
    "Inventory of Ordinary Wonders",
    "noor.verma",
    "dev.malik",
    "That last line feels like a reason to write in the first place."
  ],
  [
    "The River at Dusk",
    "aman.sen",
    "ira.das",
    "I enjoy the way the rhyme mirrors the movement of the water. The fallen leaf stanza is particularly gentle."
  ],
  [
    "Notes from a Secondhand Bookshop",
    "leena.roy",
    "mira.sethi",
    "Marginalia is part of why I love used books. One of my favourite novels has an old train ticket tucked inside it; I have never taken it out."
  ],
  [
    "Notes from a Secondhand Bookshop",
    "leena.roy",
    "noor.verma",
    "The marigold makes the whole book feel like a small archive. The detail stays with you."
  ],
  [
    "The Quiet Art of Paying Attention",
    "mira.sethi",
    "dev.malik",
    "The walk without headphones is a very good example. I often discover a shop or a tree on a street I've used for years."
  ],
  [
    "The Quiet Art of Paying Attention",
    "mira.sethi",
    "aman.sen",
    "The distinction between being exposed to something and attending to it is worth sitting with. A thoughtful essay."
  ]
];
await mongoose.connect(uri);
try {
 let count=0;
 for(const [title,ownerName,commenterName,content] of rows) {
   const owner=await User.findOne({email:ownerName+"@blogged.example"}).select("_id");
   const commenter=await User.findOne({email:commenterName+"@blogged.example"}).select("_id");
   if(!owner||!commenter) throw new Error("Seed accounts missing");
   const blog=await Blog.findOne({title,createdBy:owner._id}).select("_id");
   if(!blog) throw new Error("Seed story missing: "+title);
   if(await Comment.exists({blogId:blog._id,createdBy:commenter._id,content}))continue;
   await Comment.create({blogId:blog._id,createdBy:commenter._id,content});count++;
 }
 console.log("Created "+count+" demo responses on 12 seeded posts.");
}finally{await mongoose.disconnect();}
