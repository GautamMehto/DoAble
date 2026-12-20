import Modal from "react-modal";
import moment from "moment";
import { MdClose } from "react-icons/md";

const NotePreview = ({ note, isOpen, onClose }) => {
  if (!note) return null;

  return (
    <Modal
      isOpen={isOpen}
      onRequestClose={onClose}
      contentLabel="Note Preview"
      style={{
        overlay: {
          backgroundColor: "rgba(0, 0, 0, 0.2)",
          backdropFilter: "blur(2px)",
          zIndex: 1000,
        },
      }}
      ariaHideApp={false}
      className="bg-white p-5 rounded lg:w-2/5 min-w-2/5 max-w-4/5 max-h-fit mx-auto my-auto mt-5 md:mt-20"
    >
      {/* Close Button */}
      <button className="font-medium float-end" onClick={onClose}>
        <MdClose className="text-blue-500 hover:text-blue-700 text-2xl cursor-pointer" />
      </button>

      {/* Note Header */}
      <div className="flex justify-between items-start gap-4 pr-8">
        <div className="min-w-0">
          <label className="input-label">TITLE</label>
          <h2 className="text-2xl font-medium text-slate-950 wrap-break-words">
            {note.title}
          </h2>

          <p className="text-xs text-slate-500 mt-1">
            {/* Created on: {moment(note.createdOn).format("Do MMM YYYY")} */}
            {note.isEdit === true
              ? "Last Modified on: " +
                moment(note.createdOn).format("Do MMM YYYY")
              : "Created on: " + moment(note.createdOn).format("Do MMM YYYY")}
          </p>
        </div>
      </div>

      {/* Content */}
      <div className="mt-6">
        <label className="input-label">CONTENT</label>

        <div
          className=" mt-2 bg-slate-50 p-3 rounded text-sm text-slate-700 leading-6 h-[40vh] md:h-[45vh] overflow-y-auto
          "
        >
          {note.content}
        </div>
      </div>

      {/* Tags */}
      <div className="mt-5">
        <label className="input-label">TAGS</label>

        {note.tags?.length > 0 ? (
          <div className="flex flex-wrap gap-2 mt-2">
            {note.tags.map((tag, index) => (
              <span
                key={index}
                className="text-xs text-slate-500 bg-slate-100 px-2 py-1 rounded"
              >
                #{tag}
              </span>
            ))}
          </div>
        ) : (
          <p className="text-xs text-slate-400 mt-2">No tags</p>
        )}
      </div>
    </Modal>
  );
};

export default NotePreview;
