import express from "express";
import bodyParser from "body-parser";
import { readFile, writeFile } from 'fs/promises'; // Using cleaner promises
import { title } from "process";

const app = express();
const port = 3000;

app.use(express.static('public')); 

app.use(bodyParser.urlencoded({ extended: true }));

app.get("/", (req, res) => {
  res.render("index.ejs")
});

app.post("/submit", async (req, res) => {
  const title = req.body["Title"];
  const description = req.body["Description"];
  const emailId = req.body["Email_id"];
  const message = req.body["Message"];

  // 1. Create a single post object (not an array)
  const newPost = { id: Date.now(), title, description, emailId, message };

  // 2. We'll load historical posts into this temporary array
  let existingPosts = [];

  try {
    // 3. READ the old data first (using await so it actually waits for the file)
    const fileData = await readFile('data.json', 'utf8');
    if (fileData && fileData.trim() !== "") {
      existingPosts = JSON.parse(fileData);
    }
  } catch (err) {
    // If file doesn't exist yet (ENOENT), we safely fall back to an empty array []
    if (err.code !== 'ENOENT') {
      console.error("Error reading file:", err);
    }
  }

  // 4. MODIFY: Add the new single post object to your history array
  existingPosts.push(newPost);

  // 5. WRITE: Save everything back to the file
  try {
    const dataToWrite = JSON.stringify(existingPosts, null, 2);
    await writeFile("data.json", dataToWrite, 'utf8');
    console.log('File updated and saved successfully!');
  } catch (err) {
    console.error("Error writing file:", err);
  }

  // 6. RENDER: Send the visual response to the user
  res.render("Success.ejs");
});


app.post("/viewPost", async (req, res) => {
  try {
    // 1. Read the JSON file as a text string
    const fileData = await readFile('data.json', 'utf8');
    
    // 2. Parse the string into a real JavaScript array
    const posts = JSON.parse(fileData);

    // 3. Export it to your EJS file
    res.render("viewPost.ejs", { 
      postArray: posts 
    });

  } catch (err) {
    console.error("Could not read data.json:", err);
    // Fallback: send an empty array so EJS doesn't crash
    res.render("viewPost.ejs", { postArray: [] }); 
  }
});


app.get("/edit/:id", async (req, res) => {
  const postId = Number(req.params.id); // Grab the ID from the URL string

  try {
    const fileData = await readFile('data.json', 'utf8');
    const posts = JSON.parse(fileData);

    // Find the specific post that matches the ID
    const postToEdit = posts.find(p => p.id === postId);

    if (!postToEdit) {
      return res.status(404).send("Post not found");
    }

    // Render an edit form template, passing the post data
    res.render("editPost.ejs", { post: postToEdit });

  } catch (err) {
    console.error(err);
    res.status(500).send("Error loading edit page");
  }
});


app.post("/update/:id", async (req, res) => {
  const postId = Number(req.params.id);
  const updatedTitle = req.body["Title"];
  const updatedDescription = req.body["Description"];

  try {
    const fileData = await readFile('data.json', 'utf8');
    let posts = JSON.parse(fileData);

    // Map through the array and replace the data for the matching ID
    posts = posts.map(post => {
      if (post.id === postId) {
        return {
          ...post, // Keep old data like emailId or message if they weren't changed
          title: updatedTitle,
          description: updatedDescription
        };
      }
      return post; // Leave other posts untouched
    });

    // Save the newly modified array back to data.json
    await writeFile('data.json', JSON.stringify(posts, null, 2), 'utf8');

    // Send the user back to the updated viewPost screen
    res.redirect("/viewPost"); // (Make sure your /viewPost GET or POST handler reads the file dynamically!)

  } catch (err) {
    console.error(err);
    res.status(500).send("Error saving edits");
  }
});


app.get("/delete/:id", async (req, res) => {
  const postId = Number(req.params.id); // Grab the ID from the URL string

  try {
    const fileData = await readFile('data.json', 'utf8');
    const posts = JSON.parse(fileData);

    // Find the specific post that matches the ID
    const postToDelete = posts.find(p => p.id === postId);

    if (!postToDelete) {
      
        return res.status(404).send("Post not found");

    } else{
        
      res.render("deletePost.ejs", {
        post: postToDelete
      })

    }

  } catch (err) {
    console.error(err);
    res.status(500).send("Error loading edit page");
  }
});


app.post("/confirmDeletion/:id", async (req, res) => {
  const postId = Number(req.params.id);

  try {
    const fileData = await readFile('data.json', 'utf8');
    let posts = JSON.parse(fileData);

    // Remove the post with the matching ID
    posts = posts.filter(post => post.id !== postId);

    // Save the newly modified array back to data.json
    await writeFile('data.json', JSON.stringify(posts, null, 2), 'utf8');

    // Send the user back to the updated viewPost screen
    res.redirect("/viewPost"); // (Make sure your /viewPost GET or POST handler reads the file dynamically!)

  } catch (err) {
    console.error(err);
    res.status(500).send("Error saving edits");
  }
});


app.get("/viewPost", async (req, res) => {
  try {
    const fileData = await readFile('data.json', 'utf8');
    let posts = [];
    if (fileData && fileData.trim() !== "") {
      posts = JSON.parse(fileData);
    }
    
    // Render the template with the full array
    res.render("viewPost.ejs", { postArray: posts });
  } catch (err) {
    console.error(err);
    res.render("viewPost.ejs", { postArray: [] });
  }
});

app.listen(port, () => {
  console.log(`Server running on port ${port}`);
});