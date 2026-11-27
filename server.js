
import "dotenv/config";
import express from "express";
import { MongoClient, ObjectId } from "mongodb";

const app = express();

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Environment variables
const PORT = process.env.PORT || process.env.PORT || 9500;
const url = process.env.MONGO_URI;
const dbName = process.env.DB_NAME || "productDB";

if (!url) {
    throw new Error("MONGO_URI environment variable is required");
}

const client = new MongoClient(url);
let db;

// CREATE BOOK
app.post("/api/v1/books", (req, res, next) => {
    const { title, author, category, publishedYear } = req.body;

    db.collection("books")
        .insertOne({ title, author, category, publishedYear })
        .then((result) => {
            res.status(201).json({
                message: "Book created successfully",
                data: { _id: result.insertedId, ...req.body }
            });
        })
        .catch((err) => {
            err.message = "Failed to create book";
            next(err);
        });
});

// GET BOOK BY ID
app.get("/api/v1/books/:id", (req, res, next) => {
    const { id } = req.params;

    if (!ObjectId.isValid(id)) {
        return res.status(400).json({ message: "Invalid book ID" });
    }

    db.collection("books")
        .findOne({ _id: new ObjectId(id) })
        .then((book) => {
            if (!book) {
                return res.status(404).json({ message: "Book not found" });
            }

            res.status(200).json({
                message: "Book fetched successfully",
                data: book
            });
        })
        .catch((err) => {
            err.message = "Book fetching failed";
            next(err);
        });
});

// GET ALL BOOKS
app.get("/api/v1/books", (req, res, next) => {
    const { category } = req.query;
    const query = category ? { category } : {};

    db.collection("books")
        .find(query)
        .toArray()
        .then((books) => {
            res.status(200).json({
                message: "All books fetched successfully",
                data: books
            });
        })
        .catch((err) => {
            err.message = "Failed to fetch books";
            next(err);
        });
});

// UPDATE BOOK
app.put("/api/v1/books/:id", (req, res, next) => {
    const { id } = req.params;
    const { title, author, category, publishedYear } = req.body;

    if (!ObjectId.isValid(id)) {
        return res.status(400).json({ message: "Invalid book ID" });
    }

    db.collection("books")
        .updateOne(
            { _id: new ObjectId(id) },
            { $set: { title, author, category, publishedYear } }
        )
        .then((result) => {
            if (result.matchedCount === 0) {
                return res.status(404).json({ message: "Book not found" });
            }

            res.status(200).json({ message: "Book updated successfully" });
        })
        .catch((err) => {
            err.message = "Failed to update book";
            next(err);
        });
});

// DELETE BOOK
app.delete("/api/v1/books/:id", (req, res, next) => {
    const { id } = req.params;

    if (!ObjectId.isValid(id)) {
        return res.status(400).json({ message: "Invalid book ID" });
    }

    db.collection("books")
        .deleteOne({ _id: new ObjectId(id) })
        .then((result) => {
            if (result.deletedCount === 0) {
                return res.status(404).json({ message: "Book not found" });
            }

            res.status(200).json({ message: "Book deleted successfully" });
        })
        .catch((err) => {
            err.message = "Failed to delete book";
            next(err);
        });
});

// INVALID ROUTES
app.use((req, res) => {
    res.status(404).json({ message: "Routes not found" });
});

// ERROR HANDLER
app.use((err, req, res, next) => {
    console.error(err);
    const status = err.statusCode || 500;
    res.status(status).json({
        message: err.message || "Internal server error"
    });
});

// CONNECT DATABASE FIRST, THEN START SERVER
async function startServer() {
    try {
        await client.connect();

        console.log("Connected to MongoDB");

        db = client.db(dbName);

        app.listen(PORT, () => {
            console.log(`Server running on port ${PORT}`);
        });

    } catch (err) {
        console.error("MongoDB connection failed:", err);
        process.exit(1);
    }
}

startServer();
