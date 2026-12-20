import { MdAdd } from "react-icons/md";
import NoteCard from "../../components/Cards/NoteCard";
import Navbar from "../../components/Navbar/Navbar";
import AddEditNote from "./AddEditNote";
import { useEffect, useState } from "react";
import Modal from "react-modal";
import { useNavigate } from "react-router-dom";
import axiosInstance from "../../utils/axiosInstance";
import toast, { Toaster } from "react-hot-toast";
import { toastError, toastLoading, toastSuccess } from "../../utils/toast";
import EmptyCard from "../../components/Cards/EmptyCard";
import NotePreview from "../../components/Cards/NotePreview";
// import UserDetails from "../../components/UserDetails/UserDetails";

const Home = () => {
  const [OpenEditNoteModal, setOpenEditNoteModal] = useState({
    isShown: false,
    data: null,
    type: "add", // or "edit"
  });

  const [allNotes, setAllNotes] = useState([]);
  const [userInfo, setUserInfo] = useState(null);
  const [isSearch, setIsSeaarch] = useState(false);

  const [noteMessage, setNoteMessage] = useState("");

  const [selectedNote, setSelectedNote] = useState(null);

  const navigate = useNavigate();

  // Get User Info
  const getUserInfo = async () => {
    try {
      const response = await axiosInstance.get("/get-user");
      if (response.data && response.data.user) {
        setUserInfo(response.data.user);
      }
    } catch (error) {
      if (error.response.status === 401) {
        localStorage.clear();
        navigate("/login");
      }
    }
  };

  //Get All Notes Present in User Database
  const getAllNotes = async () => {
    try {
      const response = await axiosInstance.get("/get-notes");
      if (response.data && response.data.notes) {
        setAllNotes(response.data.notes);
        setNoteMessage(response.data.message);
      }
    } catch (error) {
      console.log("An Unexpected Error Occured", error);
    }
  };

  // Handle Edit Note Function
  const handleEditNote = (noteDetails) => {
    setOpenEditNoteModal({
      isShown: true,
      data: noteDetails,
      type: "edit",
    });
  };

  // Handle Delete Note Function
  const handleDeleteNote = async (noteDetails) => {
    const noteId = noteDetails._id;
    const toastId = toastLoading("Deleting Your Note...");
    try {
      const response = await axiosInstance.delete(`/delete-note/${noteId}`);
      toastSuccess(response.data.message);
      toast.dismiss(toastId);
      getAllNotes();
    } catch (error) {
      toastError(error.response.data.message);
    }
  };

  // Handle Pinned Note Function
  const handlePinNote = async (noteDetails) => {
    const noteId = noteDetails._id;
    const isPinned = noteDetails.isPinned;
    const toastId = toastLoading("Pinning Your Note...");
    try {
      const response = await axiosInstance.put(
        `/update-note-pinned/${noteId}`,
        {
          isPinned: !isPinned,
        },
      );
      toastSuccess(response.data.message);
      toast.dismiss(toastId);
      getAllNotes();
    } catch (error) {
      toastError(error.response.data.message);
    }
  };

  // Handle Complete Note Function
  const handleCompleteNote = async (noteDetails) => {
    const noteId = noteDetails._id;
    const isComplete = noteDetails.isComplete;
    const toastId = toastLoading("Marking as Complete...");
    try {
      const response = await axiosInstance.put(`/complete-note/${noteId}`, {
        isComplete: !isComplete,
      });
      toastSuccess(response.data.message);
      toast.dismiss(toastId);
      getAllNotes();
    } catch (error) {
      toastError(error.response.data.message);
    }
  };

  // Search For a Note
  const handleSearchNotes = async (query) => {
    const toastId = toastLoading("searching...");
    try {
      const response = await axiosInstance.get("/search-notes", {
        params: { query },
      });
      if (response.data && response.data.message) {
        (setIsSeaarch(true), setAllNotes(response.data.notes));
        toastSuccess(response.data.message);
        toast.dismiss(toastId);
      }
    } catch (error) {
      console.log(error.response);
      toastSuccess(error.response.data.message);
      toast.dismiss(toastId);
    }
  };

  //
  const handleClearSearch = () => {
    setIsSeaarch(false);
    getAllNotes();
  };

  useEffect(() => {
    getUserInfo();
    getAllNotes();
    return () => {};
  }, []);

  return (
    <>
      {/* ✅ Global Toaster */}
      <Toaster
        position="bottom-center"
        reverseOrder={false}
        toastOptions={{
          duration: 3000,
          style: {
            background: "#ffffff",
            color: "#111827",
            boxShadow: "0 8px 24px rgba(0,0,0,0.08)",
            borderRadius: "6px",
            padding: "12px 14px",
          },
        }}
      />
      {/* Navigation Bar */}
      <Navbar
        userInfo={userInfo}
        handleSearchNotes={handleSearchNotes}
        handleClearSearch={handleClearSearch}
      />

      <div className="container px-5 mx-auto">
        {allNotes.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mt-8">
            {allNotes.map((item) => {
              return (
                <NoteCard
                  key={item._id}
                  title={item.title}
                  content={item.content}
                  date={item.createdOn}
                  tags={item.tags}
                  isPinned={item.isPinned}
                  isComplete={item.isComplete}
                  onEdit={() => handleEditNote(item)}
                  onDelete={() => handleDeleteNote(item)}
                  onPinNote={() => handlePinNote(item)}
                  onOpen={() => setSelectedNote(item)}
                  onComplete={() => handleCompleteNote(item)}
                />
              );
            })}
          </div>
        ) : (
          <EmptyCard
            message={
              isSearch
                ? "Oops! No notes found matching your search."
                : noteMessage
            }
          />
        )}
      </div>

      {/* Note Preview Modal */}
      {selectedNote && (
        <NotePreview
          note={selectedNote}
          isOpen={!!selectedNote}
          onClose={() => setSelectedNote(null)}
        />
      )}
      <button
        className="btn-primary size-14 flex items-center justify-center rounded-full absolute bottom-8 right-8 hover:rotate-90 transition-all duration-300 "
        onClick={() => {
          setOpenEditNoteModal({ isShown: true, data: null, type: "add" });
        }}
        aria-label="Add Note"
      >
        <MdAdd className="text-white text-5xl" />
      </button>

      {/* Add/Edit Note pop-up Modal */}
      <Modal
        isOpen={OpenEditNoteModal.isShown}
        onRequestClose={() => setOpenEditNoteModal({ isShown: false })}
        style={{
          overlay: {
            backgroundColor: "rgba(0, 0, 0, 0.2)",
            backdropFilter: "blur(2px)",
          },
        }}
        ariaHideApp={false}
        className="bg-white p-5 rounded lg:w-2/5 min-w-2/5 max-w-4/5 max-h-fit mx-auto my-auto mt-10 md:mt-20"
      >
        <AddEditNote
          noteData={OpenEditNoteModal.data}
          type={OpenEditNoteModal.type}
          onClose={() =>
            setOpenEditNoteModal({ isShown: false, data: null, type: "add" })
          }
          getAllNotes={getAllNotes}
        />
      </Modal>
    </>
  );
};

export default Home;
