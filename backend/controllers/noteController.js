const Note = require("../models/note.model");

/**
 * Fetch all notes belonging to the authenticated user.
 */
const getNotes = async (req, res) => {
  const { user } = req.user;

  try {
    const notes = await Note.find({ userId: user._id }).sort({
      isPinned: -1,
      createdOn: -1,
    });

    const fetchmessage =
      notes.length == 0 ? "No Notes Found" : "Notes Fetched Successfully";

    return res.json({
      error: false,
      notes,
      message: fetchmessage,
    });
  } catch (error) {
    return res.status(500).json({
      error: true,
      message: "Internal Server Error",
    });
  }
};

/**
 * Create a new note for the authenticated user.
 */
const addNote = async (req, res) => {
  const { title, content, tags } = req.body;
  const { user } = req.user;

  if (!title) {
    return res
      .status(400)
      .json({ error: true, message: "Title is Required (by Backend)" });
  }
  if (!content) {
    return res
      .status(400)
      .json({ error: true, message: "Content is Required (by Backend)" });
  }

  try {
    const note = new Note({
      title,
      content,
      tags: tags || [],
      userId: user._id,
    });

    await note.save();

    return res.json({
      error: false,
      note,
      message: "Note Added Successfully",
    });
  } catch (error) {
    return res.status(500).json({
      error: true,
      message: "Internal Server Error",
    });
  }
};

/**
 * Update an existing note owned by the authenticated user.
 */
const editNote = async (req, res) => {
  const noteId = req.params.noteId;
  const { title, content, tags, createdOn } = req.body;
  const { user } = req.user;

  try {
    const note = await Note.findOne({
      _id: noteId,
      userId: user._id,
    });

    if (!note) {
      return res.status(404).json({
        error: true,
        message: "Note Not Found",
      });
    }

    // Check if anything has actually changed
    const isTitleChanged = title !== undefined && title !== note.title;

    const isContentChanged = content !== undefined && content !== note.content;

    const isTagsChanged =
      tags !== undefined && JSON.stringify(tags) !== JSON.stringify(note.tags);

    const isCreatedOnChanged =
      createdOn !== undefined && createdOn !== note.createdOn;

    const hasChanges =
      isTitleChanged || isContentChanged || isTagsChanged || isCreatedOnChanged;

    // Nothing changed
    if (!hasChanges) {
      return res.status(400).json({
        error: true,
        message: "Nothing has changed",
      });
    }

    // Update fields
    if (title !== undefined) {
      note.title = title;
    }

    if (content !== undefined) {
      note.content = content;
    }

    if (tags !== undefined) {
      note.tags = tags;
    }

    if (createdOn !== undefined) {
      note.createdOn = createdOn;
    }

    note.isEdit = true;

    await note.save();

    return res.status(200).json({
      error: false,
      note,
      message: "Note Updated Successfully",
    });
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      error: true,
      message: "Internal Server Error",
    });
  }
};

/**
 * Delete a note owned by the authenticated user.
 */
const deleteNote = async (req, res) => {
  const noteId = req.params.noteId;
  const { user } = req.user;

  try {
    const note = await Note.findOne({ _id: noteId, userId: user._id });

    if (!note) {
      return res.status(404).json({ error: true, message: "Note not found" });
    }
    await Note.deleteOne({ _id: noteId, userId: user._id });

    return res.json({
      error: false,
      message: "Note deleted successfully",
    });
  } catch (error) {
    return res
      .status(500)
      .json({ error: true, message: "Internal Server Error" });
  }
};

/**
 * Pin or unpin a note.
 */
const updateNotePinned = async (req, res) => {
  const noteId = req.params.noteId;
  const { isPinned } = req.body;
  const { user } = req.user;

  try {
    const note = await Note.findOne({ _id: noteId, userId: user._id });
    if (!note) {
      return res.status(404).json({ error: true, message: "Note Not Found" });
    }

    note.isPinned = isPinned || false;

    await note.save();
    return res.json({
      error: false,
      pinnedStatus: note.isPinned,
      message: "Pin Status changed",
    });
  } catch (error) {
    return res
      .status(500)
      .json({ error: true, message: "Internal Server Error" });
  }
};

/**
 * Mark or unmark a note as completed.
 */
const completeNote = async (req, res) => {
  const noteId = req.params.noteId;
  const { isComplete } = req.body;
  const { user } = req.user;

  try {
    const note = await Note.findOne({ _id: noteId, userId: user._id });
    if (!note) {
      return res.status(404).json({ error: true, message: "Note Not Found" });
    }

    note.isComplete = isComplete || false;

    await note.save();
    return res.json({
      error: false,
      isCompleteStatus: note.isComplete,
      message: "Marked As Completed",
    });
  } catch (error) {
    return res
      .status(500)
      .json({ error: true, message: "Internal Server Error" });
  }
};

/**
 * Search notes by title or content for the authenticated user.
 */
const searchNotes = async (req, res) => {
  const { user } = req.user;
  const { query } = req.query;

  if (!query) {
    return res.status(400).json({
      error: true,
      message: "Search Query is required",
    });
  }
  try {
    const matchingNotes = await Note.find({
      userId: user._id,
      $or: [
        { title: { $regex: new RegExp(query, "i") } },
        { content: { $regex: new RegExp(query, "i") } },
      ],
    });
    const fetchmessage =
      matchingNotes.length == 0
        ? "No Notes Found"
        : "Notes Fetched Successfully";

    return res.status(200).json({
      error: false,
      notes: matchingNotes,
      message: fetchmessage,
    });
  } catch (error) {
    return res.status(500).json({
      error: true,
      message: "Internal Server Error",
    });
  }
};

module.exports = {
  getNotes,
  addNote,
  editNote,
  deleteNote,
  updateNotePinned,
  completeNote,
  searchNotes,
};
