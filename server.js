 const express = require('express');
 const multer = require('multer');
 const { MongoClient, ServerApiVersion } = require('mongodb');
 const cors = require('cors');
 
 const app = express();
 const port = 3000;
 
 app.use(cors());
 app.use(express.json()); // for parsing application/json
 
 // MongoDB Connection URI
 const uri = "mongodb+srv://<your_username>:<your_password>@your_cluster_url/?retryWrites=true&w=majority";
 
 // Multer configuration for file storage
 const storage = multer.diskStorage({
     destination: function (req, file, cb) {
         cb(null, 'uploads/'); // Store files in the 'uploads' directory
     },
     filename: function (req, file, cb) {
         cb(null, Date.now() + '-' + file.originalname); // Rename the file
     }
 });
 
 const upload = multer({ storage: storage });
 
 // MongoDB Client
 const client = new MongoClient(uri, {
     serverApi: {
         version: ServerApiVersion.v1,
         strict: true,
         deprecationErrors: true,
     }
 });
 
 async function run() {
     try {
         // Connect the client to the server	(optional starting in v4.7)
         await client.connect();
         const db = client.db("chem_by_students"); // Database name
         const videos = db.collection("videos"); // Collection name
 
         // Upload Endpoint
         app.post('/uploadVideo', upload.single('videoFile'), async (req, res) => {
             if (!req.file) {
                 return res.status(400).send('No video file uploaded.');
             }
 
             const videoTitle = req.body.title;
             const videoDescription = req.body.description;
             const videoCategory = req.body.category;
             const videoFilename = req.file.filename;
 
             // Save video metadata to MongoDB
             const videoDocument = {
                 title: videoTitle,
                 description: videoDescription,
                 category: videoCategory,
                 filename: videoFilename, // Store the filename
                 filePath: `/uploads/${videoFilename}`, // Store the file path
                 uploadDate: new Date()
             };
 
             const result = await videos.insertOne(videoDocument);
             console.log(`Video inserted with ID: ${result.insertedId}`);
             res.send('Video uploaded successfully!');
         });
 
         // Fetch Videos Endpoint
         app.get('/videos', async (req, res) => {
             const videoList = await videos.find().toArray();
             res.json(videoList);
         });
 
         // Start the server
         app.listen(port, () => {
             console.log(`Server listening at http://localhost:${port}`);
         });
 
     } finally {
         // Ensures that the client will close when you finish/error
         // await client.close(); //Keep the connection open for the server
     }
 }
 run().catch(console.dir);