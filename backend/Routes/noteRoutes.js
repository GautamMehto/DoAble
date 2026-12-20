const express = require("express");
const { authenticateToken } = require("../middleware/authMiddleware");
const {
  getNotes,
  addNote,
  editNote,
  deleteNote,
  updateNotePinned,
  completeNote,
  searchNotes,
} = require("../controllers/noteController");

const router = express.Router();

router.get("/get-notes", authenticateToken, getNotes);
router.post("/add-note", authenticateToken, addNote);
router.put("/edit-note/:noteId", authenticateToken, editNote);
router.delete("/delete-note/:noteId", authenticateToken, deleteNote);
router.put("/update-note-pinned/:noteId", authenticateToken, updateNotePinned);
router.put("/complete-note/:noteId", authenticateToken, completeNote);
router.get("/search-notes/", authenticateToken, searchNotes);

module.exports = router;
