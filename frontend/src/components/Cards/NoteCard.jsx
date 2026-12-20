import { MdCreate, MdDelete, MdCheck, MdPushPin } from "react-icons/md";
import moment from "moment";
import NoteDropdownAction from "../NoteDropdownAction/NoteDropdownAction";
import { ImPushpin } from "react-icons/im";

const NoteCard = ({
  title,
  content,
  date,
  tags,
  isPinned,
  onEdit,
  onDelete,
  onPinNote,
  onComplete,
  isComplete,
  onOpen,
}) => {
  const noteActions = [
    {
      label: isPinned ? "Unpin Note" : "Pin Note",
      icon: <MdPushPin />,
      onClick: onPinNote,
    },
    {
      label: "Edit Note",
      icon: <MdCreate />,
      onClick: onEdit,
    },
    {
      label: isComplete ? "Mark As Uncomplete" : "Mark As Complete",
      icon: <MdCheck />,
      onClick: onComplete,
    },
    {
      label: "Delete Note",
      icon: <MdDelete />,
      onClick: onDelete,
    },
  ];

  return (
    <div
      onClick={onOpen}
      className={`relative p-4 border border-slate-300 flex flex-col justify-between rounded hover:shadow-xl transition-all ease-in-out duration-300 cursor-pointer ${!isComplete ? "bg-white" : "bg-primary"}`}
    >
      {/* Header */}
      <div className="flex justify-between items-start">
        <div className="min-w-0 pr-2">
          <div className="flex items-center justify-start gap-1">
            {isPinned && (
              <ImPushpin
                className={`${isComplete && "text-white"} text-primary`}
              />
            )}
            {isComplete && <MdCheck className="text-white" />}
            <h6
              className={`text-sm font-medium line-clamp-1 text-ellipsis ${isComplete && "line-through text-white"}`}
            >
              {title}
            </h6>
          </div>

          <span
            className={`${isComplete && "line-through text-white"} text-xs text-slate-500`}
          >
            {moment(date).format("Do MMM YYYY")}
          </span>
        </div>

        {/* Action Menu */}
        <NoteDropdownAction
          actions={noteActions}
          position="right"
          isPinned={isPinned}
          isComplete={isComplete}
          iconColor={
            isComplete ? "text-white hover:text-primary" : "text-slate-500"
          }
        />
      </div>

      {/* Content */}
      <p
        className={`${isComplete && "line-through text-white"} text-sm text-slate-600 mt-2 line-clamp-2 text-ellipsis`}
      >
        {content}
      </p>

      {/* Tags */}
      <div className="flex items-start mt-3">
        <div className={`w-full flex-wrap flex gap-2`}>
          {tags.map((item, index) => (
            <div
              key={index}
              className={`text-xs text-slate-500 ${isComplete && "line-through text-white"}`}
            >
              #{item}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default NoteCard;
