// Blogged's local-only editorial sample data. Run: node seed-demo.mjs
import "./config/env.js";
import mongoose from "mongoose";
import { randomBytes } from "node:crypto";
import { User } from "./models/user.js";
import { Blog } from "./models/blog.js";

const uri = process.env.MONGO_URL;
if (uri !== "mongodb://127.0.0.1:27017/blogged_dev") {
  throw new Error("Refusing to seed anything except the local blogged_dev database.");
}

const authors = [
  ["Mira Sethi", "mira.sethi@blogged.example"],
  ["Dev Malik", "dev.malik@blogged.example"],
  ["Leena Roy", "leena.roy@blogged.example"],
  ["Noor Verma", "noor.verma@blogged.example"],
  ["Aman Sen", "aman.sen@blogged.example"],
  ["Ira Das", "ira.das@blogged.example"]
];

const pieces = [
  { author: 2, category: "Short-stories", title: "The Last Train to Elsewhere", preview: "Two strangers share the only working lamp in a station that is about to close.", body: `By the time the stationmaster announced the final train, the rain had erased the town beyond the tracks. Meera held a ticket to a city she had never seen. Beside her sat a man with a wrapped parcel and no luggage.

"Are you leaving," he asked, "or arriving?"

She considered the question. "Both, I suppose."

He smiled and set the parcel on the bench between them. Inside was a photograph, yellowed at the edges: a woman beside a blue bicycle. He had been carrying it for thirty years, intending to return it to someone who had long since moved away.

When the train came, he stood, thanked her for listening, and walked out into the rain. Meera watched until he vanished. She boarded with the photograph in her coat pocket, carrying a small promise that was not her own.` },
  { author: 3, category: "Haikus", title: "After the Rain", preview: "A small scene, just after the clouds have passed.", body: `Rain leaves the garden
A snail crosses the doorstep
Light fills the empty jar` },
  { author: 4, category: "Freestyles", title: "No One Told the Evening", preview: "On growing older, and the strange persistence of little joys.", body: `No one told the evening
that I was meant to be elsewhere.

It came anyway,
with the bicycle bell from the lane,
the smell of ginger through a window,
the sky turning the colour of burnt paper.

I put the list of things I had not done
face down on the table.
For once, the world could wait.

I made tea.
And the evening made room for me.` },
  { author: 0, category: "Articles", title: "Reading Slowly in an Age of Hurry", preview: "What happens when we stop treating books as another thing to finish?", body: `There is a peculiar anxiety in turning a page while already thinking about the next book. We collect titles, track pages, and sometimes forget why we opened the first one.

Reading slowly is not the same as reading less. It means allowing a passage to interrupt your afternoon. It means rereading a sentence because its rhythm has caught something you could not otherwise name. A novel can become an extended conversation with a mind unlike your own, and conversations rarely improve when one participant is constantly checking the clock.

The next time you begin a book, try leaving the page counter alone. Read until something stays with you, then stop. You might discover that a small amount of attention is worth more than a large amount of progress.` },
  { author: 5, category: "Poems", title: "The House We Carry", preview: "A poem about home, distance, and the things that refuse to leave us.", body: `I thought a house was walls and light,
a door you locked against the night.
Then distance taught me, mile by mile,
the rooms could travel in a smile.

A kitchen clock, a crooked chair,
the scent of rain in summer air;
all folded small within the chest,
where absence builds its quiet nest.

And when the cities change their names,
some window keeps its evening flames.
We leave the place; the place stays near,
in every word we used to hear.` },
  { author: 1, category: "Prose", title: "A Cup of Tea Before the World Wakes", preview: "An ordinary morning, considered without haste.", body: `The street was still asleep, except for the milkman and a blue roll of smoke above the tea stall. I sat on its wooden bench and watched the owner measure sugar by instinct. He had made the same tea for twenty-three years and was still capable of a moment of concentration before pouring it.

Perhaps a life is built more often from these repetitions than from its celebrated turning points. In the space between two sips, nothing needed to be decided. For a few minutes, the morning was not preparation for a day. It was the day itself.` },
  { author: 1, category: "Short-stories", title: "A Postcard from the Future", preview: "A postcard arrives with a date that has not happened yet.", body: `An unmarked envelope slipped through the letterbox every Thursday. Most contained advertisements. This one contained a postcard with a picture of the old municipal swimming pool, demolished when Rohan was eleven.

On the back, in handwriting unmistakably his own, it said: "Go home for dinner on Friday. Nothing else matters."

He checked the date. It was nearly twenty years ahead.

Friday found him on a bus, holding the postcard against the window as the city receded. His mother complained that he had arrived without warning, then made an extra roti. His father wanted to know whether he was eating properly. He laughed and told them about the strange note.

Neither offered an explanation. They simply passed him the butter. By the end of the meal, he had forgotten to wonder how the postcard had been sent.` },
  { author: 5, category: "Haikus", title: "Winter Library", preview: "Three lines from a library in winter.", body: `Dust in winter light
A page turns without a sound
The sun moves one shelf` },
  { author: 3, category: "Freestyles", title: "Inventory of Ordinary Wonders", preview: "A catalogue of things that have no business being so beautiful.", body: `The shadow of a tree on a parked car.
The last orange in a fruit bowl.
A friend's voice arriving through a bad connection.
A kettle beginning to sing before anyone speaks.

These are not things I know how to keep.
So I keep them in a sentence,
where the light can change
but nothing has to disappear.` },
  { author: 4, category: "Poems", title: "The River at Dusk", preview: "A river holds the sky for a moment, and then lets it go.", body: `The river wore a thread of gold
until the sun began to fold.
A heron crossed the cooling blue,
as silent as a thought half true.

I asked the water where it went.
It took what light the daylight lent,
and carried on beyond my sight,
unburdened by the coming night.` },
  { author: 2, category: "Prose", title: "Notes from a Secondhand Bookshop", preview: "Every used book has a history the shopkeeper cannot quite sell.", body: `There was a pressed marigold between pages seventy and seventy-one. In the margins someone had written three question marks and, elsewhere, the name of a city. I knew nothing about the person who owned the book before me, but for a moment we seemed to share a table.

I bought it for the price of a coffee and carried it home in a paper bag. What I had acquired was not quite a book and not quite a stranger's memory. It was an object that had survived someone's changing life. I opened it at page one, careful to leave the flower where it lay.` },
  { author: 0, category: "Articles", title: "The Quiet Art of Paying Attention", preview: "On what we notice when we allow a few moments to belong to nothing.", body: `Attention is a resource we often spend before deciding where it ought to go. A notification, a conversation overheard in passing, a headline we do not need: these are all small claims on the day.

But attention can be deliberately reclaimed. Try walking a familiar street without headphones. Notice the way the light falls at a different hour, the shop that opens later than the others, the trees whose leaves have changed colour. Neither the route nor the world has become more interesting. You have simply become more available to it.

Paying attention does not demand a dramatic change in one's life. Sometimes it begins with allowing one ordinary moment to be enough.` }
];

await mongoose.connect(uri);
try {
  const ids = [];
  for (const [username, email] of authors) {
    let user = await User.findOne({ email });
    if (!user) {
      // User.create runs the model's bcrypt pre-save hook.
      user = await User.create({ username, email, password: randomBytes(32).toString("hex") });
      console.log("Created author:", username);
    }
    ids.push(user._id);
  }
  let inserted = 0;
  for (const { author, ...piece } of pieces) {
    const createdBy = ids[author];
    if (await Blog.exists({ title: piece.title, createdBy })) continue;
    await Blog.create({ ...piece, createdBy });
    console.log("Published:", piece.category, "-", piece.title);
    inserted++;
  }
  console.log("Done:", inserted, "new pieces. Refresh localhost:8000.");
} finally {
  await mongoose.disconnect();
}
