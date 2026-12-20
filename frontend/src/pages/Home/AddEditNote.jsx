import { useState } from "react";
import TagInput from "../../components/Input/TagInput";
import { MdClose } from "react-icons/md";
import axiosInstance from "../../utils/axiosInstance";
import toast from "react-hot-toast";
import { toastError, toastLoading, toastSuccess } from "../../utils/toast";

const AddEditNote = ({ noteData, type, onClose, getAllNotes }) => {
  const [title, setTitle] = useState(noteData?.title || "");
  const [content, setContent] = useState(noteData?.content || "");
  const [tags, setTags] = useState(noteData?.tags || []);
  const [error, setError] = useState(""); // State to hold error messages

  // Add Note Function
  const AddNewNote = async () => {
    const toastId = toastLoading("Creating Your Note...");
    try {
      const response = await axiosInstance.post("/add-note", {
        title,
        content,
        tags,
      });
      if (response.status === 200) {
        console.log(response);
        toastSuccess(response.data.message);
        toast.dismiss(toastId);
        getAllNotes();
        onClose();
      }
    } catch (error) {
      if (
        error.response &&
        error.response.data &&
        error.response.data.message
      ) {
        setError(error.response.data.message);
        toastError(error.response.data.message);
      }
    }
  };

  // Edit Note Function
  const EditNote = async () => {
    const noteId = noteData._id;

    // Check whether anything has changed
    const isTitleChanged = title !== noteData.title;
    const isContentChanged = content !== noteData.content;

    // Compare tags properly
    const isTagsChanged =
      JSON.stringify(tags) !== JSON.stringify(noteData.tags);

    // Check all fields
    const hasChanges = isTitleChanged || isContentChanged || isTagsChanged;

    // If nothing changed, don't call API
    if (!hasChanges) {
      setError("Nothing has changed");
      return;
    }

    const toastId = toastLoading("Updating Your Note...");

    try {
      const response = await axiosInstance.put(`/edit-note/${noteId}`, {
        title,
        content,
        tags,
      });

      if (response.status === 200) {
        toast.dismiss(toastId);
        toastSuccess(response.data.message);
        getAllNotes();
        onClose();
      }
    } catch (error) {
      toast.dismiss(toastId);

      if (
        error.response &&
        error.response.data &&
        error.response.data.message
      ) {
        setError(error.response.data.message);
        toastError(error.response.data.message);
      } else {
        toastError("Something went wrong");
      }
    }
  };

  // Field Validation By Frontend
  const handleAddEditNote = () => {
    if (!title) {
      setError("Please enter a title");
      return;
    }
    if (!content) {
      setError("Please enter content");
      return;
    }
    if (tags.length === 0) {
      setError("Please add at least one tag");
      return;
    }
    setError("");

    if (type === "add") {
      AddNewNote();
    } else if (type === "edit") {
      EditNote();
    }
  };

  return (
    <div>
      <button className="font-medium float-end " onClick={onClose}>
        <MdClose className="text-blue-500 hover:text-blue-700 text-2xl" />
      </button>

      <div className="flex flex-col gap-2">
        <label className="input-label">TITLE</label>
        <input
          type="text"
          className="text-2xl text-slate-950 outline-none"
          placeholder="Go To Gym At 5"
          value={title}
          maxLength={50}
          onChange={(e) => setTitle(e.target.value)}
        />
      </div>
      <span className="text-xs text-slate-400">{title.length}/50</span>

      <div className="flex flex-col gap-2 mt-4">
        <label className="input-label">CONTENT</label>
        <textarea
          type="text"
          className=" text-slate-950 outline-none bg-slate-50 p-2 rounded resize-none"
          placeholder="Add Content"
          value={content}
          onChange={(e) => setContent(e.target.value)}
          rows={10}
        />
      </div>
      <div className="mt-3"></div>
      <label className="input-label">TAGS</label>
      <TagInput tags={tags} setTags={setTags} setError={setError} />
      {/* Display error message if it exists */}
      {error && <p className="w-full text-red-500 text-xs mb-2">{error}</p>}

      <button
        className="btn-primary font-medium mt-1 p-3"
        onClick={handleAddEditNote}
      >
        {type === "edit" ? "UPDATE NOTE" : "ADD NOTE"}
      </button>
    </div>
  );
};

export default AddEditNote;
